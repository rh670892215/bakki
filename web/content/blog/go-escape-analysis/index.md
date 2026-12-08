---
title: "golang的内存逃逸"
date: 2023-08-13
summary: "Go 的内存逃逸：变量为何、何时从栈上逃逸到堆上。"
tags: ["Go"]
draft: false
---

内存逃逸：
在一段程序中，每一个函数都会有自己的内存区域存放自己的局部变量、返回地址等，这些内存会由编译器在栈中进行分配，每一个函数都会分配一个栈桢，在函数运行结束后进行销毁，但是有些变量我们想在函数运行结束后仍然使用它，那么就需要把这个变量在堆上分配，**这种从"栈"上逃逸到"堆"上的现象就成为内存逃逸**
golang的程序变量会携带一组数据，如果编译器可以检测出变量的生命周期完全可知，那么就可以在`栈上`分配，否则就说他`逃逸`了，必须在`堆上`分配；

一般在以下几种情况可能发生内存逃逸：
1. 在函数调用中将局部变量的指针返回；
2. slice类型通过append操作后执行了扩容，存储空间重新进行分配；
3. 在slice中存储了指针；
4. 发送指针或带有指针的值到channel；
5. 在interface{}类型调用方法；

那么如何避免内存逃逸呢？
```go
package main

import "unsafe"

type A struct {
	s *string
}

func (a *A) string() string {
	return *a.s
}

func newA(str string) A {
	return A{s: &str}
}

type B struct {
	s unsafe.Pointer
}

func (b *B) string() string {
	return *(*string)(b.s)
}

func newB(str string) B {
	return B{s: noescape(unsafe.Pointer(&str))}
}

func noescape(p unsafe.Pointer) unsafe.Pointer {
	x := uintptr(p)
	return unsafe.Pointer(x ^ 0)
}

func main() {
	str := "hello"
	a := newA(str)
	b := newB(str)

	s1 := a.string()
	s2 := b.string()

	_ = s1 + s2
}
```
执行：
```go
go build -gcflags=-m main.go
```
结果如下：
```bash
# command-line-arguments
./main.go:9:6: can inline (*A).string
./main.go:13:6: can inline newA
./main.go:21:6: can inline (*B).string
./main.go:29:6: can inline noescape
./main.go:25:6: can inline newB
./main.go:26:22: inlining call to noescape
./main.go:34:6: can inline main
./main.go:36:11: inlining call to newA
./main.go:37:11: inlining call to newB
./main.go:37:11: inlining call to noescape
./main.go:39:16: inlining call to (*A).string
./main.go:40:16: inlining call to (*B).string
./main.go:9:7: leaking param: a to result ~r0 level=2
./main.go:13:11: moved to heap: str
./main.go:21:7: leaking param: b to result ~r0 level=2
./main.go:25:11: str does not escape
./main.go:29:15: p does not escape
./main.go:42:9: s1 + s2 does not escape
```

可以看到B的string没有发生内存逃逸，这是因为调用了`noescape`函数，这是一个系统实现的函数，在源码中多次使用，如果可以确定变量不会发生内存逃逸可以使用这个方法，来告诉编译器该指针不会发生内存逃逸，来让编译器决定该变量分配到栈上还是堆上，而不是强制分配到堆上；
<strong>该方法慎用</strong>

## 参考文献
https://segmentfault.com/a/1190000040450335
https://mp.weixin.qq.com/s/VzRTHz1JaDUvNRVB_yJa1A
https://mp.weixin.qq.com/s/wJmztRMB1ZAAIItyMcS0tw