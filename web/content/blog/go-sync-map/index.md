---
title: "golang的sync.map"
date: 2023-08-10
summary: "sync.Map 的实现原理：read / dirty 双 map、misses 计数与 amended 标记如何兼顾并发读写性能。"
tags: ["Go", "并发"]
draft: false
---

## 数据结构
```go
type Map struct {
	// 加锁
	mu Mutex
	// 只读数据，实际类型是readOnly
	read atomic.Value // readOnly
	// 最新写入的数据
	dirty map[any]*entry
	// 计数器，记录缓存穿透的次数，每次需要读dirty时+1
	misses int
}

type readOnly struct {
	// 内建map
	m       map[any]*entry
	// 表示dirty中存有read中没有的key
	amended bool
}

type entry struct {
	// 等同于*interface{}
	p unsafe.Pointer
}
```
sync.map使用了两个map分别是read、dirty，两者的结构完全一致，read用于读，dirty用于读写来提高并发能力，使用misses记录read的缓存穿透次数来决定何时对read和dirty进行更新。
对于read，其中使用amended标志dirty中是否存有read中没有的key。
read、dirty的key都是any类型，value都是unsafe.Pointer类型。

## 接口

### Load
```go
func (m *Map) Load(key any) (value any, ok bool) {
	// 检查read中是否有指定的key
	read, _ := m.read.Load().(readOnly)
	e, ok := read.m[key]
	// 若read中没有指定的key，且dirty中存有read中没有的key
	if !ok && read.amended {
		m.mu.Lock()
		read, _ = m.read.Load().(readOnly)
		// doucle check，为了防止在加锁的这段时间内read有新的key插入
		e, ok = read.m[key]
		if !ok && read.amended {
			e, ok = m.dirty[key]
			// 更新read击穿次数
			m.missLocked()
		}
		m.mu.Unlock()
	}
	// 若read、dirty中都没有指定的key，返回nil
	if !ok {
		return nil, false
	}
	return e.load()
}

func (m *Map) missLocked() {
	m.misses++
	if m.misses < len(m.dirty) {
		return
	}
	// 当misses击穿次数和dirty的长度一致时，将read更新成dirty，dirty置空
	m.read.Store(readOnly{m: m.dirty})
	m.dirty = nil
	m.misses = 0
}
```
流程如下：
![load](./fig-01.webp)

### Store
```go
func (m *Map) Store(key, value any) {
	read, _ := m.read.Load().(readOnly)
	// 若read中有指定的key，其状态不是expunged(硬删除)，直接更新read中的key
	if e, ok := read.m[key]; ok && e.tryStore(&value) {
		return
	}

	m.mu.Lock()
	read, _ = m.read.Load().(readOnly)
	// double check
	if e, ok := read.m[key]; ok {
		if e.unexpungeLocked() {
			// 若key的状态是expunged(硬删除)，先将key的状态更新成nil(软删除)，再更新dirty
			m.dirty[key] = e
		}
		// read中存储指定的key
		e.storeLocked(&value)
	} else if e, ok := m.dirty[key]; ok {
		// 若dirty中有指定的key，则更新dirty
		e.storeLocked(&value)
	} else {
		// 若read、dirty中都没有指定的key
		if !read.amended {
			// 若dirty的key和read的key一致
			// 若dirty未进行初始化，则初始化dirty
			m.dirtyLocked()
			// 更新read中的amended标志位，表示dirty中存有read中没有的key
			m.read.Store(readOnly{m: read.m, amended: true})
		}
		// 在dirty中写入指定的key
		m.dirty[key] = newEntry(value)
	}
	m.mu.Unlock()
}

func (e *entry) tryStore(i *any) bool {
	for {
		p := atomic.LoadPointer(&e.p)
		if p == expunged {
			return false
		}
		if atomic.CompareAndSwapPointer(&e.p, p, unsafe.Pointer(i)) {
			return true
		}
	}
}


func (e *entry) unexpungeLocked() (wasExpunged bool) {
	return atomic.CompareAndSwapPointer(&e.p, expunged, nil)
}


func (m *Map) dirtyLocked() {
	if m.dirty != nil {
		return
	}

	read, _ := m.read.Load().(readOnly)
	m.dirty = make(map[any]*entry, len(read.m))
	for k, e := range read.m {
		// 遍历read，将read中软删除(nil)状态的key更新成硬删除(expunged)状态
		if !e.tryExpungeLocked() {
			// 将read中非删除字段赋值给dirty
			m.dirty[k] = e
		}
	}
}

func (e *entry) tryExpungeLocked() (isExpunged bool) {
	p := atomic.LoadPointer(&e.p)
	for p == nil {
		if atomic.CompareAndSwapPointer(&e.p, nil, expunged) {
			return true
		}
		p = atomic.LoadPointer(&e.p)
	}
	return p == expunged
}
```
流程如下：
![store](./fig-02.webp)

