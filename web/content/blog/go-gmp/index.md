---
title: "golang的GMP"
date: 2023-08-08
summary: "Go 调度器的 GMP 模型：进程、线程与协程的区别，G / M / P 的数据结构与调度流程。"
tags: ["Go", "并发"]
draft: false
---

go语言拥有强大的并发能力，这归功于golang中的协程goroutine，对于其GMP模型网上的资源有很多，这里在学习之后进行总结，加深理解。

首先对比一下进程、线程、协程：（对于这里的区别本文不做过多赘述，本文只来探究golang的协程模型，这里后续单写一篇文章进行介绍）
- 进程：程序运行的单位，是操作系统进行资源分配和调度的基本单位，进程间内存隔离，可以通过管道、信号、套接字等手段进行通信，同时，进程间切换的代价较高，需要从用户态切换成内核态，需要保存和回复比较多的上下文信息；
- 线程：线程是操作系统能够进行调度的最小单位，一个进程中可以开启多个线程，多个线程共享进程的内存空间，因此线程之间的通信比较简单，但是线程的崩溃可能会导致其他线程的崩溃，线程的切换开销小于进程，需要保存的上下文信息较少，但是也需要从用户态切换成内核态；
- 协程：协程是用户态的轻量级线程，协程的切换不需要切换到内核态，在用户态就可以实现切换，因此切换代价很小，只涉及到栈指针和程序计数器的切换，不需要上下文的保存和恢复，但是需要程序员维护协程的状态，进行调度和切换；

golang之所以天然支持高并发就是因为其goroutine，本文对golang的协程调度进行研究。
## GMP模型
- G：协程结构体，一个`go func()`就会创建一个G；
- M：内核线程，直接与操作系统进行交互，CPU调度的基本单元；
- P：解耦G和M，管理`goroutine`的处理器，维护一个局部可运行的G队列；

![GMP-调度](./fig-01.webp)
- 全局队列：存放等待运行的G；
- P的本地队列：与全局队列类似，也是存放等待运行的G，存放G的上限是256，若其中存储G的数量超过上限，则从本地队列中取出一半G放入到全局队列；
- P列表：在程序初始化时P的数量就确定了，最多有`GOMAXPROCS`个；
- M：从P中拿G执行，优先从本地队列中取，本地队列中若没有可执行的G则从全局队列中取一部分加入到本地队列或从其他本地队列偷一半放到自己P的本地队列。M运行G，G执行完成后会获取下一个G；M的最大数量是10000，若没有足够的M可以执行P，比如所有的M阻塞住了，但是还有很多P等待执行，这时就会新创建M；

为什么一定要有P呢？
![GM模型](./fig-02.gif)
起初的golang使用的是GM模型（Go1.1之前），如上图所示，由一个全局队列管理全部的g，这个全局队列有一把大锁，m想获取g的时候就需要获取这把大锁，因此当并发量大的时候这把大锁就成为了性能瓶颈。
golang在原有的GM模型上增加了P，来对G和M解耦。

```go
// 查看GOMAXPROCS的值，也就是P的数量
func getGOMAXPROCS() int {
	return runtime.GOMAXPROCS(0)
}
```
其调度过程如下：
![go-func调度周期](./fig-03.webp)

1. 执行`go func()`，创建G；
2. G优先入本地队列，若本地队列满了则入全局队列；
3. M从P中获取G执行，优先从本地队列获取，若本地队列没有则在全局队列中获取或从其他的MP组合偷P来执行；
4. 若正在执行的G发生系统调用或遇到了阻塞，则会选取一个空闲的M或新建一个M接管阻塞的G，当前的M继续执行下一个G；

## 数据结构
### G
```go
type g struct { 
    // 当前 Goroutine 的栈内存范围 [stack.lo, stack.hi)
    stack       stack 
    // 用于调度器抢占式调度  
    stackguard0 uintptr   

    _panic       *_panic  
    _defer       *_defer  
    // 当前 Goroutine 占用的线程
    m            *m       
    // 存储 Goroutine 的调度相关的数据
    sched        gobuf 
    // Goroutine 的状态
    atomicstatus uint32 
    // 抢占信号
    preempt       bool // preemption signal, duplicates stackguard0 = stackpreempt
    // 抢占时将状态修改成 `_Gpreempted`
    preemptStop   bool // transition to _Gpreempted on preemption; otherwise, just deschedule
    // 在同步安全点收缩栈
    preemptShrink bool // shrink stack at synchronous safe point
    ...
}
```
```go
type gobuf struct {
    // 栈指针
    sp   uintptr
    // 程序计数器
    pc   uintptr
    // gobuf对应的Goroutine
    g    guintptr 
    // 系统调用的返回值
    ret  sys.Uintreg
    ...
}
```
G状态：
```go
const (
    //  刚刚被分配并且还没有被初始化
    _Gidle = iota // 0 
    // 没有执行代码，没有栈的所有权，存储在运行队列中
    _Grunnable // 1 
    // 可以执行代码，拥有栈的所有权，被赋予了内核线程 M 和处理器 P
    _Grunning // 2 
    // 正在执行系统调用，拥有栈的所有权，没有执行用户代码，
    // 被赋予了内核线程 M 但是不在运行队列上
    _Gsyscall // 3 
    // 由于运行时而被阻塞，没有执行用户代码并且不在运行队列上，
    // 但是可能存在于 Channel 的等待队列上
    _Gwaiting // 4  
    // 表示当前goroutine没有被使用，没有执行代码，可能有分配的栈
    _Gdead // 6  
    // 栈正在被拷贝，没有执行代码，不在运行队列上
    _Gcopystack // 8 
    // 由于抢占而被阻塞，没有执行用户代码并且不在运行队列上，等待唤醒
    _Gpreempted // 9 
    // GC 正在扫描栈空间，没有执行代码，可以与其他状态同时存在
    _Gscan          = 0x1000 
    ...
)
```

