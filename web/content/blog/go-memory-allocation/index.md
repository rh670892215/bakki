---
title: "golang的内存分配"
date: 2023-08-14
summary: "Go 内存分配器：mcache、mcentral、mheap 三级结构，以及微对象、小对象、大对象的分配流程。"
tags: ["Go", "内存管理"]
draft: false
---

## 总览
最近学习了golang内存管理方面的知识，网上相关的文章有很多，本文只是自己的学习笔记，文章中的配图大多摘自其他文章，插图出处在参考中给出。
![golang的内存分配](./fig-01.webp)

我们之前讨论过golang的GMP模型，golang的内存分配也与其相关。
golang的内存分配和之前学习过的c++的内存分配类似，都是多级分配，对于golang的内存分配分成四个层级：
- MCache
- MCentral
- MHeap
- 堆内存

其中每个P都有一个`MCache`，由于系统中并行的任务数也就是P的数量，为了实现无锁，每个P下都有一个本地的`MCache`，方便内存申请。
P会优先先去本地的`MCache`申请内存，若内存不足，则去`MCentral`中申请，由于`MCentral`是多个P共享的，因此在申请的时候就需要加锁，若`MCentral`中内存不足，则去`MHeap`中申请，同理也需要加锁，最后若都不满足则去`堆内存`中申请。

