---
title: "golang的GC源码阅读"
date: 2023-08-23
summary: "基于 Go 1.18.4 源码分析 GC：三种触发条件与完整的 GC 流程。"
tags: ["Go", "GC", "源码阅读"]
draft: false
---

## 总览
之前我们讨论过golang的gc原理，三色标记法+混合写屏障，学习过原理后结合网上的文章和源码，本文从源码维度进行分析，加深理解。
本文就v1.18.4版本的golang进行分析。

## 源码分析

### 触发时机
```go
func (t gcTrigger) test() bool {
	if !memstats.enablegc || panicking != 0 || gcphase != _GCoff {
		return false
	}
	switch t.kind {
	case gcTriggerHeap:
		// Non-atomic access to gcController.heapLive for performance. If
		// we are going to trigger on this, this thread just
		// atomically wrote gcController.heapLive anyway and we'll see our
		// own write.
		return gcController.heapLive >= gcController.trigger
	case gcTriggerTime:
		if gcController.gcPercent.Load() < 0 {
			return false
		}
		lastgc := int64(atomic.Load64(&memstats.last_gc_nanotime))
		return lastgc != 0 && t.now-lastgc > forcegcperiod
	case gcTriggerCycle:
		// t.n > work.cycles, but accounting for wraparound.
		return int32(t.n-work.cycles) > 0
	}
	return true
}
```
上面的方法是gc检查的入口，可以看到有三种触发gc的时条件：
- gcTriggerHeap：堆内存的分配达到达控制器计算的触发堆大小；
- gcTriggerTime：如果一定时间内没有触发，就会触发新的循环；
- gcTriggerCycle：要求启动新一轮的GC, 已启动则跳过；

对于`gcTriggerTime`，源码中定义如下：
```go
var forcegcperiod int64 = 2 * 60 * 1e9
```
默认是2min检查一次，即若2min没有进行gc则强制进行GC。

我们主要来看下`gcTriggerHeap`的case。
`heapLive`的值在内存分配的时候进行计算，主要来研究GC阈值的计算逻辑。

首先计算`triggerRatio`，可以通过`runtime.GOGC`配置GC的时机，但是内部会根据偏移量进行微调：
- 实际增长率越大, 触发系数偏移值越小, 小于0时下次触发GC会提早；
- CPU占用率越大, 触发系数偏移值越小, 小于0时下次触发GC会提早；
- 原触发系数越大, 触发系数偏移值越小, 小于0时下次触发GC会提早；

计算trigger比率的源码如下：
```go
nextTriggerRatio := gcController.endCycle(now, int(gomaxprocs), work.userForced)

func (c *gcControllerState) endCycle(now int64, procs int, userForced bool) float64 {
	...
	const triggerGain = 0.5

	// 目标heap增长率：（下次 GC 完后堆大小 - 堆存活大小）/ 堆存活大小
	goalGrowthRatio := c.effectiveGrowthRatio()
	// 实际heap增长率：总大小/存活大小-1
	actualGrowthRatio := float64(c.heapLive)/float64(c.heapMarked) - 1
	// 触发系数偏移值：目标增长率 - 原触发系数 - CPU占用率 / 目标CPU占用率 * (实际增长率 - 原触发系数)
	triggerError := goalGrowthRatio - c.triggerRatio - utilization/gcGoalUtilization*(actualGrowthRatio-c.triggerRatio)

	// 根据偏移值调整触发系数，每次只调整偏移值的一半
	triggerRatio := c.triggerRatio + triggerGain*triggerError

	...

	return triggerRatio
}
```
计算好比率后，计算实际触发GC的堆大小的阈值，这里会做`triggerRatio`的限制，上限`0.95 * (gcPercent/100）`下限`0.6 * (gcPercent/100）`，接着通过公式`当前标记存活的大小 * (1 + triggerRatio)`计算trigger，即触发GC的堆内存阈值。
源码如下：
```go
func (c *gcControllerState) oldCommit(triggerRatio float64) {
	// gcPercent由环境变量GOGC决定
	gcPercent := c.gcPercent.Load()

	// Compute the next GC goal, which is when the allocated heap
	// has grown by GOGC/100 over the heap marked by the last
	// cycle.
	goal := ^uint64(0)
	if gcPercent >= 0 {
		goal = c.heapMarked + c.heapMarked*uint64(gcPercent)/100
	}

	// Set the trigger ratio, capped to reasonable bounds.
	if gcPercent >= 0 {
		scalingFactor := float64(gcPercent) / 100
		// triggerRatio 上限是0.95
		maxTriggerRatio := 0.95 * scalingFactor
		if triggerRatio > maxTriggerRatio {
			triggerRatio = maxTriggerRatio
		}

		// triggerRatio 下限是0.6
		minTriggerRatio := 0.6 * scalingFactor
		if triggerRatio < minTriggerRatio {
			triggerRatio = minTriggerRatio
		}
	} else if triggerRatio < 0 {
		triggerRatio = 0
	}
	c.triggerRatio = triggerRatio

	trigger := ^uint64(0)
	if gcPercent >= 0 {
		// 计算trigger = 当前标记存活的大小 * (1 + triggerRatio)
		trigger = uint64(float64(c.heapMarked) * (1 + triggerRatio))
		// Don't trigger below the minimum heap size.
		minTrigger := c.heapMinimum
		if !isSweepDone() {
			sweepMin := atomic.Load64(&c.heapLive) + sweepMinHeapDistance
			if sweepMin > minTrigger {
				minTrigger = sweepMin
			}
		}
		if trigger < minTrigger {
			trigger = minTrigger
		}
		if int64(trigger) < 0 {
			print("runtime: heapGoal=", c.heapGoal, " heapMarked=", c.heapMarked, " gcController.heapLive=", c.heapLive, " initialHeapLive=", work.initialHeapLive, "triggerRatio=", triggerRatio, " minTrigger=", minTrigger, "\n")
			throw("trigger underflow")
		}
		if trigger > goal {
			// The trigger ratio is always less than GOGC/100, but
			// other bounds on the trigger may have raised it.
			// Push up the goal, too.
			goal = trigger
		}
	}

	// Commit to the trigger and goal.
	c.trigger = trigger
	atomic.Store64(&c.heapGoal, goal)
	...
}
```
读取`GOGC`初始化`gcPercent`的源码如下，读取后后续通过一系列的函数调用来原子的初始化`gcPercent`。
```go
func readGOGC() int32 {
	p := gogetenv("GOGC")
	if p == "off" {
		return -1
	}
	if n, ok := atoi32(p); ok {
		return n
	}
	return 100
}
```

看完GC的触发时机，下面我们来讨论一下GC的流程。
### GC流程
#### 主动GC
首先来看一下主动触发GC的函数，流程如下：
1. 等待上一轮GC结束；
2. 开启新一轮的GC；
3. 等待本轮GC结束；
4. 等待清理全部待处理的内存管理单元，让出P；
5. 将本阶段的堆内存状态快照发出来；