### M
```go
type m struct {
    // 持有调度栈的 Goroutine
    g0      *g       
    // 处理 signal 的 G
    gsignal       *g           
    // 线程本地存储 thread-local
    tls           [6]uintptr   // thread-local storage (for x86 extern register)
    // 当前运行的G
    curg          *g       // current running goroutine
    caughtsig     guintptr // goroutine running during fatal signal
    // 正在运行代码的P
    p             puintptr // attached p for executing go code (nil if not executing go code)
    nextp         puintptr
    // 之前使用的P
    oldp          puintptr  
    ...
}
```

### P
```go
type p struct {
    id          int32
    // p 的状态
    status      uint32  
    // 调度器调用会+1
    schedtick   uint32     // incremented on every scheduler call
    // 系统调用会+1
    syscalltick uint32     // incremented on every system call
    // 对应关联的 M
    m           muintptr    
    mcache      *mcache
    pcache      pageCache 
    // defer 结构池
    deferpool    [5][]*_defer  
    deferpoolbuf [5][32]*_defer  
    // 可运行的 Goroutine 队列，可无锁访问
    runqhead uint32
    runqtail uint32
    runq     [256]guintptr
    // 缓存可立即执行的 G
    runnext guintptr 
    // 可用的 G 列表，G 状态等于 Gdead 
    gFree struct {
        gList
        n int32
    }
    ...
}
```
P状态：
```go
const ( 
    // 表示P没有运行用户代码或者调度器 
    _Pidle = iota 
    // 被线程 M 持有，并且正在执行用户代码或者调度器
    _Prunning 
    // 没有执行用户代码，当前线程陷入系统调用
    _Psyscall
    // 被线程 M 持有，当前处理器由于垃圾回收 STW 被停止
    _Pgcstop 
    // 当前处理器已经不被使用
    _Pdead
)
```

### 调度器
```go
type schedt struct {
    ...
    lock mutex 
    // 空闲的 M 列表
    midle        muintptr  
    // 空闲的 M 列表数量
    nmidle       int32      
    // 下一个被创建的 M 的 id
    mnext        int64  
    // 能拥有的最大数量的 M  
    maxmcount    int32    
    // 空闲 p 链表
    pidle      puintptr // idle p's
    // 空闲 p 数量
    npidle     uint32
    // 处于 spinning 状态的 M 的数量
    nmspinning uint32   
    // 全局 runnable G 队列
    runq     gQueue
    runqsize int32  
    // 有效 dead G 的全局缓存.
    gFree struct {
        lock    mutex
        stack   gList // Gs with stacks
        noStack gList // Gs without stacks
        n       int32
    } 
    // sudog 结构的集中缓存
    sudoglock  mutex
    sudogcache *sudog 
    // defer 结构的池
    deferlock mutex
    deferpool [5]*_defer 
    ...
}
```

## 调度器
为了更好的理解调度器，首先来看一下golang程序的启动过程。
### 程序启动
本文使用的go版本是1.20.2
golang程序启动并不是直接从`main`函数开始的，下面是程序启动的汇编程序：
```go
TEXT runtime·rt0_go(SB),NOSPLIT|TOPFRAME,$0
	
        ...
        // 初始化G0
	MOVD	$runtime·g0(SB), g
	...
        // 初始化M0
	MOVD	$runtime·m0(SB), R2

	// 绑定M0和G0
	MOVD	g, m_g0(R2)
	MOVD	R2, g_m(g)

	...

	// 初始化main参数
	BL	runtime·args(SB)
        // 初始化os
	BL	runtime·osinit(SB)
        // 初始化调度器
	BL	runtime·schedinit(SB)

	// main函数入口
	MOVD	$runtime·mainPC(SB), R2		// entry
        CALL	runtime·newproc(SB)
	...

	// 开始调度器循环
	BL	runtime·mstart(SB)

	...

// main函数入口地址
DATA	runtime·mainPC+0(SB)/8,$runtime·main(SB)
GLOBL	runtime·mainPC(SB),RODATA,$8
```