### 概念
在讨论三种层级的内存分配模块前，先来看一下几个基本的数据类型。
#### page
page是golang内存管理与虚拟内存交互的最小单位，一个page的大小是8kb。
#### mspan
mspan
源码如下：
```go
type mspan struct {
	_    sys.NotInHeap
	// 下一个span节点
	next *mspan
	// 上一个span节点      
	prev *mspan     

	// span开始地址
	startAddr uintptr 
	// span包含的页数
	npages    uintptr 
	// 空闲对象的索引
	freeindex uintptr  
	// span中存放的对象数量
	nelems uintptr    
	// allocBits 的补码，可以用于快速查找内存中未被使用的内存
	allocCache uint64    

	// 标记内存的占用
	allocBits  *gcBits   
	// 标记内存的GC回收情况
	gcmarkBits *gcBits   

	// spanClass规格和是否GC扫描
	spanclass             spanClass
	// 标记mspan的状态，状态可能处于 mSpanDead、mSpanInUse、mSpanManual 和 mSpanFree 四种情况，在空闲堆或被分配或处于GC不同阶段，会有不同状态     
	state                 mSpanStateBox 
}
```
`mspan`是golang内存管理器中最小的单元。
#### size class
```go
const _NumSizeClasses = 68
var class_to_size = [_NumSizeClasses]uint16{0, 8, 16, 24, 32, 48, 64, 80, 96, 112, 128, 144, 160, 176, 192, 208, 224, 240, 256, 288, 320, 352, 384, 416, 448, 480, 512, 576, 640, 704, 768, 896, 1024, 1152, 1280, 1408, 1536, 1792, 2048, 2304, 2688, 3072, 3200, 3456, 4096, 4864, 5376, 6144, 6528, 6784, 6912, 8192, 9472, 9728, 10240, 10880, 12288, 13568, 14336, 16384, 18432, 19072, 20480, 21760, 24576, 27264, 28672, 32768}
var class_to_allocnpages = [_NumSizeClasses]uint8{0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 2, 1, 2, 1, 3, 2, 3, 1, 3, 2, 3, 4, 5, 6, 1, 7, 6, 5, 4, 3, 5, 7, 2, 9, 7, 5, 8, 3, 10, 7, 4}
```
`size class`记录了内存分配各个槽位的刻度，其中`class_to_size`记录了每个槽位的大小，`class_to_allocnpages`记录了每个槽位需要多少个`page`。
golang的内存管理模块中一共包含68个刻度（算上0）。
`size class`明细：
```bash
//usr/local/go/src/runtime/sizeclasses.go

package runtime

// 标题Title解释：
// [class]: Size Class
// [bytes/obj]: Object Size，一次对外提供内存Object的大小
// [bytes/span]: 当前Object所对应Span的内存大小
// [objects]: 当前Span一共有多少个Object
// [tail wastre]: 为当前Span平均分层N份Object，会有多少内存浪费
// [max waste]: 当前Size Class最大可能浪费的空间所占百分比

// class  bytes/obj  bytes/span  objects  tail waste  max waste
//     1          8        8192     1024           0        87.50%
//     2         16        8192      512           0        43.75%
//     3         32        8192      256           0        46.88%
//     4         48        8192      170          32        31.52%
//     5         64        8192      128           0        23.44%
//     6         80        8192      102          32        19.07%
//     7         96        8192       85          32        15.95%
//     8        112        8192       73          16        13.56%
//     9        128        8192       64           0        11.72%
//    10        144        8192       56         128        11.82%
//    11        160        8192       51          32        9.73%
//    12        176        8192       46          96        9.59%
//    13        192        8192       42         128        9.25%
//    14        208        8192       39          80        8.12%
//    15        224        8192       36         128        8.15%
//    16        240        8192       34          32        6.62%
//    17        256        8192       32           0        5.86%
//    18        288        8192       28         128        12.16%
//    19        320        8192       25         192        11.80%
//    20        352        8192       23          96        9.88%
//    21        384        8192       21         128        9.51%
//    22        416        8192       19         288        10.71%
//    23        448        8192       18         128        8.37%
//    24        480        8192       17          32        6.82%
//    25        512        8192       16           0        6.05%
//    26        576        8192       14         128        12.33%
//    27        640        8192       12         512        15.48%
//    28        704        8192       11         448        13.93%
//    29        768        8192       10         512        13.94%
//    30        896        8192        9         128        15.52%
//    31       1024        8192        8           0        12.40%
//    32       1152        8192        7         128        12.41%
//    33       1280        8192        6         512        15.55%
//    34       1408       16384       11         896        14.00%
//    35       1536        8192        5         512        14.00%
//    36       1792       16384        9         256        15.57%
//    37       2048        8192        4           0        12.45%
//    38       2304       16384        7         256       12.46%
//    39       2688        8192        3         128        15.59%
//    40       3072       24576        8           0        12.47%
//    41       3200       16384        5         384        6.22%
//    42       3456       24576        7         384        8.83%
//    43       4096        8192        2           0        15.60%
//    44       4864       24576        5         256        16.65%
//    45       5376       16384        3         256        10.92%
//    46       6144       24576        4           0        12.48%
//    47       6528       32768        5         128        6.23%
//    48       6784       40960        6         256        4.36%
//    49       6912       49152        7         768        3.37%
//    50       8192        8192        1           0        15.61%
//    51       9472       57344        6         512        14.28%
//    52       9728       49152        5         512        3.64%
//    53      10240       40960        4           0        4.99%
//    54      10880       32768        3         128        6.24%
//    55      12288       24576        2           0        11.45%
//    56      13568       40960        3         256        9.99%
//    57      14336       57344        4           0        5.35%
//    58      16384       16384        1           0        12.49%
//    59      18432       73728        4           0        11.11%
//    60      19072       57344        3         128        3.57%
//    61      20480       40960        2           0        6.87%
//    62      21760       65536        3         256        6.25%
//    63      24576       24576        1           0        11.45%
//    64      27264       81920        3         128        10.00%
//    65      28672       57344        2           0        4.91%
//    66      32768       32768        1           0        12.50%
```

#### span class
```go
const (
	numSpanClasses = _NumSizeClasses << 1
)
```
`span class`的数量是`size class`的二倍，也就是说每个`size class`对应两个`span class`，一个用来存储GC时不需要进一步扫描的对象（不包含指针的对象），另一个用来存储GC时需要进一步扫描的对象（包含指针的对象），其关系如下：
|mspan类型|Size Class与spanClass对应公式|
|-|-|
|需要GC扫描|spanClass = Size Class * 2 + 0|
|不需要GC扫描|spanClass = Size Class * 2 + 1|

最后来看下span、size class、span class的关系：
![span](./fig-02.webp)
## 数据结构