源码如下：
```go
func GC() {
	// 加载当前的GC轮数
	n := atomic.Load(&work.cycles)
	// 等待第n轮GC结束，即上一轮GC结束
	gcWaitOnMark(n)

	// 开始GC
	gcStart(gcTrigger{kind: gcTriggerCycle, n: n + 1})

	// 等待n+1轮GC结束，即本轮
	gcWaitOnMark(n + 1)

	// 等待清理全部待处理的内存管理单元
	for atomic.Load(&work.cycles) == n+1 && sweepone() != ^uintptr(0) {
		sweep.nbgsweep++
		// 让出P
		Gosched()
	}

	for atomic.Load(&work.cycles) == n+1 && !isSweepDone() {
		Gosched()
	}

	mp := acquirem()
	cycle := atomic.Load(&work.cycles)
	if cycle == n+1 || (gcphase == _GCmark && cycle == n+2) {
		// 将本阶段的堆内存状态快照发出来
		mProf_PostSweep()
	}
	releasem(mp)
}
```
接下来我们主要研究`gcStart()`函数，来探究GC的流程。
#### gcStart
```go
func gcStart(trigger gcTrigger) {
	// 在一些不可抢占的情况或不稳定的情况下不进行GC
	// 获取当前M
	mp := acquirem()
	// 获取当前G，若G对象是M的g0（表示当前线程正在执行非Go代码）、或M持有的锁的数量大于1、或者M的preemptoff字段不为空（表示M处于不可抢占状态），则满足这些条件的情况下不会启动垃圾回收
	if gp := getg(); gp == mp.g0 || mp.locks > 1 || mp.preemptoff != "" {
		// 释放M
		releasem(mp)
		return
	}
	// 释放M
	releasem(mp)
	mp = nil

	// 处理未清扫的span，并再次检查GC条件
	for trigger.test() && sweepone() != ^uintptr(0) {
		sweep.nbgsweep++
	}

	// 获取信号量work.startSema，确保在GC前所有的必要条件已经满足
	semacquire(&work.startSema)
	// 再次检查GC条件
	if !trigger.test() {
		semrelease(&work.startSema)
		return
	}

	// 检查是否是手动调用GC
	work.userForced = trigger.kind == gcTriggerCycle

	// In gcstoptheworld debug mode, upgrade the mode accordingly.
	// We do this after re-checking the transition condition so
	// that multiple goroutines that detect the heap trigger don't
	// start multiple STW GCs.
	mode := gcBackgroundMode
	if debug.gcstoptheworld == 1 {
		mode = gcForceMode
	} else if debug.gcstoptheworld == 2 {
		mode = gcForceBlockMode
	}

	// 等待gcsema和worldsema信号，准备STW
	semacquire(&gcsema)
	semacquire(&worldsema)

	if trace.enabled {
		traceGCStart()
	}

	// 检查所有P完成延迟的mcache刷新
	for _, p := range allp {
		if fg := atomic.Load(&p.mcache.flushGen); fg != mheap_.sweepgen {
			println("runtime: p", p.id, "flushGen", fg, "!= sweepgen", mheap_.sweepgen)
			throw("p mcache not flushed")
		}
	}

	// 启动后台标记任务
	gcBgMarkStartWorkers()

	// 系统调用，重置标记相关状态
	systemstack(gcResetMarkState)

	// work初始化
	work.stwprocs, work.maxprocs = gomaxprocs, gomaxprocs
	if work.stwprocs > ncpu {
		// This is used to compute CPU time of the STW phases,
		// so it can't be more than ncpu, even if GOMAXPROCS is.
		work.stwprocs = ncpu
	}
	work.heap0 = atomic.Load64(&gcController.heapLive)
	work.pauseNS = 0
	work.mode = mode

	now := nanotime()
	work.tSweepTerm = now
	work.pauseStart = now
	if trace.enabled {
		traceGCSTWStart(1)
	}

	// STW
	systemstack(stopTheWorldWithSema)
	// 并发标记前确认清理结束
	systemstack(func() {
		finishsweep_m()
	})

	// 清理sync.pool和sudog缓存，sync.pool管理对象池，sudog用于表示等待的goroutine，
	clearpools()

	// 更新GC轮数
	work.cycles++

	// 清理控制器状态，表示开始新一轮的GC
	gcController.startCycle(now, int(gomaxprocs))
	work.heapGoal = gcController.heapGoal

	// In STW mode, disable scheduling of user Gs. This may also
	// disable scheduling of this goroutine, so it may block as
	// soon as we start the world again.
	if mode != gcBackgroundMode {
		schedEnableUser(false)
	}

	// 设置GC状态是_GCmark，启用写屏障
	setGCPhase(_GCmark)

	// 初始化后台扫描需要的状态
	gcBgMarkPrepare() // Must happen before assist enable.
	// 扫描栈、全局对象等根对象
	gcMarkRootPrepare()

	// 标记所有tiny alloc等待合并的对象
	gcMarkTinyAllocs()

	// 启用mutator assisets协助线程，这里是为了防止GC的速度赶不上内存分配的速度，导致GC永远无法结束，所以使用协助线程保证GC可以完成
	atomic.Store(&gcBlackenEnabled, 1)

	// 确保不可抢占
	mp = acquirem()

	// 系统调用，启动程序，start the world，后台任务开始标记堆中的对象
	systemstack(func() {
		now = startTheWorldWithSema(trace.enabled)
		// 记录STW时间
		work.pauseNS += now - work.pauseStart
		work.tMark = now
		memstats.gcPauseDist.record(now - work.pauseStart)
	})

	// 等待worldsema信号
	semrelease(&worldsema)
	// 释放M
	releasem(mp)

	// 让出G
	if mode != gcBackgroundMode {
		Gosched()
	}

	semrelease(&work.startSema)
}
```
其大体分以下几步：
- gcBgMarkStartWorkers，启动后台标记任务；
- STW；
- startCycle；
- setGCPhase(_GCmark)，开启写屏障；
- gcMarkTinyAllocs()，标记tiny对象；
- start the world；

##### gcBgMarkStartWorkers
```go
func gcBgMarkStartWorkers() {
	// 每个P启动一个标记协程
	for gcBgMarkWorkerCount < gomaxprocs {
		go gcBgMarkWorker()

		// 挂起，等待gcBgMarkWorker中完成标记协程与P的绑定后唤醒
		notetsleepg(&work.bgMarkReady, -1)
		noteclear(&work.bgMarkReady)

		gcBgMarkWorkerCount++
	}
}
```
给每个P绑定一个标记协程。