### 调度器初始化
再来看`schedinit`函数：
```go
// 源码文件路径：/src/runtime/proc.go
func schedinit() {
        ...
	// raceinit must be the first call to race detector.
	// In particular, it must be done before mallocinit below calls racemapshadow.
	_g_ := getg()
	if raceenabled {
		_g_.racectx, raceprocctx0 = raceinit()
	}

	sched.maxmcount = 10000

	// The world starts stopped.
	worldStopped()

	moduledataverify()
	stackinit()
	mallocinit()
	cpuinit()      // must run before alginit
	alginit()      // maps, hash, fastrand must not be used before this call
	fastrandinit() // must run before mcommoninit
	mcommoninit(_g_.m, -1)
	modulesinit()   // provides activeModules
	typelinksinit() // uses maps, activeModules
	itabsinit()     // uses activeModules
	stkobjinit()    // must run before GC starts

	...

	goargs()
	goenvs()
	parsedebugvars()
	gcinit()

	lock(&sched.lock)
	sched.lastpoll = uint64(nanotime())
	procs := ncpu
	if n, ok := atoi32(gogetenv("GOMAXPROCS")); ok && n > 0 {
		procs = n
	}
	if procresize(procs) != nil {
		throw("unknown runnable goroutine during bootstrap")
	}
	unlock(&sched.lock)

	...
	
}
```
可以看到，m的上限设定成10000，p的数量初始化成`GOMAXPROCS`的值，若`GOMAXPROCS`没配置，则取cpu核心数量。

### M初始化
```go
func mcommoninit(mp *m, id int64) {
	_g_ := getg()

	// g0 stack won't make sense for user (and is not necessary unwindable).
	if _g_ != _g_.m.g0 {
		callers(1, mp.createstack[:])
	}

	lock(&sched.lock)

	if id >= 0 {
		mp.id = id
	} else {
		mp.id = mReserveID()
	}

	lo := uint32(int64Hash(uint64(mp.id), fastrandseed))
	hi := uint32(int64Hash(uint64(cputicks()), ^fastrandseed))
	if lo|hi == 0 {
		hi = 1
	}
	// Same behavior as for 1.17.
	// TODO: Simplify ths.
	if goarch.BigEndian {
		mp.fastrand = uint64(lo)<<32 | uint64(hi)
	} else {
		mp.fastrand = uint64(hi)<<32 | uint64(lo)
	}

	mpreinit(mp)
	if mp.gsignal != nil {
		mp.gsignal.stackguard1 = mp.gsignal.stack.lo + _StackGuard
	}

	// Add to allm so garbage collector doesn't free g->m
	// when it is just in a register or thread-local storage.
	mp.alllink = allm

	// NumCgoCall() iterates over allm w/o schedlock,
	// so we need to publish it safely.
	atomicstorep(unsafe.Pointer(&allm), unsafe.Pointer(mp))
	unlock(&sched.lock)

	// Allocate memory to hold a cgo traceback if the cgo call crashes.
	if iscgo || GOOS == "solaris" || GOOS == "illumos" || GOOS == "windows" {
		mp.cgoCallers = new(cgoCallers)
	}
}
```
这段程序的核心是把M0加入到全局链表`allm`中。全局变量`allm`用于存储所有活动的M的链表，这样的目的是确保垃圾回收器不会在M仅存在于寄存器或线程本地存储中时被释放。

