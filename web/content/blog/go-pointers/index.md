---
title: "golang指针讨论"
date: 2023-05-16
summary: "Go 的三种指针：普通指针、unsafe.Pointer 与 uintptr 的区别，以及它们之间的类型转换。"
tags: ["Go"]
draft: false
---

golang中有三种指针，分别是：
1. 普通的指针类型，如var ptr *T，定一个指向T类型的指针；
2. unsafe包提供的pointer，可以指向任意类型的指针；
3. uintptr，本质上是一个无符号的整型；

## 指针介绍
### 普通指针类型
普通指针可以通过引用来修改变量的值；
```go
count := 2
res := GetCount(&count)
fmt.Println(res)

func GetCount(count *int)*int{
    *count++
    return count
}
```
这类指针和c语言的指针很类似，这里就不做过多介绍了；
### unsafe.Pointer
首先来看一下官方文档对这类指针的介绍：
```go
Pointer represents a pointer to an arbitrary type. There are four special operations
available for type Pointer that are not available for other types:    //  Pointer代表了一个任意类型的指针。Pointer类型有四种特殊的操作是其他类型不能使用的:
   - A pointer value of any type can be converted to a Pointer.       //  任意类型的指针可以被转换为Pointer
   - A Pointer can be converted to a pointer value of any type.       //  Pointer可以被转换为任务类型的值的指针
   - A uintptr can be converted to a Pointer.                         //  uintptr可以被转换为Pointer
   - A Pointer can be converted to a uintptr.                         //  Pointer可以被转换为uintptr
Pointer therefore allows a program to defeat the type system and read and write
arbitrary memory. It should be used with extreme care.                //  因此Pointer允许程序不按类型系统的要求来读写任意的内存，应该非常小心地使用它。
```
综上所述，unsafe.Pointer类型的指针和uintptr类型的指针之间可以进行转换，unsafe.Pointer类型的指针主要是用来进行桥接，用于不同类型的指针转换。
### uintptr
```go
// uintptr is an integer type that is large enough to hold the bit pattern of any pointer.
// uintptr是一个能足够容纳指针位数大小的整数类型
type uintptr uintptr
```
可以看出来，uintptr本质上是是整数类型，也就是说他只是一个值，并不引用一个对象，因此：

1. 如果uintptr相关联的对象移动，uintptr并不会更新；
2. golang在GC时不认为uintptr是一个活引用，因此uintptr指向的对象也可以被GC；

## 指针类型转换
介绍完三种指针类型，下面我们来研究一下三种指针的转换：
### unsafe.Pointer与普通指针的转换
这里我们有必要讨论一下内存对齐问题，以以下两个结构体为例：
```go
type S1 struct {
	UNum1 uint8
	Num   int
	UNum2 uint8
}

type S2 struct {
	UNum1 uint8
	UNum2 uint8
	Num   int
}
```
以上两个结构体的内存占用情况如下：
**s1**
| UNum1     |         |         |         |         |         |         |         |
| --------- | ------- | ------- | ------- | ------- | ------- | ------- | ------- |
| **Num**   | **Num** | **Num** | **Num** | **Num** | **Num** | **Num** | **Num** |
| **UNum2** |         |         |         |         |         |         |         |

**s2**
| UNum1   | UNum2   |         |         |         |         |         |         |
| ------- | ------- | ------- | ------- | ------- | ------- | ------- | ------- |
| **Num** | **Num** | **Num** | **Num** | **Num** | **Num** | **Num** | **Num** |

为了证实，请看以下程序输出：
```go

s1 := S1{
    UNum1: 1,
    UNum2: 1,
    Num:   3,
}
fmt.Println(unsafe.Sizeof(s1))
fmt.Println(unsafe.Alignof(s1))
s2 := S2{
    UNum1: 1,
    Num:   3,
    UNum2: 1,
}
fmt.Println(unsafe.Sizeof(s2))
fmt.Println(unsafe.Alignof(s2))

//output
//24
//8
//16
//8
```

可以看出以上两个结构体的内存占用并不相同，那这时候进行指针类型转换会出现什么呢，见以下的实验：

```go
s1 := S1{
    UNum1: 1,
    UNum2: 1,
    Num:   3,
}
ptr := (*S2)(unsafe.Pointer(&s1))
fmt.Printf("%+v\n", *ptr)   

// output
//{UNum1:1 UNum2:144 Num:3}
```
可以看出UNum1和Num都正常赋值了，但是UNum2没有正确的赋值，也就是说明只有`内存布局相同`的结构体指针才能相互转换，否则会出现不可预料的错误。

