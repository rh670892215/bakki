---
title: "golang实现跳表"
date: 2023-05-19
summary: "用 Go 实现跳表：从 Redis 中的跳表出发，讲解层级链表结构与查找、插入、删除的实现，附完整代码。"
tags: ["Go", "数据结构"]
draft: false
---

本文的代码地址：https://github.com/rh670892215/my_go_stl/tree/main/skiplist
## 跳表介绍
redis中的跳表是redis的一个亮点，在这篇论文中首次被提出[《Skip lists: a probabilistic alternative to balanced trees》](https://www.cl.cam.ac.uk/teaching/0506/Algorithms/skiplists.pdf)，跳表以有序的方式在层次化的链表中保存元素， 效率和平衡树媲美 —— 查找、删除、添加等操作都可以在O(logN)期望时间下完成。跳表详细介绍可以看[跳表介绍](https://www.jianshu.com/p/9d8296562806)，我在学习了[https://github.com/chen3feng/stl4go/blob/master/skiplist.go](https://github.com/chen3feng/stl4go/blob/master/skiplist.go)和[https://github.com/liyue201/gostl/blob/master/ds/skiplist/skiplist.go](https://github.com/liyue201/gostl/blob/master/ds/skiplist/skiplist.go)两位大佬的实现后，对其核心功能研究后，进行复现，以下记录下我对代码的理解和复现过程。

为了方便后续的理解，这里附一张跳表结构图:

![跳表结构](./fig-01.gif)

## 跳表的golang实现
### 数据结构
```go
// SkipList 跳表
type SkipList[K, V any] struct {
	head         node[K, V]
	level        int
	len          int
	random       *rand.Rand
	skipListImpl skipListImpl[K, V]
	prevsCache   []*node[K, V]
}

// 跳表节点
type node[K, V any] struct {
	key   K
	value V
	next  []*node[K, V]
}

// 跳表相关内部方法的实现接口
type skipListImpl[K, V any] interface {
	findNode(key K) *node[K, V]
	findInsertPoint(key K) (*node[K, V], []*node[K, V])
	findRemovePoint(key K) (*node[K, V], []*node[K, V])
}

type skipListOrder[K types.Order, V any] struct {
	SkipList[K, V]
}
```
- 一般的实现方式都是这样，把索引节点实现成最底层节点的一个数组，这样每个元素只需要一个节点，避免了内存开销。如第i层的索引节点就存储在head.next[i]的next[i]中；
- 其中skipListImpl接口实现了跳表操作的底层逻辑，在SkipList层进行封装；
- golang1.18中引入了泛型，所以使用自己声明的`order`类型对可以进行排序的golang类型进行限制；
### 初始化跳表
```go
func NewSkipList[K types.Order, V any]() *SkipList[K, V] {
	sl := skipListOrder[K, V]{}
	sl.init()
	sl.skipListImpl = (skipListImpl[K, V])(&sl)
	return &sl.SkipList
}

func (sl *SkipList[K, V]) init() {
	sl.level = 1
	sl.len = 0
	sl.random = rand.New(rand.NewSource(time.Now().Unix()))
	sl.head.next = make([]*node[K, V], SkipListMaxLevel)
	sl.prevsCache = make([]*node[K, V], SkipListMaxLevel)
}
```
初始化函数中level、len、random、head.next的初始化都不难理解，这里简单介绍一下prevsCache的作用，在跳表的实现方案中一半都加入一个这个缓存字段，预先申请一块内存空间，用来在查找指定节点时存储其前置节点，防止每次都频繁申请内存，后续我测试了一下，预先申请一块内存的方式的确性能提升比较明显。

### 随机level
```go
func (sl *SkipList[K, V]) randomLevel() int {
    //方案一
	// total := uint64(1)<<uint64(SkipListMaxLevel) - 1 // 2^n - 1
	// k := sl.random.Uint64() % total
	// levelDivide := uint64(1) << (uint64(SkipListMaxLevel) - 1)
	// level := 1
	// for total -= levelDivide; total > k; level++ {
	// 	levelDivide >>= 1
	// 	total -= levelDivide
	// }
	//return level

    //方案二
	total := uint64(1)<<uint64(SkipListMaxLevel) - 1 // 2^n-1
	k := sl.random.Uint64() % total
	level := SkipListMaxLevel - bits.Len64(k) + 1
	for level > 3 && 1<<(level-3) > sl.len {
		level--
	}

	return level
}
```
这里我们来研究一下，首先介绍一下方案一的实现思路：
**方案一：**（为方便说明，以下的SkipListMaxLevel=10）
1. 计算2^n - 1，即2^n - 1 = 1023；
2. 接着对随机数取余，也就是将生成的随机数映射到0～1023内；
3. 首先计算第一条“分界线”，得512；（生成的随机数越小，level越高）
4. 接着不断缩小范围区间，一次缩小一半，直到找到随机数所在的区间，其概率如下：
   - 512<k<1023之间的概率为1/2，level=1
   - 256<k<511之间的概率为1/4，level=2
   - 128<k<255之间的概率为1/8，level=3
   - ...

**方案二：**
- 性能优化，在寻找所属范围的时候有不断除以2的操作，也就是右移一位，因此我们可以通过判断位数来实现确定范围，这里使用`bits.Len64()`函数，其底层使用查表的方式实现，减少了循环，可以提升性能；
- 性能优化，使用动态的level，而不是限制死level，这样在查找的时候防止存在多个nil的节点，提升查找速度，这里限制level > log2(len)，其表达方式是`1<<(level-3) > sl.len`（1右移几位就是2的几次方，再同时两边取log试试～），level与next数组索引的关系是`index = level - 1`；

### 查找
```go
// Get 查找节点
func (sl *SkipList[K, V]) Get(key K) *V {
	targetNode := sl.skipListImpl.findNode(key)
	if targetNode == nil {
		return nil
	}
	return &targetNode.value
}

func (slo *skipListOrder[K, V]) findNode(key K) *node[K, V] {
	return slo.doFindNode(key, true)
}

func (slo *skipListOrder[K, V]) doFindNode(key K, eq bool) *node[K, V] {
	prev := &slo.head

	// 从上往下找,逐层级遍历
	for i := slo.level - 1; i >= 0; i-- {
		for cur := prev.next[i]; cur != nil; cur = cur.next[i] {
			if cur.key == key {
				return cur
			}
            // 该节点的key已经大于目标节点,本层不可能存在目标节点了,继续去下一层寻找
			if cur.key > key {
				break
			}
			prev = cur
		}
	}
	if eq {
		return nil
	}
	return prev.next[0]
}
```
整体流程并不难理解，其中eq标志位用来控制若不存在目标节点，是否输出一个大于目标节点的节点，其查找过程中的for循环我们来介绍一下：
从最顶层开始查找，逐层向下寻找，本层查找完毕的终止条件有两个：
- 查找到目标节点；
- 本层后面的节点全部大大于目标节点；

其中的`prev = cur`用于记录目标节点的近似节点，这里使用标志位来控制函数流程并不优雅，违反了《代码整洁之道》书中的建议，但是这么进行实现性能的确会更好。

### 插入
```go
// Insert 插入节点
func (sl *SkipList[K, V]) Insert(key K, value V) {
	targetNode, prevNodes := sl.skipListImpl.findInsertPoint(key)
	if targetNode != nil {
		targetNode.value = value
		return
	}

	targetLevel := sl.randomLevel()
	targetNode = newSkipList[K, V](targetLevel, key, value)

	for i := 0; i < types.Min(targetLevel, sl.level); i++ {
		targetNode.next[i] = prevNodes[i].next[i]
		prevNodes[i].next[i] = targetNode
	}

	if targetLevel > sl.level {
		for i := sl.level; i < targetLevel; i++ {
			sl.head.next[i] = targetNode
		}
		sl.level = targetLevel
	}
	sl.len++
}

// 查找待插入节点的插入位置,如果节点已存在则返回该节点,如果节点不存在则返回待插入位置的前置指针
func (slo *skipListOrder[K, V]) findInsertPoint(key K) (*node[K, V], []*node[K, V]) {
	//prevs := make([]*node[K, V], slo.level)
	prevs := slo.prevsCache[0:slo.level]
	prev := &slo.head

	for i := slo.level - 1; i >= 0; i-- {
		for next := prev.next[i]; next != nil; next = next.next[i] {
			if next.key == key {
				return next, nil
			}
			if next.key > key {
				break
			}
			prev = next
		}
		prevs[i] = prev
	}

	return nil, prevs
}

func newSkipList[K any, V any](level int, key K, value V) *node[K, V]{
    switch level {
	case 1:
		n := struct {
			head  node[K, V]
			nexts [1]*node[K, V]
		}{head: node[K, V]{key, value, nil}}
		n.head.next = n.nexts[:]
		return &n.head
	case 2:
		n := struct {
			head  node[K, V]
			nexts [2]*node[K, V]
		}{head: node[K, V]{key, value, nil}}
		n.head.next = n.nexts[:]
		return &n.head
        ...
    }
}
```
代码结构比较清晰，我们来介绍一下几处细节：
- 待插入位置的查找：和上面的查找流程一致，若目标节点不存在，我们需要查出每层中最后一个小于待插入节点的节点；
- 节点的插入：由于是动态层级，我们需要取最高层级和目标层级的较小者，然后从上而下的逐层插入节点；
- 层级修改：若目标层级比最高层级大，那就需要对head节点的next数组、level属性进行调整；
- 节点的初始化：根据不同的深度，定义不同的结构体，额外包含一个相应长度的nexts节点指针数组，然后在node的next切片指向这个数组，可以就减少一次内存分配。并且由于nexts数组和node的地址是在一起的，cache局部性也更好。

### 删除
```go
// Remove 移除节点
func (sl *SkipList[K, V]) Remove(key K) bool {
	targetNode, targetNodePrevs := sl.skipListImpl.findRemovePoint(key)
	if targetNode == nil {
		return false
	}
	for i, cur := range targetNode.next {
		targetNodePrevs[i].next[i] = cur
	}
	//调整level,这里要用for循环逐层清理,不要用if,否则会只清理顶层
	for sl.level > 1 && sl.head.next[sl.level-1] == nil {
		sl.level--
	}
	sl.len--
	return true
}

// 查找待删除节点的位置
func (slo *skipListOrder[K, V]) findRemovePoint(key K) (*node[K, V], []*node[K, V]) {
	prevs := slo.findPrePoint(key)
	targetNode := prevs[0].next[0]

	if targetNode == nil || targetNode.key != key {
		return nil, nil
	}
	return targetNode, prevs
}

// 查找指定节点的前置节点集合
func (slo *skipListOrder[K, V]) findPrePoint(key K) []*node[K, V] {
	//prevs := make([]*node[K, V], slo.level)
	prevs := slo.prevsCache[0:slo.level]
	prev := &slo.head

	for i := slo.level - 1; i >= 0; i-- {
		for next := prev.next[i]; next != nil; next = next.next[i] {
			if next.key >= key {
				break
			}
			prev = next
		}
		prevs[i] = prev
	}

	return prevs
}
```
同样，大部分的实现原理和insert的是相同的，我们只要注意对空的最高层级逐层向下清理一下就可以了；
### 性能测试
```go
go test -bench . -benchmem 
```

是否使用prevsCache对比：
```
// 不使用

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       723417              1869 ns/op            2464 B/op         20 allocs/op
PASS
ok      my_go_stl/skiplist      2.624s

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       706737              1836 ns/op            2463 B/op         20 allocs/op
PASS
ok      my_go_stl/skiplist      2.359s

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       747856              1875 ns/op            2466 B/op         20 allocs/op
PASS
ok      my_go_stl/skiplist      2.287s
```
```
// 使用

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       943723              1309 ns/op             586 B/op         10 allocs/op
PASS
ok      my_go_stl/skiplist      3.299s

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       942847              1305 ns/op             586 B/op         10 allocs/op
PASS
ok      my_go_stl/skiplist      2.874s


goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       940773              1321 ns/op             586 B/op         10 allocs/op
PASS
ok      my_go_stl/skiplist      2.838s
```
可以看出性能提升很明显；

randomLevel()方法方案一、方案二对比：
```
// 方案一

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       943723              1309 ns/op             586 B/op         10 allocs/op
PASS
ok      my_go_stl/skiplist      3.299s

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       942847              1305 ns/op             586 B/op         10 allocs/op
PASS
ok      my_go_stl/skiplist      2.874s


goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       940773              1321 ns/op             586 B/op         10 allocs/op
PASS
ok      my_go_stl/skiplist      2.838s
```

```
// 方案二

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       970602              1264 ns/op             586 B/op         10 allocs/op
PASS
ok      my_go_stl/skiplist      3.166s

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       960932              1299 ns/op             586 B/op         10 allocs/op
PASS
ok      my_go_stl/skiplist      2.827s

goos: darwin
goarch: arm64
pkg: my_go_stl/skiplist
BenchmarkSkipList_Insert-10       967849              1276 ns/op             586 B/op         10 allocs/op
PASS
ok      my_go_stl/skiplist      2.801s
```
可以看出性能也得到了提升；

## 总结
我们已经研究了跳表的golang实现中的查找、插入、删除的方法，有以下收获：
1. 对跳表的底层原理有了更加深刻的认识；
2. 灵活应用位运算，提升代码性能；(len64()、右移除2等)
3. 预先申请内存，灵活复用(prevsCache)；
4. newSkipList()函数中的思想，预先申请内存、将频繁要用到的结构通过匿名结构体的方式将内存申请在一起，这样更有利于cpu的cache；
5. 要善于用`go test -bench . -benchmem`指令测试函数性能；