### P初始化
```go
func procresize(nprocs int32) *p {
	assertLockHeld(&sched.lock)
	assertWorldStopped()

	// 获取之前的P个数
	old := gomaxprocs
	if old < 0 || nprocs <= 0 {
		throw("procresize: invalid arg")
	}
	if trace.enabled {
		traceGomaxprocs(nprocs)
	}

	// 更新统计信息
	now := nanotime()
	if sched.procresizetime != 0 {
		sched.totaltime += int64(old) * (now - sched.procresizetime)
	}
	sched.procresizetime = now

	// 计算需要多少位32位的字来表示全部的P
	maskWords := (nprocs + 31) / 32

	// 根据runtime.MAXGOPROCS调整p的数量
	if nprocs > int32(len(allp)) {
		// Synchronize with retake, which could be running
		// concurrently since it doesn't run on a P.
		lock(&allpLock)
		if nprocs <= int32(cap(allp)) {
			allp = allp[:nprocs]
		} else {
			nallp := make([]*p, nprocs)
			// Copy everything up to allp's cap so we
			// never lose old allocated Ps.
			copy(nallp, allp[:cap(allp)])
			allp = nallp
		}

		// 调整idlepMask、timerpMask。idlepMask和timerpMask是用于跟踪空闲P（处理器）和定时器P的位图
		if maskWords <= int32(cap(idlepMask)) {
			idlepMask = idlepMask[:maskWords]
			timerpMask = timerpMask[:maskWords]
		} else {
			nidlepMask := make([]uint32, maskWords)
			copy(nidlepMask, idlepMask)
			idlepMask = nidlepMask

			ntimerpMask := make([]uint32, maskWords)
			copy(ntimerpMask, timerpMask)
			timerpMask = ntimerpMask
		}
		unlock(&allpLock)
	}

	// 初始化新的p
	for i := old; i < nprocs; i++ {
		pp := allp[i]
		if pp == nil {
			pp = new(p)
		}
		pp.init(i)
		atomicstorep(unsafe.Pointer(&allp[i]), unsafe.Pointer(pp))
	}

	// 获取当前的p
	gp := getg()
	// 若p不是空，且id小于nprocs，则继续使用当前的p
	if gp.m.p != 0 && gp.m.p.ptr().id < nprocs {
		// continue to use the current P
		gp.m.p.ptr().status = _Prunning
		gp.m.p.ptr().mcache.prepareForSweep()
	} else {
		// 当前p已经失效，释放当前p
		if gp.m.p != 0 {
			if trace.enabled {
				traceGoSched()
				traceProcStop(gp.m.p.ptr())
			}
			gp.m.p.ptr().m = 0
		}
		gp.m.p = 0
		pp := allp[0]
		pp.m = 0
		// 设置p的状态是_Pidle
		pp.status = _Pidle
		// P0绑定M0
		acquirep(pp)
		if trace.enabled {
			traceGoStart()
		}
	}

	// g.m.p is now set, so we no longer need mcache0 for bootstrapping.
	mcache0 = nil

	// 清理未使用的P
	for i := nprocs; i < old; i++ {
		pp := allp[i]
		pp.destroy()
		// can't free P itself because it can be referenced by an M in syscall
	}

	// 重置allp长度
	if int32(len(allp)) != nprocs {
		lock(&allpLock)
		allp = allp[:nprocs]
		idlepMask = idlepMask[:maskWords]
		timerpMask = timerpMask[:maskWords]
		unlock(&allpLock)
	}

	var runnablePs *p
	// 遍历全部p
	for i := nprocs - 1; i >= 0; i-- {
		pp := allp[i]
		// 跳过当前正在使用的p
		if gp.m.p.ptr() == pp {
			continue
		}
		pp.status = _Pidle
		if runqempty(pp) {
			// 将任务列表是空的p放入空闲列表
			pidleput(pp, now)
		} else {
			// 获取空闲的m绑定到p
			pp.m.set(mget())
			pp.link.set(runnablePs)
			runnablePs = pp
		}
	}
	stealOrder.reset(uint32(nprocs))
	var int32p *int32 = &gomaxprocs // make compiler check that gomaxprocs is an int32
	atomic.Store((*uint32)(unsafe.Pointer(int32p)), uint32(nprocs))
	if old != nprocs {
		// Notify the limiter that the amount of procs has changed.
		gcCPULimiter.resetCapacity(now, nprocs)
	}
	return runnablePs
}
```
总结：
1. 首先会根据runtime.MAXGOPROCS调整p的数量，多余的截断，不足的新建p，并进行初始化，初始化的id是在allp全局数组中的索引，状态是`_Pgcstop`；
2. 同时更新用于跟踪空闲P（处理器）和定时器P的位图；
3. 然后获取M0，若M0已经和有效的P绑定上，则修改P的状态成`_Prunning`，否则获取allp[0]作为P0与M0进行绑定；
4. 超过处理器个数的P通过`p.destroy`进行释放；
5. 最后遍历`allp`检查P的状态，将空闲的P放入空闲列表；

### G初始化
G初始化的入口如下：
```go
func newproc(fn *funcval) {
	// 获取当前的g
	gp := getg()
	// 获取程序计数器
	pc := getcallerpc()
	systemstack(func() {
		// 获取新的g结构体
		newg := newproc1(fn, gp, pc)

		pp := getg().m.p.ptr()
		// 将g放入到p的运行队列
		runqput(pp, newg, true)

		if mainStarted {
			// 唤醒新的p执行g
			wakep()
		}
	})
}
```
总结：
1. `newproc`获取当前的g和调用方的程序计数器，然后调用`newproc1`创建新的g结构体；