### MCache
```go
type mcache struct { 
    // 申请小对象的起始地址
    tiny             uintptr
    // 从起始地址tiny开始的偏移量
    tinyoffset       uintptr
    // tiny对象分配的数量
    local_tinyallocs uintptr // number of tiny allocs not counted in other stats
    // mspan对象集合，numSpanClasses=134
    alloc [numSpanClasses]*mspan // spans to allocate from, indexed by spanClass
}
```
`MCache`与P绑定在一起，方便协程无锁化的申请内存，其结构如下：
![mcache](./fig-03.webp)

### MCentral
```go
type mcentral struct { 
    //spanClass Id
    spanclass spanClass
    // 空闲的span列表
    partial [2]spanSet // list of spans with a free object
    // 已经被使用的span列表
    full    [2]spanSet // list of spans with no free objects

    //分配mspan的累积计数
    nmalloc uint64
} 
```
`MCentral`是多个P共享的，访问时需要加锁、解锁。
其中`spanclass`表示这个`mcentral`属于哪个刻度，对应于`class_to_size`，每种刻度的`span`对应一个`mcentral`。
`partial`表示空闲的列表，向`mcentral`申请内存的时候会优先在`partial`中申请。
`full`表示已经使用的列表。
```go
type spanSet struct {
	spineLock mutex
	// 数据块指针
	spine     atomicSpanSetSpinePointer // *[N]atomic.Pointer[spanSetBlock]
	// len
	spineLen  atomic.Uintptr            // Spine array length
	// cap
	spineCap  uintptr                   // Spine array cap, accessed under spineLock
	// 头尾指针，前32位是头，后32位是尾
	index atomicHeadTailIndex
}
```
整体结构如下：
![mcentral](./fig-04.webp)

### MHeap
```go
type mheap struct { 
    lock      mutex
    pages     pageAlloc // page allocation data structure 

    //arenas数组集合,一个二维数组
    arenas [1 << arenaL1Bits]*[1 << arenaL2Bits]*heapArena

    //各个规格的mcentral集合
    central [numSpanClasses]struct {
        mcentral mcentral
        pad      [cpu.CacheLinePadSize - unsafe.Sizeof(mcentral{})%cpu.CacheLinePadSize]byte
    }
    ...
}
```
`mheap`中关注`arenas`和`central`，`central`是各个规格的`mcentral`集合，在初始化的时候会通过遍历`class_to_size`来进行创建；`arenas`是一个二维数组，用来管理内存空间。`arenas`由多个`runtime.heapArena`组成，每个单元都会管理64MB的内存空间。
arenas的结构如下：
![arenas](./fig-05.webp)
其中每个HeapArean包含一个bitmap，其作用是用于标记当前这个HeapArena的内存使用情况。其主要是服务于GC垃圾回收模块，bitmap共有两种标记，一个是标记对应地址中是否存在对象，一个是标记此对象是否被GC模块标记过，所以当前HeapArena中的所有Page均会被bitmap所标记。
![mheap](./fig-06.webp)
MCentral实际上就是隶属于MHeap的一部分，从数据结构来看，每个Span Class对应一个MCentral，而之前在分析Golang内存管理中的逻辑分层中，是将这些MCentral集合统一归类为MCentral层。

### 总结
几种结构之间内存的交互方式：
`goroutine` ~~object~~ `MCache` ~~span~~ `MCentral` ~~page~~ `MHeap`

## 分配流程
上一节介绍了几种基本的数据结构，下面对内存分配的流程进行分析，golang中使用`mallocgc`函数进行内存分配，下面按照各个流程进行分析。
### 空对象
```go
func mallocgc(size uintptr, typ *_type, needzero bool) unsafe.Pointer {
	if gcphase == _GCmarktermination {
		throw("mallocgc called with gcphase == _GCmarktermination")
	}

	if size == 0 {
		return unsafe.Pointer(&zerobase)
	}
    ...
}
```
首先是空对象，golang中对于空对象指向相同的地址，这也就是在channel中传入空struct{}的原因，可以提高性能。