##### STW
```go
func stopTheWorldWithSema() {
	// 获取当前的g
	_g_ := getg()

	// If we hold a lock, then we won't be able to stop another M
	// that is blocked trying to acquire the lock.
	if _g_.m.locks > 0 {
		throw("stopTheWorld: holding locks")
	}

	// 拿锁
	lock(&sched.lock)
	// 设置计数，记录已经停止的p数量
	sched.stopwait = gomaxprocs
	atomic.Store(&sched.gcwaiting, 1)
        // 发送抢占信息抢占所有 G，后将 p 状态置为 syscall
	preemptall()
	// 停止当前的p，并将状态配置成stop
	_g_.m.p.ptr().status = _Pgcstop // Pgcstop is only diagnostic.
	sched.stopwait--
	// 遍历所有的p，将每一个p停止，并将状态设置成stop
	for _, p := range allp {
		s := p.status
		if s == _Psyscall && atomic.Cas(&p.status, s, _Pgcstop) {
			if trace.enabled {
				traceGoSysBlock(p)
				traceProcStop(p)
			}
			p.syscalltick++
			sched.stopwait--
		}
	}
	// 将空闲状态(idle)的P停止，并设置状态成stop
	for {
		p := pidleget()
		if p == nil {
			break
		}
		p.status = _Pgcstop
		sched.stopwait--
	}
	wait := sched.stopwait > 0
	unlock(&sched.lock)

	// 等待阻塞的g完成，并停止
	if wait {
		for {
			// wait for 100us, then try to re-preempt in case of any races
			if notetsleep(&sched.stopnote, 100*1000) {
				noteclear(&sched.stopnote)
				break
			}
			preemptall()
		}
	}

	// sanity checks
	bad := ""
	if sched.stopwait != 0 {
		bad = "stopTheWorld: not stopped (stopwait != 0)"
	} else {
		for _, p := range allp {
			if p.status != _Pgcstop {
				bad = "stopTheWorld: not stopped (status != _Pgcstop)"
			}
		}
	}
	if atomic.Load(&freezing) != 0 {
		lock(&deadlock)
		lock(&deadlock)
	}
	if bad != "" {
		throw(bad)
	}

	worldStopped()
}
```
首先抢占全部的g，并将p的状态设置成syscall，然后遍历全部的p，逐个停止，并将p的状态修改成stop，具体一共分成三步：
1. 停止全部正在运行的p；
2. 停止所有空闲的p；
3. 等待所有正在系统调用的p返回，并停止；（计数实现）

##### startCycle
```go
func (c *gcControllerState) startCycle(markStartTime int64, procs int) {
	c.heapScanWork.Store(0)
	c.stackScanWork.Store(0)
	c.globalsScanWork.Store(0)
	c.bgScanCredit = 0
	c.assistTime = 0
	c.dedicatedMarkTime = 0
	c.fractionalMarkTime = 0
	c.idleMarkTime = 0
	c.markStartTime = markStartTime
	c.stackScan = atomic.Load64(&c.scannableStackSize)

	// 确保GC后的目标堆大小heapGoal比当前存活的堆大小要大一点点
	if goexperiment.PacerRedesign {
		if c.heapGoal < c.heapLive+64<<10 {
			// 64<<10 = 65536
			c.heapGoal = c.heapLive + 64<<10
		}
	} else {
		// 1<<20 = 104876
		if c.heapGoal < c.heapLive+1<<20 {
			c.heapGoal = c.heapLive + 1<<20
		}
	}

	// gcBackgroundUtilization = 0.25，GC所占P的目标是是25%
	totalUtilizationGoal := float64(procs) * gcBackgroundUtilization
	// dedicatedMarkWorkersNeeded = P的数量*25%后四舍五入
	c.dedicatedMarkWorkersNeeded = int64(totalUtilizationGoal + 0.5)
	utilError := float64(c.dedicatedMarkWorkersNeeded)/totalUtilizationGoal - 1
	const maxUtilError = 0.3
	if utilError < -maxUtilError || utilError > maxUtilError {
		// Rounding put us more than 30% off our goal. With
		// gcBackgroundUtilization of 25%, this happens for
		// GOMAXPROCS<=3 or GOMAXPROCS=6. Enable fractional
		// workers to compensate.
		if float64(c.dedicatedMarkWorkersNeeded) > totalUtilizationGoal {
			// Too many dedicated workers.
			c.dedicatedMarkWorkersNeeded--
		}
		// 计算每一个P分得的时间片，若整体占cpu的25%，有5个p，那么每个p占用的时间片就是0.05
		c.fractionalUtilizationGoal = (totalUtilizationGoal - float64(c.dedicatedMarkWorkersNeeded)) / float64(procs)
	} else {
		c.fractionalUtilizationGoal = 0
	}

	// STW时，只有专用线程工作，其他全部停止
	if debug.gcstoptheworld > 0 {
		c.dedicatedMarkWorkersNeeded = int64(procs)
		c.fractionalUtilizationGoal = 0
	}

	// 清理每一个P的状态
	for _, p := range allp {
		p.gcAssistTime = 0
		p.gcFractionalMarkTime = 0
	}

	// Compute initial values for controls that are updated
	// throughout the cycle.
	c.revise()

	if debug.gcpacertrace > 0 {
		assistRatio := c.assistWorkPerByte.Load()
		print("pacer: assist ratio=", assistRatio,
			" (scan ", gcController.heapScan>>20, " MB in ",
			work.initialHeapLive>>20, "->",
			c.heapGoal>>20, " MB)",
			" workers=", c.dedicatedMarkWorkersNeeded,
			"+", c.fractionalUtilizationGoal, "\n")
	}
}
```
这里计算两个参数，用来控制标记的频率：
- dedicatedMarkWorkersNeeded：整体分得的占用CPU的比例；
- fractionalUtilizationGoal：每个P分得的时间片；

若P的数量是4的倍数，则将标记协程的数量设置成P/4；
若P的数量不能被4整除，则通过控制标记协程执行时长的方式，来使全局标记协程对CPU的使用率趋近于25%；

##### setGCPhase
```go
func setGCPhase(x uint32) {
	atomic.Store(&gcphase, x)
	writeBarrier.needed = gcphase == _GCmark || gcphase == _GCmarktermination
	writeBarrier.enabled = writeBarrier.needed || writeBarrier.cgo
}

var writeBarrier struct {
	enabled bool    // compiler emits a check of this before calling write barrier
	pad     [3]byte // compiler uses 32-bit load for "enabled" field
	needed  bool    // whether we need a write barrier for current GC phase
	cgo     bool    // whether we need a write barrier for a cgo check
	alignme uint64  // guarantee alignment so that compiler can use a 32 or 64-bit load
}
```
开启写屏障；

##### gcMarkTinyAllocs
```go
func gcMarkTinyAllocs() {
	assertWorldStopped()

	for _, p := range allp {
		c := p.mcache
		if c == nil || c.tiny == 0 {
			continue
		}
		_, span, objIndex := findObject(c.tiny, 0, 0)
		gcw := &p.gcw
		// 标记全部活跃的tiny对象grey，并将其加入gcw队列
		greyobject(c.tiny, 0, 0, span, gcw, objIndex)
	}
}
```
遍历所有的p，将mcache中的tiny对象全部置灰；