```go
func newproc1(fn *funcval, callergp *g, callerpc uintptr) *g {
	if fn == nil {
		fatal("go of nil func value")
	}

	// 加锁，防止g的m被抢占
	mp := acquirem() // disable preemption because we hold M and P in local vars.
	pp := mp.p.ptr()
	// 获取空闲的g
	newg := gfget(pp)
	if newg == nil {
		// 若没获取到空闲的p，则新建一个p，栈大小初始化成2k
		newg = malg(_StackMin)
		casgstatus(newg, _Gidle, _Gdead)
		allgadd(newg) // publishes with a g->status of Gdead so GC scanner doesn't look at uninitialized stack.
	}
	if newg.stack.hi == 0 {
		throw("newproc1: newg missing stack")
	}

	if readgstatus(newg) != _Gdead {
		throw("newproc1: new g is not Gdead")
	}

	// 设置栈顶指针
	totalSize := uintptr(4*goarch.PtrSize + sys.MinFrameSize) // extra space in case of reads slightly beyond frame
	totalSize = alignUp(totalSize, sys.StackAlign)
	sp := newg.stack.hi - totalSize
	spArg := sp
	if usesLR {
		// caller's LR
		*(*uintptr)(unsafe.Pointer(sp)) = 0
		prepGoExitFrame(sp)
		spArg += sys.MinFrameSize
	}

	// 设置一些结构体、栈相关的指针
	memclrNoHeapPointers(unsafe.Pointer(&newg.sched), unsafe.Sizeof(newg.sched))
	newg.sched.sp = sp
	newg.stktopsp = sp
	newg.sched.pc = abi.FuncPCABI0(goexit) + sys.PCQuantum // +PCQuantum so that previous instruction is in same function
	newg.sched.g = guintptr(unsafe.Pointer(newg))
	gostartcallfn(&newg.sched, fn)
	newg.gopc = callerpc
	newg.ancestors = saveAncestors(callergp)
	newg.startpc = fn.fn
	if isSystemGoroutine(newg, false) {
		sched.ngsys.Add(1)
	} else {
		// Only user goroutines inherit pprof labels.
		if mp.curg != nil {
			newg.labels = mp.curg.labels
		}
		if goroutineProfile.active {
			// A concurrent goroutine profile is running. It should include
			// exactly the set of goroutines that were alive when the goroutine
			// profiler first stopped the world. That does not include newg, so
			// mark it as not needing a profile before transitioning it from
			// _Gdead.
			newg.goroutineProfiled.Store(goroutineProfileSatisfied)
		}
	}
	// Track initial transition?
	newg.trackingSeq = uint8(fastrand())
	if newg.trackingSeq%gTrackingPeriod == 0 {
		newg.tracking = true
	}
	casgstatus(newg, _Gdead, _Grunnable)
	gcController.addScannableStack(pp, int64(newg.stack.hi-newg.stack.lo))

	if pp.goidcache == pp.goidcacheend {
		// Sched.goidgen is the last allocated id,
		// this batch must be [sched.goidgen+1, sched.goidgen+GoidCacheBatch].
		// At startup sched.goidgen=0, so main goroutine receives goid=1.
		pp.goidcache = sched.goidgen.Add(_GoidCacheBatch)
		pp.goidcache -= _GoidCacheBatch - 1
		pp.goidcacheend = pp.goidcache + _GoidCacheBatch
	}
	newg.goid = pp.goidcache
	pp.goidcache++
	if raceenabled {
		newg.racectx = racegostart(callerpc)
		if newg.labels != nil {
			// See note in proflabel.go on labelSync's role in synchronizing
			// with the reads in the signal handler.
			racereleasemergeg(newg, unsafe.Pointer(&labelSync))
		}
	}
	if trace.enabled {
		traceGoCreate(newg, newg.startpc)
	}
	// 解锁
	releasem(mp)

	return newg
}
```
总结：
1. 首先从系统中获取空闲的g，若没有则新建一个栈大小是2k的g；
2. 设置一些g相关的结构体指针；（这里比较复杂，后续单独进行研究）

接着来看空闲g的获取：
```go
func gfget(pp *p) *g {
retry:
	// 若p的空闲列表gFree是空，且sched的空闲列表gFree非空
	if pp.gFree.empty() && (!sched.gFree.stack.empty() || !sched.gFree.noStack.empty()) {
		// golang中goroutine退出后并不会马上被系统回收，当创建新的goroutine时，系统可以从sched的gFree中取出一个已经存在的goroutine复用
		lock(&sched.gFree.lock)
		// 从sched.gFree列表中移出32个空闲的goroutine给p的gFree
		for pp.gFree.n < 32 {
			// Prefer Gs with stacks.
			gp := sched.gFree.stack.pop()
			if gp == nil {
				gp = sched.gFree.noStack.pop()
				if gp == nil {
					break
				}
			}
			sched.gFree.n--
			pp.gFree.push(gp)
			pp.gFree.n++
		}
		unlock(&sched.gFree.lock)
		goto retry
	}
	// 从p的gFree队头移出一个g返回
	gp := pp.gFree.pop()
	...
	return gp
}
```
总结：
1. 若p的空闲g列表是空，则从sched持有的空闲g列表转移32个g到p的gFree；
2. 从p的gFree的队头返回一个g；

对于`runqput`函数，是负责将g加入到p的运行队列，其流程如下：
1. 如果 next 为 false，则 runqput 将 g 添加到可运行队列的尾部。
2. 如果 next 为 true，则 runqput 将 g 放入 pp.runnext 位置。
3. 如果可运行队列已满，则 runqput 将 g 放入全局队列。
注意这里本地队列是一个上限是256的环形链表；

至此，全部的初始化工作也就完成了，下面进行调度。

调度的入口函数是`schedule`，其中寻找可执行的g的函数是`findRunnable`，我们主要对`findRunnable`函数进行研究。

```go
if pp.schedtick%61 == 0 && sched.runqsize > 0 {
    lock(&sched.lock)
    gp := globrunqget(pp, 1)
    unlock(&sched.lock)
    if gp != nil {
        return gp, false, false
    }
}
```
为了保证公平，调度器每工作61次，就会尝试从全局队列中取出待运行的g来执行。