### Delete
```go
func (m *Map) LoadAndDelete(key any) (value any, loaded bool) {
	// 若read中可以找到待删除的key，则直接在read中删除指定的key
	read, _ := m.read.Load().(readOnly)
	e, ok := read.m[key]
	if !ok && read.amended {
		// 若read中没有指定的key，且dirty中有read中不存在的key
		m.mu.Lock()
		// double check
		read, _ = m.read.Load().(readOnly)
		e, ok = read.m[key]
		if !ok && read.amended {
			// 删除dirty中的key
			e, ok = m.dirty[key]
			delete(m.dirty, key)
			// 更新read穿透次数
			m.missLocked()
		}
		m.mu.Unlock()
	}
	if ok {
		return e.delete()
	}
	return nil, false
}


func (m *Map) missLocked() {
	m.misses++
	if m.misses < len(m.dirty) {
		return
	}
	m.read.Store(readOnly{m: m.dirty})
	m.dirty = nil
	m.misses = 0
}


func (e *entry) delete() (value any, ok bool) {
	// 删除逻辑，将指定key的value标记成软删除(nil)
	for {
		p := atomic.LoadPointer(&e.p)
		if p == nil || p == expunged {
			return nil, false
		}
		if atomic.CompareAndSwapPointer(&e.p, p, nil) {
			return *(*any)(p), true
		}
	}
}
```
流程如下：
![delete](./fig-03.webp)

### Range
```go
func (m *Map) Range(f func(key, value any) bool) {
	read, _ := m.read.Load().(readOnly)
	if read.amended {
		// 若dirty中存在read中没有的key
		m.mu.Lock()
		read, _ = m.read.Load().(readOnly)
		if read.amended {
			// 将dirty赋值给read
			read = readOnly{m: m.dirty}
			m.read.Store(read)
			// dirty清空
			m.dirty = nil
			// 重置read穿透次数
			m.misses = 0
		}
		m.mu.Unlock()
	}

	// 遍历read
	for k, e := range read.m {
		v, ok := e.load()
		if !ok {
			continue
		}
		if !f(k, v) {
			break
		}
	}
}
```
Range流程比较简单，解释将dirty和read统一，并存储到read中，dirty置空，重置read穿透次数，然后再遍历read即可，这里不再梳理流程图了。

## 总结
sync.map使用了dirty、read两个map来存储数据，使用了两种删除状态软删除、硬删除，同时在各个接口中都适用了double chack，下面就这几个细节进行研究。
### 软删除、硬删除
两种删除状态都表示在逻辑意义上该key已经删除了，两者的区别在于：
- 软删除(nil)：read、dirty物理上还存有该key，因此若此时向该key写入新的value，可以使用CAS提高效率；
- 硬删除(expunged)：dirty中已经没有该 key-entry 对，倘若执行写操作，必须加锁（dirty必须含有全量 key-entry对的数据）；

对于两种删除状态的流转：
1. 当dirty初始化的时候，会将read中软删除状态更新成硬删除，至于dirty的初始化时机是在read缓存击穿次数达到阈值（次数 = dirty长度）时就会触发。
2. 存储key的时候，若read中key的状态是硬删除，会更新成软删除；

### read、dirty流转
sync.map中的两个map：
- read：访问时全程无锁；
- dirty：兜底的读写map，访问时需要加锁；

查询时，先查询read，若read中没有则再去查询dirty，并更新read穿透次数；
插入时，先判断read中是否存在，若存在则对于read，正常状态->直接更新，软删除->直接更新，硬删除->更新成软删除，对于dirty，read中的key是硬删除->dirty中存储新的key；若不存在，则在dirty中写入新的key，同时标记dirty中存有read中不存在的key；
删除时，若read中存在指定的key且状态是非删除则直接标记成软删除，否则若dirty中存在key，则直接在dirty中物理删除；

### double check
为了防止在加锁的这段时间内read有新的key插入，导致read的状态改变，再校验一下。

### 总结
- sync.Map 适用于读多、更新多、删多、写少的场景；
- 倘若写操作过多，sync.Map 基本等价于互斥锁 + map；
- sync.Map 可能存在性能抖动问题，主要发生于在读/删流程 miss 只读 map 次数过多时（触发 missLocked 流程），下一次插入操作的过程当中（dirtyLocked 流程）.

## 参考文献
https://mp.weixin.qq.com/s?__biz=MzkxMjQzMjA0OQ==&mid=2247483821&idx=1&sn=f45e9e2b4c4cb7edaa57d904e3bf7bd7&chksm=c10c4f73f67bc6655e7e7c9f808a318b1c74e76782824df18843f4c31e39ce512819d6abe156&scene=126&sessionid=1691722427#rd
https://cloud.tencent.com/developer/article/2022098
https://juejin.cn/post/6844904100287496206