##### start the world
```go
func startTheWorldWithSema(emitTraceEvent bool) int64 {
	assertWorldStopped()

	// 获取并锁定当前m，确保不可抢占
	mp := acquirem() // disable preemption because it can be holding p in a local var
	if netpollinited() {
		list := netpoll(0) // non-blocking
		injectglist(&list)
	}
	lock(&sched.lock)

	procs := gomaxprocs
	if newprocs != 0 {
		procs = newprocs
		newprocs = 0
	}
	p1 := procresize(procs)
	sched.gcwaiting = 0
	if sched.sysmonwait != 0 {
		sched.sysmonwait = 0
		notewakeup(&sched.sysmonnote)
	}
	unlock(&sched.lock)

	worldStarted()

	// 遍历全部p，将p与队员的m重新绑定，唤醒全部的p
	for p1 != nil {
		p := p1
		p1 = p1.link.ptr()
		if p.m != 0 {
			mp := p.m.ptr()
			p.m = 0
			if mp.nextp != 0 {
				throw("startTheWorld: inconsistent mp->nextp")
			}
			mp.nextp.set(p)
			notewakeup(&mp.park)
		} else {
			// Start M to run P.  Do not start another M below.
			newm(nil, p, -1)
		}
	}

	// Capture start-the-world time before doing clean-up tasks.
	startTime := nanotime()
	if emitTraceEvent {
		traceGCSTWDone()
	}

	wakep()

	// 释放m
	releasem(mp)

	return startTime
}
```

#### 调度

```go
func schedule() {
	...
	// 这里判断是否要进行GC
	if gp == nil && gcBlackenEnabled != 0 {
		// 正在进行GC，找GC的协程
		gp = gcController.findRunnableGCWorker(_g_.m.p.ptr())
		if gp != nil {
			tryWakeP = true
		}
	}
	...
	execute(gp, inheritTime)
}
```
调度的函数中若发现正在进行GC，则去寻找GC标记的协程进行调度。

```go
func (c *gcControllerState) findRunnableGCWorker(_p_ *p) *g {
	if gcBlackenEnabled == 0 {
		throw("gcControllerState.findRunnable: blackening not enabled")
	}

	if !gcMarkWorkAvailable(_p_) {
		return nil
	}

	// 从全局标记协程池gcBgMarkWorkerPool中取出g
	node := (*gcBgMarkWorkerNode)(gcBgMarkWorkerPool.pop())
	if node == nil {
		return nil
	}

	decIfPositive := func(ptr *int64) bool {
		for {
			v := atomic.Loadint64(ptr)
			if v <= 0 {
				return false
			}

			if atomic.Casint64(ptr, v, v-1) {
				return true
			}
		}
	}

	// 确定标记协程的工作状态
	if decIfPositive(&c.dedicatedMarkWorkersNeeded) {
		_p_.gcMarkWorkerMode = gcMarkWorkerDedicatedMode
	} else if c.fractionalUtilizationGoal == 0 {
		// No need for fractional workers.
		gcBgMarkWorkerPool.push(&node.node)
		return nil
	} else {
		delta := nanotime() - c.markStartTime
		if delta > 0 && float64(_p_.gcFractionalMarkTime)/float64(delta) > c.fractionalUtilizationGoal {
			// Nope. No need to run a fractional worker.
			gcBgMarkWorkerPool.push(&node.node)
			return nil
		}
		// Run a fractional worker.
		_p_.gcMarkWorkerMode = gcMarkWorkerFractionalMode
	}

	// Run the background mark worker.
	gp := node.gp.ptr()
	casgstatus(gp, _Gwaiting, _Grunnable)
	if trace.enabled {
		traceGoUnpark(gp, 0)
	}
	return gp
}
```
这里从全局标记协程池gcBgMarkWorkerPool中取出g，这个全局标记协程池gcBgMarkWorkerPool，是在我们上面讨论过的`gcBgMarkStartWorkers`函数中，为每一个P都开一个标记协程，具体开的协程入口函数就是下面的`gcBgMarkWorker`函数，可以看出是使用`gcBgMarkWorkerNode`对协程进行封装，然后通过`gcBgMarkWorkerPool.push(&node.node)`统一放在`gcBgMarkWorkerPool`中进行调度的。
```go
func gcBgMarkWorker() {
	gp := getg()

	gp.m.preemptoff = "GC worker init"
	// 使用gcBgMarkWorkerNode封装标记协程
	node := new(gcBgMarkWorkerNode)
	gp.m.preemptoff = ""

	node.gp.set(gp)

	node.m.set(acquirem())
	...

	for {
		// Go to sleep until woken by
		// gcController.findRunnableGCWorker.
		gopark(func(g *g, nodep unsafe.Pointer) bool {
			node := (*gcBgMarkWorkerNode)(nodep)

			if mp := node.m.ptr(); mp != nil {
				releasem(mp)
			}

			// gcBgMarkWorkerPool中添加node
			gcBgMarkWorkerPool.push(&node.node)
			
			return true
		}, unsafe.Pointer(node), waitReasonGCWorkerIdle, traceEvGoBlock, 0)
		...
		}
}
```
上面这段代码展示了node节点的常见，即标记协程池的赋值，此外在`gcBgMarkWorker`方法中下面这段逻辑也很重要：
```go
func gcBgMarkWorker() {
	...

	// 根据不同的调度模式，执行gcDrain
	systemstack(func() {
			casgstatus(gp, _Grunning, _Gwaiting)
			switch pp.gcMarkWorkerMode {
			default:
				throw("gcBgMarkWorker: unexpected gcMarkWorkerMode")
			// 专一模式. 需要完整执行完标记任务，不可被抢占
			case gcMarkWorkerDedicatedMode:
				// 先以可抢占模式执行，若有协程进行抢占，则将抢占协程放入全局队列，然后以不抢占模式运行
				gcDrain(&pp.gcw, gcDrainUntilPreempt|gcDrainFlushBgCredit)
				if gp.preempt {
					// 将抢占协程放入全局队列
					if drainQ, n := runqdrain(pp); n > 0 {
						lock(&sched.lock)
						globrunqputbatch(&drainQ, int32(n))
						unlock(&sched.lock)
					}
				}
				// Go back to draining, this time
				// without preemption.
				gcDrain(&pp.gcw, gcDrainFlushBgCredit)
			// 分时模式. 当标记协程执行时长达到一定比例后，可以被抢占
			case gcMarkWorkerFractionalMode:
				gcDrain(&pp.gcw, gcDrainFractional|gcDrainUntilPreempt|gcDrainFlushBgCredit)
			// 空闲模式. 随时可以被抢占
			case gcMarkWorkerIdleMode:
				gcDrain(&pp.gcw, gcDrainIdle|gcDrainUntilPreempt|gcDrainFlushBgCredit)
			}
			casgstatus(gp, _Gwaiting, _Grunning)
		})
	...
}
```
这段逻辑是通过不同的GC模式来调用`gcDrain`方法，不同的GC模式常量定义如下，`gcDrain`方法是并发标记阶段的核心，下面来研究下。
```go
const (
	gcMarkWorkerNotWorker gcMarkWorkerMode = iota

	// 专一模式. 需要完整执行完标记任务，不可被抢占
	gcMarkWorkerDedicatedMode

	// 分时模式. 当标记协程执行时长达到一定比例后，可以被抢占
	gcMarkWorkerFractionalMode

	// 空闲模式. 随时可以被抢占
	gcMarkWorkerIdleMode
)
```
GC的标记工作模式。