首先在p的本地队列获取可以执行的g，源码如下：
```go
// 若inheritTime是true则返回的g继承当前剩余的时间片，若inheritTime是false则g新建一个时间片
func runqget(pp *p) (gp *g, inheritTime bool) {
	// 若runnext非空，即找到了下一个待执行的g，直接返回
	next := pp.runnext
	if next != 0 && pp.runnext.cas(next, 0) {
		return next.ptr(), true
	}

	for {
		h := atomic.LoadAcq(&pp.runqhead) // load-acquire, synchronize with other consumers
		t := pp.runqtail
		if t == h {
			return nil, false
		}
		// 遍历本地链表(环形链表，方便复用)，
		gp := pp.runq[h%uint32(len(pp.runq))].ptr()
		if atomic.CasRel(&pp.runqhead, h, h+1) { // cas-release, commits consume
			return gp, false
		}
	}
}
```
总结：
1. 本地队列先从runtext字段中获取，若不为空则直接返回，接下来遍历本地队列（环形队列）寻找g；

接下来在全局队列中拿g，源码如下：
```go
func globrunqget(pp *p, max int32) *g {
	assertLockHeld(&sched.lock)

	if sched.runqsize == 0 {
		return nil
	}

	// 计算n，用全局队列的长度/p的数量 + 1
	n := sched.runqsize/gomaxprocs + 1
	if n > sched.runqsize {
		n = sched.runqsize
	}
	if max > 0 && n > max {
		n = max
	}
        // n的上限不能超过本地队列长度的一半
	if n > int32(len(pp.runq))/2 {
		n = int32(len(pp.runq)) / 2
	}

	sched.runqsize -= n

	// 将全局队列中队首的g拿出来，作为待执行的g返回
	gp := sched.runq.pop()
	n--
	// 将“全局队列的长度/p的数量”个g从全局队列移到p的本地队列
	for ; n > 0; n-- {
		gp1 := sched.runq.pop()
		runqput(pp, gp1, false)
	}
	return gp
}
```
总结：
1. 从全局队列中获取`全局队列的长度/p的数量 + 1`个g（这个值上限是全局队列长度的一半），其中第一个g用于执行，剩余的g加入到本地队列；

接着会从网络轮询器中获取可以运行的g，也就是网络IO已经ready的g，源码如下：
```go
if netpollinited() && netpollWaiters.Load() > 0 && sched.lastpoll.Load() != 0 {
	if list := netpoll(0); !list.empty() { // non-blocking
		gp := list.pop()
		injectglist(&list)
		casgstatus(gp, _Gwaiting, _Grunnable)
		if trace.enabled {
			traceGoUnpark(gp, 0)
		}
		return gp, false, false
	}
}
```
总结：
1. 首先，它检查网络轮询器是否已经初始化，是否有等待的Goroutine，以及是否有其他线程已经在执行网络轮询。如果这些条件都满足，它会执行网络轮询；
2. netpoll(0)函数执行非阻塞的网络轮询。如果有网络I/O事件发生，它会返回一个包含了所有可运行Goroutine的列表；
3. 如果列表不为空，它会从列表中弹出一个Goroutine，并将剩余的Goroutine注入到全局的运行队列中；
4. 然后，它会将这个Goroutine的状态从等待状态（_Gwaiting）更改为可运行状态（_Grunnable）；
5. 最后，它返回这个Goroutine，以及两个表示是否从本地运行队列或全局运行队列获取Goroutine的布尔值。在这种情况下，这两个布尔值都是false，因为Goroutine是从网络轮询器中获取的；

这里在偷取其他p中的g前会先设置自旋m的数量上限，不能大于忙碌的p的一半，避免多余的cpu消耗，源码如下：
```go
if mp.spinning || 2*sched.nmspinning.Load() < gomaxprocs-sched.npidle.Load() 
```

接下来去其他的p中“偷取”g，源码如下：
```go
func stealWork(now int64) (gp *g, inheritTime bool, rnow, pollUntil int64, newWork bool) {
	pp := getg().m.p.ptr()

	ranTimer := false

	const stealTries = 4
	for i := 0; i < stealTries; i++ {
		stealTimersOrRunNextG := i == stealTries-1

		// 按照一定的顺序遍历所有的p，这里看应该是用了一个hash映射去遍历
		for enum := stealOrder.start(fastrand()); !enum.done(); enum.next() {
			// 若有GC任务等待执行，则直接返回，让出处理器
			if sched.gcwaiting.Load() {
				// GC work may be available.
				return nil, false, now, pollUntil, true
			}
			// 遍历到的p
			p2 := allp[enum.position()]
			// 若取到当前的p，continue
			if pp == p2 {
				continue
			}

			// 若是最后一次偷取尝试，且当前处理器可能有定时器任务，则偷取定时器任务
			if stealTimersOrRunNextG && timerpMask.read(enum.position()) {
				tnow, w, ran := checkTimers(p2, now)
				now = tnow
				if w != 0 && (pollUntil == 0 || w < pollUntil) {
					pollUntil = w
				}
				if ran {
					if gp, inheritTime := runqget(pp); gp != nil {
						return gp, inheritTime, now, pollUntil, ranTimer
					}
					ranTimer = true
				}
			}

			// 用idlepMask记录p的空闲状态，偷取非空闲的p中的g
			if !idlepMask.read(enum.position()) {
				if gp := runqsteal(pp, p2, stealTimersOrRunNextG); gp != nil {
					return gp, false, now, pollUntil, ranTimer
				}
			}
		}
	}

	// 若没偷取到g，则设置一个定时器，后续再进行偷取
	return nil, false, now, pollUntil, ranTimer
}
```
总结：
1. 一共尝试4次偷取，每次都去遍历所有的p，其遍历顺序是通过一个hash映射确定的；
2. 通过idlepMask来寻找非空闲的p，从中偷取g；
3. 若是最后一次偷取则偷取p的定时器队列；