### tiny对象
```go
func mallocgc(size uintptr, typ *_type, needzero bool) unsafe.Pointer {
	...
	// maxSmallSize = 32kb
	if size <= maxSmallSize {
		// 对象不包含指针 && maxTinySize = 16b
		if noscan && size < maxTinySize {
			
			off := c.tinyoffset
			// 内存对齐
			if size&7 == 0 {
				off = alignUp(off, 8)
			} else if goarch.PtrSize == 4 && size == 12 {
				off = alignUp(off, 8)
			} else if size&3 == 0 {
				off = alignUp(off, 4)
			} else if size&1 == 0 {
				off = alignUp(off, 2)
			}
			// 判断offset+待分配的size是否小于16b，即当前block中剩余的内存是否够分配
			if off+size <= maxTinySize && c.tiny != 0 {
				// 若小于直接分配，修改offset等元信息
				x = unsafe.Pointer(c.tiny + off)
				c.tinyoffset = off + size
				c.tinyAllocs++
				mp.mallocing = 0
				releasem(mp)
				return x
			}
			// 若剩余的内存不够分配，则新分配一个16b的block
			span = c.alloc[tinySpanClass]
			v := nextFreeFast(span)
			if v == 0 {
				v, span, shouldhelpgc = c.nextFree(tinySpanClass)
			}
			x = unsafe.Pointer(v)
			// 将申请的内存块置0
			(*[2]uint64)(x)[0] = 0
			(*[2]uint64)(x)[1] = 0
			// 若分配完tiny block中还有剩余的内存，则更新offset，交给tiny管理
			if !raceenabled && (size < c.tinyoffset || c.tiny == 0) {
				// Note: disabled when race detector is on, see comment near end of this function.
				c.tiny = uintptr(x)
				c.tinyoffset = size
			}
			size = maxTinySize
		}
		...
	}
}
```
这部分的逻辑比较简单，先判断若分配的对象大小小于16b且无指针，则就判定成tiny对象，通过操作offset的方式来分配内存，若剩余的内存不够了就重新分配一块16b的block，其过程如下：
![tiny](./fig-07.webp)

### 小对象
16b～32kb的是小对象；
```go
func mallocgc(size uintptr, typ *_type, needzero bool) unsafe.Pointer {
	...
	if size <= maxSmallSize {
		if noscan && size < maxTinySize {
			...
		} else {
			var sizeclass uint8
			if size <= smallSizeMax-8 {
				sizeclass = size_to_class8[divRoundUp(size, smallSizeDiv)]
			} else {
				sizeclass = size_to_class128[divRoundUp(size-smallSizeMax, largeSizeDiv)]
			}
			// 计算需要的内存，向上取整
			size = uintptr(class_to_size[sizeclass])
			spc := makeSpanClass(sizeclass, noscan)
			// 找到对应的槽位，即pan
			span = c.alloc[spc]
			// 从对应的span中分配一个object
			v := nextFreeFast(span)
			if v == 0 {
				// mcache不够了，去mcentral中取
				v, span, shouldhelpgc = c.nextFree(spc)
			}
			x = unsafe.Pointer(v)
			if needzero && span.needzero != 0 {
				memclrNoHeapPointers(x, size)
			}
		}
	}
	... 
}
```
通过下面的函数查找对应槽位中的span：
```go
func nextFreeFast(s *mspan) gclinkptr {
	// 计算allocCache二进制中0的个数
	theBit := sys.TrailingZeros64(s.allocCache) // Is there a free object in the allocCache?
	if theBit < 64 {
		result := s.freeindex + uintptr(theBit)
		if result < s.nelems {
			freeidx := result + 1
			if freeidx%64 == 0 && freeidx != s.nelems {
				return 0
			}
			s.allocCache >>= uint(theBit + 1)
			s.freeindex = freeidx
			s.allocCount++
			return gclinkptr(result*s.elemsize + s.base())
		}
	}
	return 0
}
```
这里使用`allocCache`存储span的占用情况，0表示被占用，1表示空闲，快速定位空闲的空间。