#### 标记阶段
标记阶段的核心函数是`gcDrain`，在讨论其流程前，我们先来看下`gcWork`数据结构。
```go
type gcWork struct {
	// 双缓存，存储灰色对象列表指针
	wbuf1, wbuf2 *workbuf

	// 在这个gcWork中，已经标记了多少字节的数据
	bytesMarked uint64

	// 在这个gcWork中，已经扫描了多少堆内存
	heapScanWork int64

	// 是否已经把一些灰色对象的指针从gcWork中移出，放到了全局的工作列表中
	flushedWork bool
}
```
整个GC的过程使用`gcWork`存储灰色对象，其中`workbuf`是双缓存，轮流使用。
灰对象缓存队列分为两层：
- 每个P私有的gcWork，实现上由两条单向链表构成，采用轮换机制使用；
- 全局队列workType.full，底层是一个通过CAS操作维护的栈结构，由所有P共享；

下面来看`gcDrain`函数：
```go
func gcDrain(gcw *gcWork, flags gcDrainFlags) {
	if !writeBarrier.needed {
		throw("gcDrain phase incorrect")
	}

	gp := getg().m.curg
	preemptible := flags&gcDrainUntilPreempt != 0
	flushBgCredit := flags&gcDrainFlushBgCredit != 0
	idle := flags&gcDrainIdle != 0

	initScanWork := gcw.heapScanWork

	checkWork := int64(1<<63 - 1)
	var check func() bool
	// 根据不同的GC标记模式，采取不同的策略
	if flags&(gcDrainIdle|gcDrainFractional) != 0 {
		checkWork = initScanWork + drainCheckThreshold
		if idle {
			check = pollWork
		} else if flags&gcDrainFractional != 0 {
			check = pollFractionalWorkerExit
		}
	}

	// 标记根对象
	if work.markrootNext < work.markrootJobs {
		// Stop if we're preemptible or if someone wants to STW.
		for !(gp.preempt && (preemptible || atomic.Load(&sched.gcwaiting) != 0)) {
			job := atomic.Xadd(&work.markrootNext, +1) - 1
			if job >= work.markrootJobs {
				break
			}
			markroot(gcw, job, flushBgCredit)
			if check != nil && check() {
				goto done
			}
		}
	}

	// 遍历gcw队列，进行消费
	for !(gp.preempt && (preemptible || atomic.Load(&sched.gcwaiting) != 0)) {
		// 将本地一部分工作放入全局队列
		if work.full == 0 {
			gcw.balance()
		}

		// 试从 p 本地队列中获取灰色对象，无锁
		b := gcw.tryGetFast()
		if b == 0 {
			// 尝试从全局队列中获取灰色对象，加锁
			b = gcw.tryGet()
			if b == 0 {
				// 因为缺灰，会释放写屏障缓存，进行补灰操作
				wbBufFlush(nil, 0)
				b = gcw.tryGet()
			}
		}
		if b == 0 {
			// 标记完成
			break
		}
		scanobject(b, gcw)

		// 若已经标记了一定数量的对象 gcCreditSlack = 2000
		if gcw.heapScanWork >= gcCreditSlack {
			// 把扫描的对象数量添加到全局
			gcController.heapScanWork.Add(gcw.heapScanWork)
			if flushBgCredit {
				// 记录这次扫描的内存字节数用于减少辅助标记的工作量
				gcFlushBgCredit(gcw.heapScanWork - initScanWork)
				initScanWork = 0
			}
			checkWork -= gcw.heapScanWork
			gcw.heapScanWork = 0

			if checkWork <= 0 {
				checkWork += drainCheckThreshold
				if check != nil && check() {
					break
				}
			}
		}
	}

done:
	// Flush remaining scan work credit.
	if gcw.heapScanWork > 0 {
		// 把扫描的对象数量添加到全局
		gcController.heapScanWork.Add(gcw.heapScanWork)
		if flushBgCredit {
			// 记录这次扫描的内存字节数用于减少辅助标记的工作量
			gcFlushBgCredit(gcw.heapScanWork - initScanWork)
		}
		gcw.heapScanWork = 0
	}
}
```
其主要是以下几步：
1. 根据不同的mode采取不同的GC策略；
2. 标记根对象；
3. 消费gcw队列中的灰色对象；
4. 更新全局标记数据；

##### 根据不同的mode采取不同的GC策略
每次扫描完根对象，都会check一下是否需要推出标记任务，根据mode的不同check的策略也不同：
- gcDrainUntilPreempt：当 G 被抢占时返回；
- gcDrainIdle：调用 runtime.pollWork，当 P 上包含其他待执行 G 时返回；
- gcDrainFractional：调用 runtime.pollFractionalWorkerExit，当 CPU 的占用率超过 fractionalUtilizationGoal 的 20% 时返回；