这里简单介绍一下定时器队列：
- 本地的 goroutine 运行队列：这是一个环形队列，用于存储等待在该处理器上运行的 goroutine。这个队列的长度上限是 256，这意味着每个处理器最多可以管理 256 个 goroutine。当这个队列满时，新的 goroutine 会被放入全局的运行队列，或者被放入其他处理器的本地运行队列（这取决于工作窃取的策略）；
- 本地的定时器队列：这是一个按照触发时间排序的队列，用于存储该处理器上的定时器任务。这个队列没有固定的长度上限，它可以根据需要动态地增长和缩小。当一个定时器任务的触发时间到达时，运行时系统会从队列中取出这个任务并执行它；

实际的偷取g函数源码如下：
```go
func runqsteal(pp, p2 *p, stealRunNextG bool) *g {
	t := pp.runqtail
	n := runqgrab(p2, &pp.runq, t, stealRunNextG)
	if n == 0 {
		return nil
	}
	n--
	gp := pp.runq[(t+n)%uint32(len(pp.runq))].ptr()
	if n == 0 {
		return gp
	}
	h := atomic.LoadAcq(&pp.runqhead) // load-acquire, synchronize with consumers
	if t-h+n >= uint32(len(pp.runq)) {
		throw("runqsteal: runq overflow")
	}
	atomic.StoreRel(&pp.runqtail, t+n) // store-release, makes the item available for consumption
	return gp
}
```
总结：
1. 从其他的p中偷取一半的g放到当前p的本地队列，并返回第一个g；

若上面的逻辑都没有获取到可执行的g，接下来会进行一系列的校验操作，源码比较复杂这里不进行列举了，下面总结一下`findrunnable`函数的流程：
1. 首先检查是否在GC，若正在GC则暂停现在的M；
2. 从本地队列、全局队列中查找g；
3. 从网络轮询器中查找是否有g等待运行；
4. 从其他p上窃取g，窃取正在执行的p的一半g到当前p的本地队列，这里allp的遍历从随机位置的p开始，避免每次遍历都使用相同的顺序访问allp中的元素；
5. 若本地队列、全局队列、网络轮询器、其他p都没能找到g，在休眠m前进行一些检查；
6. 首先检查是否在GC mark阶段，若是，返回mark阶段的g；
7. 休眠前保存全局队列allp、idlepMask、timerpMask的快照；
8. 再次检查全局p列表，检查可执行g队列；
9. 再检查是否有GC mark的G出现，若有，获取p并回到第一步，重新执行偷取工作；
10. 检查网络轮询器；
11. 什么都没找到，休眠m；