nextFree中会判断当前span是不是已经满了，如果满了就调用refill方法从mcentral中获取可用的span，并**替换**掉当前 mcache里面的span，其去申请内存的代码是`cacheSpan`方法，替换的代码如下：
```go
	s = mheap_.central[spc].mcentral.cacheSpan()
	if s == nil {
		throw("out of memory")
	}

	if uintptr(s.allocCount) == s.nelems {
		throw("span has no free space")
	}

	// Indicate that this span is cached and prevent asynchronous
	// sweeping in the next sweep phase.
	s.sweepgen = mheap_.sweepgen + 3

	// Store the current alloc count for accounting later.
	s.allocCountBeforeCache = s.allocCount

	usedBytes := uintptr(s.allocCount) * s.elemsize
	gcController.update(int64(s.npages*pageSize)-int64(usedBytes), int64(c.scanAlloc))
	c.scanAlloc = 0

	c.alloc[spc] = s
```
申请内存的代码是`cacheSpan`源码如下：
```go
func (c *mcentral) cacheSpan() *mspan {
	// Deduct credit for this span allocation and sweep if necessary.
	spanBytes := uintptr(class_to_allocnpages[c.spanclass.sizeclass()]) * _PageSize
	deductSweepCredit(spanBytes, 0)

	traceDone := false
	if trace.enabled {
		traceGCSweepStart()
	}
	spanBudget := 100

	var s *mspan
	var sl sweepLocker

	// 从清理过的、包含空闲空间的spanSet结构中查找可以使用的内存管理单元
	sg := mheap_.sweepgen
	if s = c.partialSwept(sg).pop(); s != nil {
		goto havespan
	}

	sl = sweep.active.begin()
	if sl.valid {
		// 从未清理过的、包含空闲空间的spanSet结构中查找可以使用的内存管理单元
		for ; spanBudget >= 0; spanBudget-- {
			s = c.partialUnswept(sg).pop()
			if s == nil {
				break
			}
			if s, ok := sl.tryAcquire(s); ok {
				// 找到可以使用的span
				s.sweep(true)
				sweep.active.end(sl)
				goto havespan
			}
			
		}
		// 获取未被清理的、不包含空闲空间的spanSet查找可用的span
		for ; spanBudget >= 0; spanBudget-- {
			s = c.fullUnswept(sg).pop()
			if s == nil {
				break
			}
			if s, ok := sl.tryAcquire(s); ok {
				// We got ownership of the span, so let's sweep it.
				s.sweep(true)
				// Check if there's any free space.
				freeIndex := s.nextFreeIndex()
				if freeIndex != s.nelems {
					s.freeindex = freeIndex
					sweep.active.end(sl)
					goto havespan
				}
				// Add it to the swept list, because sweeping didn't give us any free space.
				c.fullSwept(sg).push(s.mspan)
			}
			// See comment for partial unswept spans.
		}
		sweep.active.end(sl)
	}
	if trace.enabled {
		traceGCSweepDone()
		traceDone = true
	}

	// 从mheap中申请内存
	s = c.grow()
	if s == nil {
		return nil
	}

	// 更新元信息
havespan:
	if trace.enabled && !traceDone {
		traceGCSweepDone()
	}
	n := int(s.nelems) - int(s.allocCount)
	if n == 0 || s.freeindex == s.nelems || uintptr(s.allocCount) == s.nelems {
		throw("span has no free objects")
	}
	freeByteBase := s.freeindex &^ (64 - 1)
	whichByte := freeByteBase / 8
	// Init alloc bits cache.
	s.refillAllocCache(whichByte)

	// Adjust the allocCache so that s.freeindex corresponds to the low bit in
	// s.allocCache.
	s.allocCache >>= s.freeindex % 64

	return s
}
```
cacheSpan主要是从mcentral的spanset中去寻找可用的span，如果没找到那么调用grow方法从堆中申请新的内存管理单元。
```go
func (c *mcentral) grow() *mspan {
	// 获取待分配的页数
	npages := uintptr(class_to_allocnpages[c.spanclass.sizeclass()])
	size := uintptr(class_to_size[c.spanclass.sizeclass()])

	// 获取新的span
	s := mheap_.alloc(npages, c.spanclass)
	if s == nil {
		return nil
	}

	// Use division by multiplication and shifts to quickly compute:
	// n := (npages << _PageShift) / size
	n := s.divideByElemSize(npages << _PageShift)
	s.limit = s.base() + size*n
	s.initHeapBits(false)
	return s
}
```