##### 标记根对象
```go
func markroot(gcw *gcWork, i uint32, flushBgCredit bool) int64 {
	// Note: if you add a case here, please also update heapdump.go:dumproots.
	var workDone int64
	var workCounter *atomic.Int64
	switch {
	// 扫描已初始化的全局变量
	case work.baseData <= i && i < work.baseBSS:
		workCounter = &gcController.globalsScanWork
		for _, datap := range activeModules() {
			workDone += markrootBlock(datap.data, datap.edata-datap.data, datap.gcdatamask.bytedata, gcw, int(i-work.baseData))
		}
	// 扫描未初始化的全局变量
	case work.baseBSS <= i && i < work.baseSpans:
		workCounter = &gcController.globalsScanWork
		for _, datap := range activeModules() {
			workDone += markrootBlock(datap.bss, datap.ebss-datap.bss, datap.gcbssmask.bytedata, gcw, int(i-work.baseBSS))
		}
	// 扫描finalizer队列，finalizer队列存储所有需要执行终结器的对象，GC时会遍历这个列表，将其中的对象标记为灰色，以防止它们被回收
	case i == fixedRootFinalizers:
		for fb := allfin; fb != nil; fb = fb.alllink {
			cnt := uintptr(atomic.Load(&fb.cnt))
			scanblock(uintptr(unsafe.Pointer(&fb.fin[0])), cnt*unsafe.Sizeof(fb.fin[0]), &finptrmask[0], gcw, nil)
		}
	// 释放已终止g的栈
	case i == fixedRootFreeGStacks:
		// Switch to the system stack so we can call
		// stackfree.
		systemstack(markrootFreeGStacks)
	// 扫描mspan中的special对象，special对象：1.有终结器的对象; 2.包含了指向其他 Go 对象的指针的非 Go 对象;
	case work.baseSpans <= i && i < work.baseStacks:
		// mark mspan.specials
		markrootSpans(gcw, int(i-work.baseSpans))

	default:
		// 扫描当前g的栈
		workCounter = &gcController.stackScanWork
		if i < work.baseStacks || work.baseEnd <= i {
			printlock()
			print("runtime: markroot index ", i, " not in stack roots range [", work.baseStacks, ", ", work.baseEnd, ")\n")
			throw("markroot: bad index")
		}
		gp := work.stackRoots[i-work.baseStacks]

		status := readgstatus(gp) // We are not in a scan state
		if (status == _Gwaiting || status == _Gsyscall) && gp.waitsince == 0 {
			gp.waitsince = work.tstart
		}


		systemstack(func() {
			
			userG := getg().m.curg
			selfScan := gp == userG && readgstatus(userG) == _Grunning
			if selfScan {
				casgstatus(userG, _Grunning, _Gwaiting)
				userG.waitreason = waitReasonGarbageCollectionScan
			}

			stopped := suspendG(gp)
			if stopped.dead {
				gp.gcscandone = true
				return
			}
			if gp.gcscandone {
				throw("g already scanned")
			}
			workDone += scanstack(gp, gcw)
			gp.gcscandone = true
			resumeG(stopped)

			if selfScan {
				casgstatus(userG, _Gwaiting, _Grunning)
			}
		})
	}
	if goexperiment.PacerRedesign {
		if workCounter != nil && workDone != 0 {
			workCounter.Add(workDone)
			if flushBgCredit {
				gcFlushBgCredit(workDone)
			}
		}
	}
	return workDone
}
```
这里我理解对于根对象的选取有：已初始化的全局对象、未初始化的全局对象、finalizer队列、mspan中的special对象、当前g的栈中的对象；

下面看一下`scanblock`函数：
```go
func scanblock(b0, n0 uintptr, ptrmask *uint8, gcw *gcWork, stk *stackScanState) {
	b := b0
	n := n0
	// 遍历扫描的地址
	for i := uintptr(0); i < n; {
		// 找到bitmap中对应的byte
		bits := uint32(*addb(ptrmask, i/(goarch.PtrSize*8)))
		if bits == 0 {
			i += goarch.PtrSize * 8
			continue
		}
		// 遍历每个byte
		for j := 0; j < 8 && i < n; j++ {
			// 若该地址存在指针
			if bits&1 != 0 {
				p := *(*uintptr)(unsafe.Pointer(b + i))
				if p != 0 {
					// 将该对象至灰
					if obj, span, objIndex := findObject(p, b, i); obj != 0 {
						greyobject(obj, b, i, span, gcw, objIndex)
					} else if stk != nil && p >= stk.stack.lo && p < stk.stack.hi {
						stk.putPtr(p, false)
					}
				}
			}
			bits >>= 1
			i += goarch.PtrSize
		}
	}
}
```
这里使用位图ptrmask辅助加速流程. 在ptrmask当中，每个bit位对应了一个指针大小（8B）的位置的标识信息，指明当前位置是否是指针，倘若非指针，则直接跳过扫描。

对于栈的扫描比较复杂，这里暂时未研究明白。
##### 消费gcw中的对象
首先来看下对象扫描函数：
```go
func scanobject(b uintptr, gcw *gcWork) {
	sys.Prefetch(b)

	// 获取b的heapBits对象
	hbits := heapBitsForAddr(b)
	// 获取b对应的span
	s := spanOfUnchecked(b)
	// span对应对象的大小
	n := s.elemsize
	if n == 0 {
		throw("scanobject n == 0")
	}

	if n > maxObletBytes {
		if b == s.base() {
			
			if s.spanclass.noscan() {
				// Bypass the whole scan.
				gcw.bytesMarked += uint64(n)
				return
			}

			for oblet := b + maxObletBytes; oblet < s.base()+s.elemsize; oblet += maxObletBytes {
				if !gcw.putFast(oblet) {
					gcw.put(oblet)
				}
			}
		}

		n = s.base() + s.elemsize - b
		if n > maxObletBytes {
			n = maxObletBytes
		}
	}

	// 顺沿当前对象的成员指针，扫描后续的对象
	var i uintptr
	for i = 0; i < n; i, hbits = i+goarch.PtrSize, hbits.next() {
		// 通过 heapArena 中的 bitmap 记录的信息，加速遍历过程
		bits := hbits.bits()
		if bits&bitScan == 0 {
			break // no more pointers in this object
		}
		if bits&bitPointer == 0 {
			continue // not a pointer
		}

		
		obj := *(*uintptr)(unsafe.Pointer(b + i))
		
		if obj != 0 && obj-b >= n {
			// 将遍历到的对象置灰
			if obj, span, objIndex := findObject(obj, b, i); obj != 0 {
				greyobject(obj, b, i, span, gcw, objIndex)
			}
		}
	}
	gcw.bytesMarked += uint64(n)
	gcw.heapScanWork += int64(i)
}
```
其主要步骤如下：
1. 获取给定对象的`heapbits`对象，它包含了对象的内存布局信息，可以用来加速遍历过程；
2. 获取给定对象所在的`span`，及`span`中对象的大小`elemsize`；
3. 若对象的大小大于`maxObletBytes`（128kb），则将对象分割成多个小的部分并添加到`gcw`中；
4. 遍历给定对象的成员指针；
5. 对于每个成员指针，检查它指向的对象是否在给定对象之外，并置灰；
6. 更新统计信息；

在看具体的置灰函数前，先来看下golang是如何实现三色标记法的。
每个对象都有从属的span，span结构如下：
```go
type mspan struct {
    ...
    allocBits  *gcBits
    gcmarkBits *gcBits
    ...
}

type gcBits uint8
```
其中：
- allocBits：一个bit位对应一个object大小的内存块，置1表示已使用，置0表示空闲；
- gcmarkBits：GC阶段使用，置1表示对象存活；

三色实现：
- 黑色：对象在mspan.gcmarkBits中bit位值为1，且对象已经离开灰对象缓存队列；
- 灰色：对象在mspan.gcmarkBits中bit位值为1，且对象仍处于灰对象缓存队列中；
- 白色：对象在mspan.gcmarkBits中bit位值位0；