## 一些细节问题
### golang调度器——协作与抢占
详细的过程可以看[这篇博客](https://juejin.cn/post/7217810344696954936)，这里只说结论；
#### 用户主动让出cpu
```go
func Gosched() {
	checkTimeouts()
	mcall(gosched_m)
}

// Gosched continuation on g0.
func gosched_m(gp *g) {
	if trace.enabled {
		traceGoSched()
	}
	goschedImpl(gp)
}

func goschedImpl(gp *g) {
	status := readgstatus(gp)
	if status&^_Gscan != _Grunning {
		dumpgstatus(gp)
		throw("bad g status")
	}
	casgstatus(gp, _Grunning, _Grunnable)
	// 使当前m放弃g
	dropg()
	lock(&sched.lock)
	// 将g放入全局队列等待调度
	globrunqput(gp)
	unlock(&sched.lock)

	schedule()
}
```
可以使用`Gosched`函数使g放弃当前cpu，等待调度，对用户要求较高；

#### 基于协作的抢占式调度
除了标记`//go:nosplit`的函数，在函数调用前会有检测指令，检测是否会触发栈扩张；
1. 首先，后台监控线程会对运行时间过长（≥10ms）的协程设置栈扩张标记；
2. 协程运行到任何一个函数的序言的时候，都会首先检查栈扩张标记；
3. 如果需要进行栈扩张，在进行栈扩张的时候，会夺取这个协程的运行权，从而实现抢占式调度，抢占流程与`goschedImpl`函数一致；

#### 基于信号的抢占式调度
“基于协作的抢占式调度”存在问题，那就是必须要运行函数栈的序言部分，否则没法进行抢占式调度，因此引入了基于信号的抢占式调度，流程如下：
1. M1发送信号_SIGURG；
2. M2接收到信号，并通过信号处理函数进行处理；
3. M2修改执行的上下文，并恢复到修改后的位置；
4. 重新进入调度循环，进而调度其他goroutine；

也就是说，运行时系统会定期向运行中的Goroutine发送信号。
发生时机如下：
1. STW 期间：stop-the-world
2. 在 P 上执行 safe point 函数期间：
   - Safe point 是指在程序执行期间的某个特定点，调度器可以安全地中断 Goroutine 并进行一些操作，例如垃圾回收、栈扩展等。
   - 当 Goroutine 到达 safe point 时，调度器可以选择抢占该 Goroutine，并切换到其他可运行的 Goroutine。
   sysmon 后台监控期间：
3. sysmon 是 Go 运行时系统监控的后台线程，用于监控系统状态和调整运行时参数。
   - sysmon 定期检查 Goroutine 的运行情况，如果发现某个 Goroutine 长时间运行而没有让出 CPU，sysmon 可以选择抢占该 Goroutine。
4. GC pacer 分配新的 dedicated worker 期间：
	- 在 Go 的垃圾回收过程中，GC pacer 负责控制垃圾回收的速率。
	- 当 GC pacer 分配新的 dedicated worker 时，它可以选择抢占当前正在运行的 Goroutine，以确保垃圾回收能够及时进行。
5. Panic 崩溃期间：
   - 当程序发生 panic（例如运行时错误或异常）时，当前 Goroutine 会被抢占，并且程序会进入 panic 处理流程。
   - 在 panic 处理期间，调度器会中断当前 Goroutine，并切换到 panic 处理流程中的其他 Goroutine。

这里不得不再提一下sysmon，sysmon 也叫监控线程，变动的周期性检查，功能：
1. 释放闲置超过5 分钟的 span 物理内存；
2. 如果超过2 分钟没有垃圾回收，强制执⾏；
3. 将⻓时间未处理的 netpoll 添加到全局队列；
4. 向⻓时间运⾏的 G 任务发出抢占调度(超过10ms的 g，会进⾏ retake)；
5. 收回因 syscall ⻓时间阻塞的 P；

## 总结
### 数据结构：
- G：goroutine；
- M：内核线程；
- P：processor，将G调度到M上执行，P包含了goroutine运行需要的全部资源；

调度器：调度器中存储`空闲的M`、`空闲的P`、`全局队列G`，负责全局的调度；

每个`P`都有一个本地队列，本地队列是上限256的环形队列，存储本地可以执行的`G`，若存储的`G`数量超过256个，则新增的`G`会添加到全局队列中。

### 初始化：
**程序初始化时**，先进入一段汇编程序，主要来新建`G0`和`M0`，并进行绑定，然后进入main函数，最后开启调度器循环；
**调度器初始化时**将`M`的上限设置成`10000`，`P`的数量设置成`GOMAXPROCS`，若`GOMAXPROCS`没进行配置，则默认是cpu核数；
**`M0`初始化时**将`M0`放入全局队列`allm`中；
**初始化`P`时**，`allp`是全局变量`P`的资源池，判断当前`P`的数量是否和`GOMAXPROCS`相等，即判断`allp`中的元素数量，少了补齐，多余截断。然后获取M0，若M0已经和有效的P绑定上，则修改`P`的状态成`_Prunning`，否则获取allp[0]作为P0与M0进行绑定。最后遍历`allp`检查`P`的状态，将空闲的P放入空闲列表；
**初始化`G`时**，首先从系统中获取空闲的`G`，若`P`的空闲`G`列表是空，则从sched持有的空闲`G`列表转移32个`G`到`P`的gFree，若获取不到空闲的`G`则新建一个栈大小是2k的`G`；
### 调度：
1. 调度器首先从`P`的本地队列获取待执行的`G`；
2. 从全局队列中获取`全局队列的长度/p的数量 + 1`个g（这个值上限是全局队列长度的一半），其中第一个g用于执行，剩余的g加入到本地队列；
3. 接着会从网络轮询器中获取可以运行的g，也就是网络IO已经ready的g；
4. 尝试4次偷取，向其他`P`偷取可运行的`G`，若是最后一次偷取则偷取`P`的定时器队列，从其他的`P`中偷取一半的`G`放到当前p的本地队列，并返回第一个`G`；

注：调度器每工作61次，就会尝试从全局队列中取出待运行的g来执行。

## 参考文献
https://www.yuque.com/aceld/golang/srxd6d
https://www.luozhiyun.com/archives/448
https://cbsheng.github.io/posts/%E6%8E%A2%E7%B4%A2golang%E7%A8%8B%E5%BA%8F%E5%90%AF%E5%8A%A8%E8%BF%87%E7%A8%8B/
https://juejin.cn/post/7212937418961895481
https://mp.weixin.qq.com/s/SEE2TUeZQZ7W1BKkmnelAA
https://juejin.cn/post/7217810344696954936
https://juejin.cn/post/6989157042449088519