整体的流程如图所示：
![小对象](./fig-08.webp)
### 大对象
大于32kb的是大对象；
```go
func mallocgc(size uintptr, typ *_type, needzero bool) unsafe.Pointer {
	...
	if size <= maxSmallSize {
		...
	} else {
		shouldhelpgc = true
		// For large allocations, keep track of zeroed state so that
		// bulk zeroing can be happen later in a preemptible context.
		span = c.allocLarge(size, noscan)
		span.freeindex = 1
		span.allocCount = 1
		size = span.elemsize
		x = unsafe.Pointer(span.base())
		if needzero && span.needzero != 0 {
			if noscan {
				delayedZeroing = true
			} else {
				memclrNoHeapPointers(x, size)
			}
		}
	}
	...
}
```
对于大于32kb的对象，直接使用`allocLarge`进行分配；
```go
func (c *mcache) allocLarge(size uintptr, noscan bool) *mspan {
	if size+_PageSize < size {
		throw("out of memory")
	}
	// 计算需要多少page
	npages := size >> _PageShift
	if size&_PageMask != 0 {
		// 向上取整
		npages++
	}

	
	deductSweepCredit(npages*_PageSize, npages)

	spc := makeSpanClass(0, noscan)
	// 从mheap中分配内存
	s := mheap_.alloc(npages, spc)
	if s == nil {
		throw("out of memory")
	}

	// Count the alloc in consistent, external stats.
	stats := memstats.heapStats.acquire()
	atomic.Xadd64(&stats.largeAlloc, int64(npages*pageSize))
	atomic.Xadd64(&stats.largeAllocCount, 1)
	memstats.heapStats.release()

	// Count the alloc in inconsistent, internal stats.
	gcController.totalAlloc.Add(int64(npages * pageSize))

	// Update heapLive.
	gcController.update(int64(s.npages*pageSize), 0)

	// Put the large span in the mcentral swept list so that it's
	// visible to the background sweeper.
	mheap_.central[spc].mcentral.fullSwept(mheap_.sweepgen).push(s)
	s.limit = s.base() + size
	s.initHeapBits(false)
	return s
}
```

```go
func (h *mheap) alloc(npages uintptr, spanclass spanClass) *mspan {
	
	var s *mspan
	systemstack(func() {
		// 分配内存前，先清理一次内存
		if !isSweepDone() {
			h.reclaim(npages)
		}
		// 分配内存
		s = h.allocSpan(npages, spanAllocHeap, spanclass)
	})
	return s
}
```

```go
func (h *mheap) allocSpan(npages uintptr, typ spanAllocType, spanclass spanClass) (s *mspan) {
	...
	// 若需要分配的内存较小，小于pageCachePages/4=64/4=16页，则从page cache分配，page cache是mheap的缓存机制，一些大对象回收之后不直接返回给os，而是由mheap缓存起来，方便后续的分配
	pp := gp.m.p.ptr()
	if !needPhysPageAlign && pp != nil && npages < pageCachePages/4 {
		c := &pp.pcache

		// If the cache is empty, refill it.
		if c.empty() {
			lock(&h.lock)
			*c = h.pages.allocToCache()
			unlock(&h.lock)
		}

		// Try to allocate from the cache.
		base, scav = c.alloc(npages)
		if base != 0 {
			s = h.tryAllocMSpan()
			if s != nil {
				goto HaveSpan
			}
			// We have a base but no mspan, so we need
			// to lock the heap.
		}
	}

	// For one reason or another, we couldn't get the
	// whole job done without the heap lock.
	lock(&h.lock)

	...

	if base == 0 {
		// 内存比较大或者线程的页缓存中内存不足，从mheap的pages上获取内存，即arenas
		base, scav = h.pages.alloc(npages)
		if base == 0 {
			var ok bool
			// 内存不够，扩容
			growth, ok = h.grow(npages)
			if !ok {
				unlock(&h.lock)
				return nil
			}
			base, scav = h.pages.alloc(npages)
			if base == 0 {
				throw("grew heap, but no adequate free space found")
			}
		}
	}
	if s == nil {
		// 分配一个mspan对象
		s = h.allocMSpanLocked()
	}
	unlock(&h.lock)

HaveSpan:
	...
	return s
}
```
其整体流程如下：
![大对象](./fig-09.webp)
## 参考
<https://www.yuque.com/aceld/golang/qzyivn>
<https://www.luozhiyun.com/archives/434>