### unsafe.Pointer与uintptr的转换
参考如下程序：
```go

type Person struct {
	age  int
	name string
}

p := &Person{age: 30, name: "Bob"}
fmt.Println(unsafe.Sizeof(*p))
fmt.Println(unsafe.Alignof(*p))

//获取到struct s中b字段的地址
p1 := unsafe.Pointer(uintptr(unsafe.Pointer(p)) + unsafe.Offsetof(p.name))

//将其转换为一个string的指针，并且打印该指针的对应的值
fmt.Println(*(*string)(p1))

//output
//Bob
```
uintptr类型的主要是用来与unsafe.Pointer配合使用来访问和操作unsafe的内存。unsafe.Pointer不能执行算术操作。要想对指针进行算术运算必须这样来做：
1. 将unsafe.Pointer转换为uintptr
2. 对uintptr执行算术运算
3. 将uintptr转换回unsafe.Pointer,然后访问uintptr地址指向的对象

需要小心的是，上面的步骤对于垃圾收集器来说应该是原子的，否则可能会导致问题。

## golang类型转换的讨论
c++是支持隐式类型转换的，但是golang不支持，同时不支持移动语义，因此伴随着`新变量类型的生成，和从旧变量的值拷贝`，就不可避免的产生了内存开销，接下来我们来讨论一下golang类型转换的相关问题，看看是否有办法减少这部分开销。

我们来分析问题的本质，为什么会出现拷贝呢，无非是因为新老对象没有用到同一份内存，类比c++，golang也提供了类似于void*的通用类型指针，那就是unsafe.Pointer，我们可以通过使用unsafe.Pointer来绕过golang的类型检查，从而实现内存复用，但是可能会出现内存安全问题，要慎重使用。

我们在上一节中讨论过，只有`内存布局`相同的结构体指针才能相互转换，我们也可以把大指针转换成小指针，只要小指针与大指针的头部内存布局相同就行，考虑到生产中我们可能对结构体相互的转换情况比较少，我们接下来讨论一下，string和[]byte的转换。

### string和[]byte的转换

```go
str := string([]byte{1,2,3,4})
bytes := []byte("1234")
```
我们来看一下reflect包中对slice和string的定义：
```go
// StringHeader is the runtime representation of a string.
// It cannot be used safely or portably and its representation may
// change in a later release.
// Moreover, the Data field is not sufficient to guarantee the data
// it references will not be garbage collected, so programs must keep
// a separate, correctly typed pointer to the underlying data.
type StringHeader struct {
	Data uintptr
	Len  int
}

// SliceHeader is the runtime representation of a slice.
// It cannot be used safely or portably and its representation may
// change in a later release.
// Moreover, the Data field is not sufficient to guarantee the data
// it references will not be garbage collected, so programs must keep
// a separate, correctly typed pointer to the underlying data.
type SliceHeader struct {
	Data uintptr
	Len  int
	Cap  int
}
```
可以看到string和slice本质上都是结构体，同时内存布局也是相同的，这是不是就意味着可以通过unsafe.Pointer进行转换呢？

答案是肯定的，如[fasthttp](https://github.com/valyala/fasthttp)中有着这样的实现:
```go
func s2b(s string) (b []byte) {
	/* #nosec G103 */
	bh := (*reflect.SliceHeader)(unsafe.Pointer(&b))
	/* #nosec G103 */
	sh := (*reflect.StringHeader)(unsafe.Pointer(&s))
	bh.Data = sh.Data
	bh.Cap = sh.Len
	bh.Len = sh.Len
	return b
}

func b2s(b []byte) string {
	/* #nosec G103 */
	return *(*string)(unsafe.Pointer(&b))
}
```
接下来我们来测试一下：
```go

func BenchmarkCopy1(b *testing.B) {
	bf := []byte{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10}
	for i := 0; i < b.N; i++ {
		str := *(*string)(unsafe.Pointer(&bf))
		_ = len(str)
	}
}
func BenchmarkCopy2(b *testing.B) {
	bf := []byte{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10}
	for i := 0; i < b.N; i++ {
		str := string(bf)
		_ = len(str)
	}
}
```
执行

```go
go test -bench . -benchmem
```
==注：
-bench regexp:只运行与正则表达式匹配的基准benchmarks  
-benchmem:为基准测试打印内存分配的统计数据==
结果：
```go
goos: darwin
goarch: arm64
pkg: poniter_test
BenchmarkCopy1-10       1000000000               0.3158 ns/op          0 B/op          0 allocs/op
BenchmarkCopy2-10       77747901                14.83 ns/op           64 B/op          1 allocs/op
PASS
ok      poniter_test    2.000s
```
可以看出少了一次内存分配，性能提升还是比较明显的。
这里要注意小于32字节的[]byte，可能会被分配在栈上从而被无法捕捉到，由于allocs/op只计算堆分配，所以为了让它被分配在堆上，我们需要让它大于这个值。