下面来看下置灰函数`greyObject`：
```go
func greyobject(obj, base, off uintptr, span *mspan, gcw *gcWork, objIndex uintptr) {
    ..
    // 在其所属的 mspan 中，将对应位置的 gcMark bitmap 位置为 1
    mbits.setMarked()
    
    ...
    // 将对象添加到当前 p 的本地队列
    if !gcw.putFast(obj) {
        gcw.put(obj)
    }
}
```
##### 辅助标记
`mutator assists`，主要是为了防止heap增速太快, 在GC执行的过程中如果同时运行的G分配了内存, 那么这个G会被要求辅助GC做一部分的工作。
分配内存的函数中有这样一段：
```go
func mallocgc(size uintptr, typ *_type, needzero bool) unsafe.Pointer {
    ...
    var assistG *g
    if gcBlackenEnabled != 0 {       
        assistG = getg()
        if assistG.m.curg != nil {
            assistG = assistG.m.curg
        }
        // 每个g会有资产
        assistG.gcAssistBytes -= int64(size)

        if assistG.gcAssistBytes < 0 {     
            // 当前g负债了      
            gcAssistAlloc(assistG)
        }
    }
}
```
上面讨论过的`gcDrain`函数中有这样一段：
```go
                // 若已经标记了一定数量的对象 gcCreditSlack = 2000
		if gcw.heapScanWork >= gcCreditSlack {
			// 把扫描的对象数量添加到全局
			gcController.heapScanWork.Add(gcw.heapScanWork)
			if flushBgCredit {
				// 记录这次扫描的内存字节数用于减少辅助标记的工作量
				gcFlushBgCredit(gcw.heapScanWork - initScanWork)
				initScanWork = 0
			}
			checkWork -= gcw.heapScanWork
			gcw.heapScanWork = 0

			if checkWork <= 0 {
				checkWork += drainCheckThreshold
				if check != nil && check() {
					break
				}
			}
		}
```
这里若GC标记协程标记的量大于2000，则将多出来的部分作为全局资产存起来，在辅助标记的时候使用；
辅助标记的源码如下：
```go
func gcAssistAlloc(gp *g) {
	...
retry:
	assistWorkPerByte := gcController.assistWorkPerByte.Load()
	assistBytesPerWork := gcController.assistBytesPerWork.Load()
	// 计算负债，计算需要进行标记的大小
	debtBytes := -gp.gcAssistBytes
	scanWork := int64(assistWorkPerByte * float64(debtBytes))
	if scanWork < gcOverAssistWork {
		scanWork = gcOverAssistWork
		debtBytes = int64(assistBytesPerWork * float64(scanWork))
	}

	// 获取全局资产
	bgScanCredit := atomic.Loadint64(&gcController.bgScanCredit)
	stolen := int64(0)
	if bgScanCredit > 0 {
		if bgScanCredit < scanWork {
			stolen = bgScanCredit
			gp.gcAssistBytes += 1 + int64(assistBytesPerWork*float64(stolen))
		} else {
			stolen = scanWork
			gp.gcAssistBytes += debtBytes
		}
		atomic.Xaddint64(&gcController.bgScanCredit, -stolen)

		scanWork -= stolen
		// 全局资产可以抵当前g中的债务，无需进行标记，直接返回
		if scanWork == 0 {
			if traced {
				traceGCMarkAssistDone()
			}
			return
		}
	}

	if trace.enabled && !traced {
		traced = true
		traceGCMarkAssistStart()
	}

	// 切换到g0，开始标记
	systemstack(func() {
		gcAssistAlloc1(gp, scanWork)
	})

	completed := gp.param != nil
	gp.param = nil
	if completed {
		gcMarkDone()
	}

	if gp.gcAssistBytes < 0 {
		if gp.preempt {
			Gosched()
			goto retry
		}

		if !gcParkAssist() {
			goto retry
		}
	}
	if traced {
		traceGCMarkAssistDone()
	}
}
```
这里逻辑还比较清晰，通过本地债务和全局信用的对比来判断当前的g需要辅助标记多少的内存。

##### 写屏障
```go
// writebarrier pass inserts write barriers for store ops (Store, Move, Zero)
// when necessary (the condition above). It rewrites store ops to branches
// and runtime calls, like
//
// if writeBarrier.enabled {
// gcWriteBarrier(ptr, val) // Not a regular Go call
// } else {
// *ptr = val
// }
```
在执行`Store`,`Move`,`Zero`等汇编操作的时候加入写屏障。

汇编函数会调用`runtime.wbBufFlush`将`write barrier`的缓存任务添加到GC的工作队列中进行处理，具体的标记流程和并发标记一致，这里不再赘述。

注意看这里，分配内存的函数当判断正在GC时则会将对象置灰：
```go
func mallocgc(size uintptr, typ *_type, needzero bool) unsafe.Pointer {
        ...
        if gcphase != _GCoff {
            gcmarknewobject(span, uintptr(x), size, scanSize)
        }
        ...
}

func gcmarknewobject(span *mspan, obj, size, scanSize uintptr) {
    ...
    objIndex := span.objIndex(obj)
    // 标记对象
    span.markBitsForIndex(objIndex).setMarked()
    ...
}
```

#### 完成标记
```go
func gcMarkDone() {
	// Ensure only one thread is running the ragged barrier at a
	// time.
	semacquire(&work.markDoneSema)

top:
	// 再次检查标记任务是否全部结束
	if !(gcphase == _GCmark && work.nwait == work.nproc && !gcMarkWorkAvailable(nil)) {
		semrelease(&work.markDoneSema)
		return
	}

	semacquire(&worldsema)

	// Flush all local buffers and collect flushedWork flags.
	gcMarkDoneFlushed = 0
	systemstack(func() {
		gp := getg().m.curg
		casgstatus(gp, _Grunning, _Gwaiting)
		forEachP(func(_p_ *p) {
			// 将p的写屏障缓冲中的对象写入gcw
			wbBufFlush1(_p_)

			// 将gcw中缓存的对象加入全局队列
			_p_.gcw.dispose()
			// 校验写屏障缓冲区是否刷新完成
			if _p_.gcw.flushedWork {
				atomic.Xadd(&gcMarkDoneFlushed, 1)
				_p_.gcw.flushedWork = false
			}
		})
		casgstatus(gp, _Gwaiting, _Grunning)
	})

	if gcMarkDoneFlushed != 0 {
		// 若写屏障缓冲区未刷新完成，继续校验标记任务是否完成
		semrelease(&worldsema)
		goto top
	}

	// 记录完成标记阶段开始的时间和STW开始的时间
	now := nanotime()
	work.tMarkTerm = now
	work.pauseStart = now
	getg().m.preemptoff = "gcing"
	if trace.enabled {
		traceGCSTWStart(0)
	}
	// STW
	systemstack(stopTheWorldWithSema)

	// 判断所有p的本地gcw是否标记完成，即gcw中没有对象
	restart := false
	systemstack(func() {
		for _, p := range allp {
			wbBufFlush1(p)
			if !p.gcw.empty() {
				restart = true
				break
			}
		}
	})
	// 若存在p的本地gcw未标记完成
	if restart {
		getg().m.preemptoff = ""
		systemstack(func() {
			// start the world
			now := startTheWorldWithSema(true)
			work.pauseNS += now - work.pauseStart
			memstats.gcPauseDist.record(now - work.pauseStart)
		})
		semrelease(&worldsema)
		goto top
	}

        // 关闭辅助标记协程及后台标记协程
	atomic.Store(&gcBlackenEnabled, 0)

	// 唤醒所有因辅助GC而休眠的g
	gcWakeAllAssists()

	semrelease(&work.markDoneSema)

	// 恢复用户协程的调度，但此时处在STW，唤醒的协程并不会立即执行，要等start the world
	schedEnableUser(true)

	// 计算下一次执行GC需要的heap阈值
	nextTriggerRatio := gcController.endCycle(now, int(gomaxprocs), work.userForced)

	// 执行标记终止
	gcMarkTermination(nextTriggerRatio)
}
```
步骤如下：
1. 遍历全部p的本地gcw，并将其中的任务全部加入到全局队列，接着判断所有p的本地gcw是否是空，若非空则跳转到本函数的起始处继续执行上面的步骤；
2. STW；
3. 关闭辅助标记协程及后台标记协程；
4. 唤醒所有因辅助GC而休眠的g；
5. 恢复用户协程的调度，但此时处在STW，唤醒的协程并不会立即执行，要等start the world；
6. 计算下一次执行GC需要的heap阈值；
7. 执行标记终止；

而终止标记函数，`gcMarkTermination`的主要流程如下：
1. GC阶段设置成`_GCmarktermination`
2. 确认标记工作完成；
3. GC阶段设置成`_GCoff`；
4. start the world；
5. 更新统计信息；
6. 开始清扫工作；

这个`gcMarkTermination`函数的代码比较长，但是逻辑并不复杂，主要是做一些确认工作和统计工作。
#### 后台清扫
```go
func gcSweep(mode gcMode) {
    assertWorldStopped()
    ...


    // 唤醒后台清扫任务
    lock(&sweep.lock)
    if sweep.parked {
        sweep.parked = false
        ready(sweep.g, 0, true)
    }
    unlock(&sweep.lock)
}
```
这里的`ready`函数是用来将指定的g标记成可以运行状态的。
在`main`主协程中有这样一句代码：
```go
func main() {
    ...
    gcenable()
    ...
}
```
```go
func gcenable() {
	// Kick off sweeping and scavenging.
	c := make(chan int, 2)
	go bgsweep(c)
	go bgscavenge(c)
	<-c
	<-c
	memstats.enablegc = true // now that runtime is initialized, GC is okay
}
```
```go
func bgsweep(c chan int) {
	sweep.g = getg()

	lockInit(&sweep.lock, lockRankSweep)
	lock(&sweep.lock)
	sweep.parked = true
	c <- 1
	goparkunlock(&sweep.lock, waitReasonGCSweepWait, traceEvGoBlock, 1)

	for {
                // 每扫描一个span，会主动让出执行权
		for sweepone() != ^uintptr(0) {
			sweep.nbgsweep++
			Gosched()
		}
		for freeSomeWbufs(true) {
			Gosched()
		}
		lock(&sweep.lock)
		if !isSweepDone() {
			// This can happen if a GC runs between
			// gosweepone returning ^0 above
			// and the lock being acquired.
			unlock(&sweep.lock)
			continue
		}
                // 清扫完成，继续阻塞
		sweep.parked = true
		goparkunlock(&sweep.lock, waitReasonGCSweepWait, traceEvGoBlock, 1)
	}
}
```
可以看到，在异步启动的bgsweep方法中，会首先将当前协程gopark挂起，等待被唤醒。
当在标记终止阶段被唤醒后，会进入for循环，每轮完成一个mspan的清扫工作，随后就调用Gosched方法主动让出P的执行权，采用这种懒清扫的方式逐步推进标记清扫流程。

而核心的清扫过程在`sweepone`函数中：
```go
func sweepone() uintptr {
    ...
    sl := sweep.active.begin()
    ...
    for {
        // 查找到一个待清扫的 mspan
        s := mheap_.nextSpanForSweep()
        ...
        if s, ok := sl.tryAcquire(s); ok {
            npages = s.npages
            // 对一个 mspan 进行清扫
            if s.sweep(false) {
                mheap_.reclaimCredit.Add(npages)
            } else {
                npages = 0
            }
            break
        }
    }
    sweep.active.end(sl)


    ...
    return npages
}
```
实际负责清扫的`sweep`函数：
```go
func (sl *sweepLocked) sweep(preserve bool) bool {
	...
	if spc.sizeclass() != 0 {
		// 回收小对象
		if nfreed > 0 {
			// 是否有任何对象被释放
			s.needzero = 1
			stats := memstats.heapStats.acquire()
			atomic.Xadduintptr(&stats.smallFreeCount[spc.sizeclass()], uintptr(nfreed))
			memstats.heapStats.release()
		}
		// 是否需要保留span
		if !preserve {
			// 不保留
			if nalloc == 0 {
				// span中没有剩余的对象，将span直接释放到heap
				mheap_.freeSpan(s)
				return true
			}
			// span中有剩余的对象，将span释放到mcentral
			if uintptr(nalloc) == s.nelems {
				mheap_.central[spc].mcentral.fullSwept(sweepgen).push(s)
			} else {
				mheap_.central[spc].mcentral.partialSwept(sweepgen).push(s)
			}
		}
	} else if !preserve {
		// 回收大对象
		if nfreed != 0 {
			// 有对象被释放
			if debug.efence > 0 {
				s.limit = 0 // prevent mlookup from finding this span
				sysFault(unsafe.Pointer(s.base()), size)
			} else {
				// 直接释放到heap中
				mheap_.freeSpan(s)
			}
			stats := memstats.heapStats.acquire()
			atomic.Xadduintptr(&stats.largeFreeCount, 1)
			atomic.Xadduintptr(&stats.largeFree, size)
			memstats.heapStats.release()
			return true
		}

		// 没有任何对象被释放，那么它会将 span 直接添加到 full+swept 列表中
		mheap_.central[spc].mcentral.fullSwept(sweepgen).push(s)
	}
	return false
}
```
这段代码的主要工作是处理 span 中的对象，根据对象的大小和数量，以及是否有对象被释放，来决定如何处理 span。

## 总结
这两个配图摘自参考中的blog：
![总结](./fig-01.webp)
![gc流程](./fig-02.webp)

## 参考
<https://mp.weixin.qq.com/s/Db19tKNer8D6FX6UG-Yujw>
<https://www.luozhiyun.com/archives/475>