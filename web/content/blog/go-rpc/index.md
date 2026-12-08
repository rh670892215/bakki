---
title: "使用golang实现简单的rpc"
date: 2023-10-23
summary: "用 Go 从零实现 RPC 框架 GbankRPC：服务端、客户端与服务注册，以及超时处理、HTTP 支持、负载均衡和注册中心。"
tags: ["Go", "从零实现", "微服务"]
draft: false
---

## 导语
在学习了大佬的[博客](https://geektutu.com/post/geerpc.html)后，为了加深理解，这里进行复现总结，实现一个简单的rpc，本文的项目取名`GbankRPC`。
本文的完整代码见：[GbankRPC](https://github.com/rh670892215/GBankRPC)
RPC(Remote Procedure Call，远程过程调用)是一种计算机通信协议，允许调用不同进程空间的程序.
首先来看下RPC和微服务之间的关系：
- RPC是一种通信协议，用于在分布式系统中的不同节点之间进行远程通信，允许一个节点调用另一个节点上的方法，就像调用本地方法一样；
- 微服务是一种软件架构风格，将一个大型应用拆分成一组小型、自治的服务。每个服务都可以独立开发、部署和扩容，并通过轻量级的通信机制进行交互。微服务的目标是**提高系统的可伸缩性、灵活性和可维护性**；

本文的RPC框架实现了如下功能：
1. 协议交换；
2. 注册中心；
3. 服务发现；
4. 负载均衡；
5. 超时处理；

下面来分模块进行实现。

## 基础功能
### 服务端
对于`net/rpc`，一个函数可以被远程调用的条件如下：（[出处](https://github.com/golang/go/blob/5c8ec89cb53025bc76b242b0d2410bf5060b697e/src/net/rpc/server.go#L13)）
- the method’s type is exported. – 方法所属类型是导出的。
- the method is exported. – 方式是导出的。
- the method has two arguments, both exported (or builtin) types. – 两个入参，均为导出或内置类型。
- the method’s second argument is a pointer. – 第二个入参必须是一个指针。
- the method has return type error. – 返回值为 error 类型。

一个典型的RPC调用如下：
```go
err := client.Call("service.method", args, &reply)
```
其中Call的参数定义如下：
1. service method；
2. 输入参数；
3. 输出参数，必须是指针类型；

由此，我们将请求参数分成两部分：
1. service method；
2. 输入参数、输出参数；

将`service method`封装进header：
```go
type Header struct {
	ServiceMethod string
	// 请求序号，区分不同请求
	Seq           uint64
	Err           string
}
```
将输出参数、输出参数封装进body，至此请求`request`的结构如下：
```go
type Request struct {
	h           codec.Header
	args, reply reflect.Value
}
```

接着为了适配多种编解码方式，抽象出对消息体进行编解码的接口`Codec`：
```go
type Codec interface {
	io.Closer
	ReadHeader(*Header) error
	ReadBody(interface{}) error
	Write(*Header, interface{}) error
}
```
然后抽象出`Codec`的构造函数，可以通过`Type`得到构建函数，这部分代码与工厂模式类似，只不过返回的是构造函数而不是实例。
```go
type NewCodecFunc func(closer io.ReadWriteCloser) Codec

type Type string

const (
	JsonCodecType Type = "application/json"
	GobCodecType  Type = "application/gob"
)

var NewCodecFuncTable map[Type]NewCodecFunc

func init() {
	NewCodecFuncTable = make(map[Type]NewCodecFunc)
	NewCodecFuncTable[GobCodecType] = NewGobCodec
}
```
使用`gob`实现一个编码器：
```go
type GobCodec struct {
	conn io.ReadWriteCloser
	buf  *bufio.Writer
	dec  *gob.Decoder
	enc  *gob.Encoder
}

func NewGobCodec(conn io.ReadWriteCloser) Codec {
	// 使用缓冲区 buf 提升性能
	buf := bufio.NewWriter(conn)
	return &GobCodec{
		conn: conn,
		buf:  buf,
		dec:  gob.NewDecoder(conn),
		// 结果先写入缓冲区
		enc:  gob.NewEncoder(buf),
	}
}

func (g *GobCodec) Write(h *Header, body interface{}) error {
	var err error
	defer func() {
		// 将缓冲区中的数据统一写入连接
		g.buf.Flush()
		if err != nil {
			g.conn.Close()
		}
	}()

	if err = g.enc.Encode(h); err != nil {
		return err
	}

	if err = g.enc.Encode(body); err != nil {
		return err
	}

	return nil
}

func (g *GobCodec) ReadHeader(h *Header) error {
	return g.dec.Decode(h)
}

func (g *GobCodec) ReadBody(reply interface{}) error {
	return g.dec.Decode(reply)
}

func (g *GobCodec) Close() error {
	return g.conn.Close()
}
```
如果不加消息编码，本质上是两个tcp的conn直接通信:
```
w -> conn -> conn -> r
```
如果加上消息编码，就变成:
```
w -> bufio -> gob -> conn -> conn -> gob -> r
```

服务端和客户端的通信需要协商一些内容，如使用的协议等，对于 RPC 协议来说，这部分协商是需要自主设计的。为了提升性能，一般在报文的最开始会规划固定的字节，来协商相关的信息。比如第1个字节用来表示序列化方式，第2个字节表示压缩方式，第3-6字节表示 header 的长度，7-10 字节表示 body 的长度。
为了实现简单，本文将需要协商的信息封装入`Option`，通过`json`进行编解码，以此来协商信息，信息传输格式如下：
```
| Option{MagicNumber: xxx, CodecType: xxx} | Header{ServiceMethod ...} | Body interface{} |
| <------      固定 JSON 编码      ------>  | <-------   编码方式由 CodeType 决定   ------->|
```
在一次连接中，Option 固定在报文的最开始，Header 和 Body 可以有多个，即报文可能是这样的
```
| Option | Header1 | Body1 | Header2 | Body2 | ...
```
```go
const MagicNumber = 0x3bef5c

type Option struct {
	MagicNumber int
	CodecType   codec.Type
}
```

最后来实现服务端`server`

```go
type server struct{}

var invalidResponseBody = struct{}{}

func NewServer() *server {
	return &server{}
}

// Accept 接收每一个连接请求，并进行处理
func (s *server) Accept(ls net.Listener) {
	for {
		conn, err := ls.Accept()
		if err != nil {
			log.Println("server accept error", err)
			return
		}
		go s.ServeConn(conn)
	}
}

// ServeConn 处理单个连接
func (s *server) ServeConn(conn io.ReadWriteCloser) {
	defer conn.Close()

	var opt Option
	if err := json.NewDecoder(conn).Decode(&opt); err != nil {
		log.Println("ServerConn error", err)
		return
	}

	// option 字段校验
	if opt.MagicNumber != MagicNumber {
		log.Println("ServerConn opt.MagicNumber not MagicNumber,is ", opt.MagicNumber)
		return
	}

	f := codec.NewCodecFuncTable[opt.CodecType]
	if f == nil {
		log.Println("ServerConn opt.CodecType not define,is ", opt.CodecType)
		return
	}
	s.ServeCodec(f(conn))
}

// ServeCodec 根据编解码类型的不同读取连接数据并进行逻辑处理
func (s *server) ServeCodec(cc codec.Codec) {
	sending := new(sync.Mutex)
	wg := new(sync.WaitGroup)

	for {
		// 读取 request
		req, err := s.readRequest(cc)
		if err != nil {
			// 读取 request 过程中出现错误，直接返回
			if req == nil {
				break
			}
			req.h.Err = err.Error()
			s.sendResponse(cc, &req.h, invalidResponseBody, sending)
		}
		wg.Add(1)
		go s.handleRequest(cc, sending, wg, req)
	}
}

// 读取请求信息
func (s *server) readRequest(cc codec.Codec) (*Request, error) {
	// 读取header
	var h codec.Header
	if err := cc.ReadHeader(&h); err != nil {
		return nil, err
	}

	req := &Request{h: h}
	// 读取body
	req.args = reflect.New(reflect.TypeOf(""))
	if err := cc.ReadBody(req.args.Interface()); err != nil {
		log.Println("readRequest read body error.err = ", err)
	}
	return req, nil
}

// 处理请求
func (s *server) handleRequest(cc codec.Codec, sending *sync.Mutex, wg *sync.WaitGroup, req *Request) {
	defer wg.Done()

	// todo 完善方法调用逻辑
	req.reply = reflect.ValueOf(fmt.Sprintf("GbankRPC seq is %d", req.h.Seq))
	s.sendResponse(cc, &req.h, req.reply.Interface(), sending)
}

// 回复处理结果
func (s *server) sendResponse(cc codec.Codec, h *codec.Header, body interface{}, sending *sync.Mutex) {
	sending.Lock()
	defer sending.Unlock()

	if err := cc.Write(h, body); err != nil {
		log.Println("sendResponse write err", err)
	}
}
```
下面逐个方法来看下实现：
- Accept：输入参数是`net.Listener`，for循环等待socket连接的建立，并开启子协程处理请求，处理过程交给`ServeConn`函数；
- ServeConn：首先解析Option实例，再进行参数校验，然后得到协商的编解码类型，交给`ServeCodec`函数处理；
- ServeCodec：具体的请求处理流程，分成三个阶段，读取请求(readRequest)、处理请求(handleRequest)、回复请求(sendResponse)，由于同一个连接可能有多次请求，因此使用for循环无限等待请求的到来，直至产生错误；

`sendResponse`中使用互斥锁来控制并发，处理请求是并发的，但回复请求的报文必须逐个发送，防止多个报文交织在一起导致客户端无法处理，而golang里文件描述符(FD)的写入已经是**线程安全**的了，`GobCodec.Write`方法中为了提高效率使用了缓冲区发送报文，这里的锁是为了避免缓冲区`c.buf.Flush()`的时候，其他goroutine也在向同一个缓冲区写入数据。
```go
// Write implements io.Writer.
func (fd *FD) Write(p []byte) (int, error) {
	if err := fd.writeLock(); err != nil {
		return 0, err
	}
	defer fd.writeUnlock()
    // 详细代码在此查看 
    // https://github.com/golang/go/tree/master/src/internal/poll
} 
```

至此`server`的基本通信功能实现完毕，看下整体结构：
![GbankRPC_server](./fig-01.webp)

### 客户端
前面我们说过一个函数若可以被远程调用，需要满足五个条件，更直观一些如下：
```go
func (t *T) MethodName(argType T1, replyType *T2) error
```
将一次RPC调用需要的信息封装成结构体`Call`：
```go
type Call struct {
	Seq           uint64
	ServiceMethod string
	Args          interface{}
	Reply         interface{}
	Err           error
	// 实现异步调用，方法调用完成后存到管道内
	Done chan *Call
}
func (c *Call) done() {
	c.Done <- c
}
```
使用`Done`字段实现异步调用，方法调用成功后会调用`call.done()`通知调用方。

客户端`Client`封装如下：
```go
// Client 客户端
type Client struct {
	// 消息编解码器
	cc codec.Codec
	// 协议
	opt *Option
	// 每个请求的消息头
	h *codec.Header
	// 发送的请求编号
	seq uint64
	// 保证消息有序发送，控制 pending 的并发
	sending sync.Mutex
	// 控制 client 的并发
	mu sync.Mutex
	// 缓存未处理的请求
	pending map[uint64]*Call
	// 用户主动关闭
	closed bool
	// 有错误等其他原因导致关闭
	shutdown bool
}
```
其中：
- cc：消息编解码器，与server的类似，同时维护与服务端的连接；
- h：是每个请求的消息头，header 只有在请求发送时才需要，而请求发送是互斥的，因此每个客户端只需要一个，声明在 Client 结构体中可以复用；
- sending：互斥锁，保证消息的发送有序，防止报文混淆；
- mu：互斥锁，控制pending的并发访问；
- pending：存储未处理完成的请求，键是seq，值是call；
- seq：用于给下一个发送请求编号，每个请求拥有唯一编号；
- closed & shutdown：表示客户端关闭，closed时客户端主动关闭，shutdown是出现错误被动关闭；

`Client`对外暴露三个接口：
- Dial：传入network、address、option建立与服务端的连接；
- Go：异步调用远程方法；
- Call：同步调用远程方法；

整体流程图如下：
![GBankRPC_client](./fig-02.webp)

主要是通过Client中的`pending`和Call中的`Done`来实现异步调用：
1. 通过`send`发送请求到客户端，同时在`pending`通过`registerCall`方法注册call；
2. 新建客户端的时候已开启了协程`receive`，接收服务端的回复；
3. 接收到回复后，移除`pending`中的call，并根据call是否存在采取不同的策略，同时像管道`done`中发送call，通知client调用成功；

与`pending`相关的方法如下：
```go
// 注册call
func (c *Client) registerCall(call *Call) (uint64, error) {
	c.mu.Lock()
	defer c.mu.Unlock()

	if c.shutdown || c.closed {
		return 0, ErrShutdown
	}

	call.Seq = c.seq
	c.pending[c.seq] = call
	c.seq++
	return call.Seq, nil
}

// 移除pending中指定 seq 的call，并返回
func (c *Client) removeCall(seq uint64) *Call {
	c.mu.Lock()
	defer c.mu.Unlock()

	call := c.pending[seq]
	if call == nil {
		return nil
	}
	delete(c.pending, seq)
	return call
}

// 回调 pending 中全部call，并关闭客户端
func (c *Client) terminateCalls(err error) {
	c.sending.Lock()
	defer c.sending.Unlock()

	c.mu.Lock()
	defer c.mu.Unlock()

	c.shutdown = true
	for _, call := range c.pending {
		call.Err = err
		call.done()
	}
}
```
Dial，建立与服务端的连接，并初始化`client`：
```go
func Dial(network, address string, opt *Option) (*Client, error) {
	opt = parseOption(opt)
	conn, err := net.Dial(network, address)
	if err != nil {
		return nil, err
	}

	client, err := NewClient(conn, opt)
	if err != nil {
		conn.Close()
		return nil, err
	}
	return client, nil
}

func parseOption(opt *Option) *Option {
	if opt == nil {
		return DefaultOption
	}

	opt.MagicNumber = DefaultOption.MagicNumber
	if opt.CodecType == "" {
		opt.CodecType = DefaultOption.CodecType
	}
	return opt
}

func NewClient(conn net.Conn, opt *Option) (*Client, error) {
	f, ok := codec.NewCodecFuncTable[opt.CodecType]
	if !ok {
		return nil, fmt.Errorf("NewClient invalid codec type %s", opt.CodecType)
	}

	// 与服务端协商 option 信息
	if err := json.NewEncoder(conn).Encode(opt); err != nil {
		log.Println("NewClient error.err is ", err)
		conn.Close()
		return nil, err
	}

	client := &Client{
		cc:      f(conn),
		seq:     uint64(1),
		pending: make(map[uint64]*Call),
	}

	go client.receive()
	return client, nil
}
func (c *Client) receive() {
	var err error
	for err == nil {
		var h codec.Header
		if err = c.cc.ReadHeader(&h); err != nil {
			break
		}

		call := c.removeCall(h.Seq)
		switch {
		case call == nil:
			err = c.cc.ReadBody(nil)
		case h.Err != "":
			err = c.cc.ReadBody(nil)
			call.Err = fmt.Errorf(h.Err)
			call.done()
		default:
			if err = c.cc.ReadBody(call.Reply); err != nil {
				call.Err = err
			}
			call.done()
		}
	}
	// 出现错误，终止全部call
	c.terminateCalls(err)
}
```

Go，异步调用：
```go
// Go 异步调用 serviceMethod 方法
func (c *Client) Go(serviceMethod string, args, reply interface{}, done chan *Call) *Call {
	if done == nil || cap(done) == 0 {
		done = make(chan *Call, 1)
	}

	call := &Call{
		ServiceMethod: serviceMethod,
		Args:          args,
		Reply:         reply,
		Done:          done,
	}

	c.send(call)
	return call
}

// 发送方法调用请求
func (c *Client) send(call *Call) {
	c.sending.Lock()
	defer c.sending.Unlock()

	seq, err := c.registerCall(call)
	if err != nil {
		call.Err = err
		call.done()
		return
	}

	// option 信息在初始化 client 时已经交换过，这里只关注实际数据的传输
	c.h = &codec.Header{
		ServiceMethod: call.ServiceMethod,
		Seq:           seq,
		Err:           "",
	}

	if err := c.cc.Write(c.h, call.Args); err != nil {
		itemCall := c.removeCall(seq)
		if itemCall != nil {
			itemCall.Err = err
			itemCall.done()
		}
	}
}
```

Call，同步调用：
```go
// Call 同步调用 serviceMethod 方法
func (c *Client) Call(serviceMethod string, args, reply interface{}) error {
	call := <-c.Go(serviceMethod, args, reply, make(chan *Call, 1)).Done
	return call.Err
}
```
### 服务注册
上面实现的服务端只实现了通信相关的功能，并未实现远程方法调用的相关逻辑，本部分实现方法调用相关的逻辑。
一次远程调用如下：
```go
func (t *T) MethodName(argType T1, replyType *T2) error
```
首先对远程的方法进行封装：
```go
// MethodType 封装可调用的方法
type MethodType struct {
	method    reflect.Method
	argType   reflect.Type
	replyType reflect.Type
	callNums  uint64
}
// NewArg 根据 argType 类型创建arg
func (m *MethodType) NewArg() reflect.Value {
	var arg reflect.Value
	if m.argType.Kind() == reflect.Ptr {
		arg = reflect.New(m.argType.Elem())
	} else {
		arg = reflect.New(m.argType).Elem()
	}
	return arg
}

// NewReply 根据 replyType 类型创建reply
func (m *MethodType) NewReply() reflect.Value {
	// replyType 必须是指针类型
	reply := reflect.New(m.replyType.Elem())

	switch m.replyType.Elem().Kind() {
	case reflect.Map:
		reply.Set(reflect.MakeMap(m.replyType.Elem()))
	case reflect.Slice:
		reply.Set(reflect.MakeSlice(m.replyType.Elem(), 0, 0))
	}
	return reply
}
```
`MethodType`的字段定义如下：
- method：方法本身；
- argType：第一个参数类型，即远程方法的输入参数；
- replyType：第二个参数类型，即远程方法的输出参数；
- callNums：方法的调用次数；

同时实现第一个、第二个参数的实例化方法，用于创建对应类型的实例，对于`NewArg`方法，根据定义的`argType`类型不同（是否是指针类型）创建实例的方式有些许差异。

接下来定义`service`类型：
```go
// Service 服务实例
type Service struct {
	name    string
	typ     reflect.Type
	obj     reflect.Value
	methods map[string]*MethodType
}
```
字段定义如下：
- name：映射的结构体名称；
- typ：映射结构体类型；
- obj：结构体的实例本身，用于方法调用，需要作为第一个参数；
- methods：映射结构体的所有符合远程调用条件的方法；

根据传入的结构体实例初始化`service`：
```go
// NewService 通过传入的 struct 实例初始化service
func NewService(obj interface{}) *Service {
	res := &Service{
		// 无法确定传入的 obj 是值类型还是指针类型，这里调用 Indirect 提取实例对象再获取名称
		name:    reflect.Indirect(reflect.ValueOf(obj)).Type().Name(),
		typ:     reflect.TypeOf(obj),
		obj:     reflect.ValueOf(obj),
		methods: make(map[string]*MethodType),
	}

	if !ast.IsExported(res.name) {
		log.Printf("NewService %s is not a valid service name\n", res.name)
	}

	res.registerMethods()
	return res
}

// 注册 service 中的可导出、内置方法
func (s *Service) registerMethods() {
	for i := 0; i < s.typ.NumMethod(); i++ {
		method := s.typ.Method(i)

		// 校验方法签名
		if method.Type.NumIn() != 3 || method.Type.NumOut() != 1 {
			log.Printf("registerMethods %s method signature is not valid\n", method.Name)
			continue
		}
		if method.Type.In(2).Kind() != reflect.Ptr {
			log.Printf("registerMethods %s method signature is not valid,in 2th should ptr\n", method.Name)
			continue
		}

		if method.Type.Out(0) != reflect.TypeOf((*error)(nil)).Elem() {
			log.Printf("registerMethods %s method signature is not valid,out should error\n", method.Name)
			continue
		}

		// 判断两个入参是否是可导出方法或内置方法
		argType, replyType := method.Type.In(1), method.Type.In(2)
		if !isExportedOrBuiltinType(argType) || !isExportedOrBuiltinType(replyType) {
			log.Printf("registerMethods %s method signature is not valid,in should be exported or builtin\n",
				method.Name)
			continue
		}

		// 方法签名校验通过
		methodType := &MethodType{
			method:    method,
			argType:   argType,
			replyType: replyType,
			callNums:  uint64(0),
		}
		s.methods[method.Name] = methodType
	}
}

// 判断 t 是否是导出或内置类型
func isExportedOrBuiltinType(t reflect.Type) bool {
	return ast.IsExported(t.Name()) || t.PkgPath() == ""
}
```
其中只选取符合以下五个条件的方法进行注册：
- the method’s type is exported. – 方法所属类型是导出的。
- the method is exported. – 方式是导出的。
- the method has two arguments, both exported (or builtin) types. – 两个入参，均为导出或内置类型。
- the method’s second argument is a pointer. – 第二个入参必须是一个指针。
- the method has return type error. – 返回值为 error 类型。

这部分逻辑比较简单，只是简单的字段赋值和方法过滤。

最后实现`service`的`Call`方法，供`server`调用具体的方法：
```go
// Call 调用指定方法
func (s *Service) Call(m *MethodType, arg, reply reflect.Value) error {
	atomic.AddUint64(&m.callNums, 1)
	f := m.method.Func
	// 调用结构体的方法，Call的第一个参数需要是结构体实例，若是普通的方法则直接按序传入参数即可
	returnValues := f.Call([]reflect.Value{s.obj, arg, reply})
	if errInter := returnValues[0].Interface(); errInter != nil {
		return errInter.(error)
	}
	return nil
}
```

至此，`service`的相关接口实现完毕，下面集成到`server`中。

对于`server`，需要修改：
1. 对外暴露`RegisterService`方法，来通过传入结构体实例注册相关方法；
2. 请求处理逻辑，根据请求中的`serviceMethod`字段调用相关的方法，并将结果写回；
3. 新增`serviceTable sync.Map`字段，存储所有注册的`service`；

首先来看`RegisterService`方法的实现和新增`serviceTable sync.Map`字段：
```go
// server 服务实例
type server struct {
	serviceTable sync.Map
}
// RegisterService 通过传入的 obj 注册service
func (s *server) RegisterService(obj interface{}) error {
	service := NewService(obj)
	if _, ok := s.serviceTable.LoadOrStore(service.name, service); ok {
		return errors.New("RegisterService rpc: service already defined: " + service.name)
	}

	return nil
}
```
这样就把`server`和其中注册的`service`关联起来了，接下来实现方法调用的逻辑。

为了通过`serviceMethod`查找待执行的方法，实现`findMethod`方法：
```go
// 查找对应的service及method exp:service.method
func (s *server) findMethod(serviceMethod string) (*Service, *MethodType, error) {
	parts := strings.Split(serviceMethod, ".")
	if len(parts) != 2 {
		return nil, nil, errors.New("findMethod rpc server: service/method request ill-formed: " + serviceMethod)
	}

	serviceName := parts[0]
	methodName := parts[1]

	service, ok := s.serviceTable.Load(serviceName)
	if !ok {
		return nil, nil, errors.New("findMethod rpc server: can't find service " + serviceName)
	}

	svc := service.(*Service)
	method, ok := svc.methods[methodName]
	if !ok {
		return nil, nil, errors.New("findMethod rpc server: can't find method " + methodName)
	}

	return svc, method, nil
}
```

我们之前实现的请求处理方法如下：
```go
// ServeCodec 根据编解码类型的不同读取连接数据并进行逻辑处理
func (s *server) ServeCodec(cc codec.Codec) {
	sending := new(sync.Mutex)
	wg := new(sync.WaitGroup)

	for {
		// 读取 request
		req, err := s.readRequest(cc)
		if err != nil {
			// 读取 request 过程中出现错误，直接返回
			if req == nil {
				break
			}
			req.h.Err = err.Error()
			s.sendResponse(cc, &req.h, invalidResponseBody, sending)
		}
		wg.Add(1)
		go s.handleRequest(cc, sending, wg, req)
	}
}
```
需要修改：
- 读取 request 逻辑，即`readRequest`方法，来通过`serviceMethod`信息解析需要调用的service和method；
- 请求处理逻辑，即`handleRequest`方法，来执行具体的方法调用；

修改`Request`，存储需要调用的`service`和`method`：
```go
// Request 请求
type Request struct {
	h           codec.Header
	args, reply reflect.Value
	service     *Service
	method      *MethodType
}
```
修改`readRequest`方法，通过`NewArg()`和`NewReply()`两个方法创建出两个入参实例，然后通过`cc.ReadBody()`将请求报文反序列化为第一个入参 arg，在这里同样需要注意 arg 可能是值类型，也可能是指针类型，所以处理方式有点差异，实现如下：
```go
// 读取请求信息
func (s *server) readRequest(cc codec.Codec) (*Request, error) {
	// 读取header
	var h codec.Header
	if err := cc.ReadHeader(&h); err != nil {
		return nil, err
	}

	req := &Request{h: h}
	service, method, err := s.findMethod(req.h.ServiceMethod)
	if err != nil {
		return nil, err
	}
	req.service = service
	req.method = method

	// 读取body
	req.args = req.method.NewArg()
	req.reply = req.method.NewReply()

	// make sure req.args is pointer
	argsi := req.args.Interface()
	if req.args.Type().Kind() != reflect.Ptr {
		argsi = req.args.Addr().Interface()
	}
	if err := cc.ReadBody(argsi); err != nil {
		log.Println("readRequest read body error.err = ", err)
	}
	return req, nil
}
```
由于之前的流程中已经把方法调用的相关信息都处理好了，`handleRequest`只需要执行具体的方法调用即可，并把处理结果写回：
```go
// 处理请求
func (s *server) handleRequest(cc codec.Codec, sending *sync.Mutex, wg *sync.WaitGroup, req *Request) {
	defer wg.Done()

	if err := req.service.Call(req.method, req.args, req.reply); err != nil {
		log.Println("handleRequest service call err.err is", err)
		req.h.Err = err.Error()
		s.sendResponse(cc, &req.h, invalidResponseBody, sending)
		return
	}

	s.sendResponse(cc, &req.h, req.reply.Interface(), sending)
}
```

整体结构如下：
![GbankRPC_service](./fig-03.webp)

其server、service、method的关系如下：
![GbankRPC_server_service](./fig-04.webp)

实际测试程序如下：
```go
type Foo struct{}

type Arg struct {
	Num1 int
	Num2 int
}

func (f Foo) Sum(arg Arg, reply *int) error {
	*reply = arg.Num1 + arg.Num2
	return nil
}

func testService() {
	addr := make(chan string)
	// 服务端
	go func() {
		var foo Foo
		server := GbankRPC.NewServer()
		if err := server.RegisterService(foo); err != nil {
			return
		}
		ls, err := net.Listen("tcp", ":0")
		if err != nil {
			fmt.Println(err)
			return
		}
		log.Println("start rpc server on", ls.Addr())
		addr <- ls.Addr().String()
		server.Accept(ls)
	}()

	time.Sleep(time.Second)
	// 客户端
	client, err := GbankRPC.Dial("tcp", <-addr, nil)
	if err != nil {
		fmt.Println("GbankRPC Dial", err)
		return
	}
	defer client.Close()

	wg := sync.WaitGroup{}
	for i := 0; i < 5; i++ {
		wg.Add(1)
		go func(index int) {
			defer wg.Done()
			var reply int
			args := &Arg{Num1: 1, Num2: index}
			if err := client.Call("Foo.Sum", args, &reply); err != nil {
				fmt.Println("client call error", err)
				return
			}
			log.Printf("%d + %d = %d", args.Num1, args.Num2, reply)
		}(i)
	}
	wg.Wait()
}
```
调试时发现，Sum的方法定义需要是如下形式：
```go
type Foo struct{}

func (f Foo) Sum(arg Arg, reply *int) error {
	*reply = arg.Num1 + arg.Num2
	return nil
}

...
var foo Foo
...
server.RegisterService(foo)
...
```
即，
- 若是`(f Foo)`则`RegisterService`需要传入值类型的`Foo`；
- 若是`(f *Foo)`则`RegisterService`需要传入指针类型的`Foo`；

否则会导致`service`的`registerMethods`方法中的`service.typ.NumMethod()`读取不到方法。

## 扩展功能
### 超时处理
本文实现了三种超时机制：
- 客户端连接超时；
- 客户端调用超时；
- 服务端处理超时；

统一将超时相关配置配置到`Option`中：
```go
// Option 配置信息
type Option struct {
	// 标记是一个GbankRPC请求
	MagicNumber int
	// 选取的编解码类型
	CodecType codec.Type
	// 连接超时
	ConnectTimeout time.Duration
	// 处理超时
	HandleTimeout time.Duration
}
```
#### 客户端连接超时
这里实现了一个超时处理的外壳 dialTimeout，这个壳将 NewClient 作为入参，在 2 个地方添加了超时处理的机制:
1. 将`net.Dial`替换为`net.DialTimeout`，如果连接创建超时，将返回错误。
2. 使用子协程执行`NewClient`，执行完成后则通过信道`ch`发送结果，如果`time.After()`信道先接收到消息，则说明`NewClient`执行超时，返回错误。
```go
// Dial 根据 network address 连接服务端，返回 client
func Dial(network, address string, opt *Option) (*Client, error) {
	return dialTimeout(NewClient, network, address, opt)
}

// 设置连接超时时间连接服务端
func dialTimeout(f newClientFunc, network, address string, opt *Option) (*Client, error) {
	var err error
	opt = parseOption(opt)
	conn, err := net.DialTimeout(network, address, opt.ConnectTimeout)
	if err != nil {
		return nil, err
	}
	defer func() {
		if err != nil {
			conn.Close()
		}
	}()

	// 防止 time.After 先到达，子协程向无缓冲的 clientRes 赋值，产生 goroutine 泄漏
	finish := make(chan struct{})
	defer close(finish)

	clientRes := make(chan *ClientResult)
	go func() {
		client, err := f(conn, opt)
		select {
		case <-finish:
			close(clientRes)
			return
		case clientRes <- &ClientResult{client: client, err: err}:
			return
		}
	}()

	if opt.ConnectTimeout == 0 {
		res := <-clientRes
		return res.client, res.err
	}

	select {
	case <-time.After(opt.ConnectTimeout):
		return nil, fmt.Errorf("dialTimeout rpc client: connect timeout: expect within %s", opt.ConnectTimeout)
	case res := <-clientRes:
		return res.client, res.err
	}
}
```
流程如下：
![Gbank_client_timeout](./fig-05.webp)

#### 客户端调用超时
```go
// Call 同步调用 serviceMethod 方法
func (c *Client) Call(ctx context.Context, serviceMethod string, args, reply interface{}) error {
	call := c.Go(serviceMethod, args, reply, make(chan *Call, 1))

	select {
	case <-ctx.Done():
		c.removeCall(call.Seq)
		return errors.New("rpc client:call failed: " + ctx.Err().Error())
	case callRes := <-call.Done:
		return callRes.Err
	}
}
```
客户端调用超时使用`context`包实现，控制权交给用户，控制更为灵活，使用方式如下：
```go
ctx, _ := context.WithTimeout(context.Background(), time.Second)
var reply int
err := client.Call(ctx, "Foo.Sum", &Args{1, 2}, &reply)
```
#### 服务端处理超时
原文中的逻辑：
```go
// 处理请求
func (s *server) handleRequest(cc codec.Codec, sending *sync.Mutex, wg *sync.WaitGroup, req *Request,timeout time.Duration) {
	defer wg.Done()

	called := make(chan struct{})
	sent := make(chan struct{})

	go func() {
		err := req.service.Call(req.method, req.args, req.reply)
		called <- struct{}{}
		if err != nil {
			log.Println("handleRequest service call err.err is", err)
			req.h.Err = err.Error()
			s.sendResponse(cc, &req.h, invalidResponseBody, sending)
			sent <- struct{}{}
			return
		}
		s.sendResponse(cc, &req.h, req.reply.Interface(), sending)
		sent <- struct{}{}
	}()

	if timeout == 0 {
<-called
<-sent
		return
	}

	select {
	case <-time.After(timeout):
		req.h.Err = fmt.Sprintf("rpc server: request handle timeout:except %d", timeout)
		s.sendResponse(cc, &req.h, invalidResponseBody, sending)
	case <-called:
<-sent
	}
}
```
流程如下：
![GbankRPC_server_call](./fig-06.webp)

修改后逻辑：
```go
func (s *server) handleRequest(cc codec.Codec, sending *sync.Mutex, wg *sync.WaitGroup, req *Request,
	timeout time.Duration) {
	defer wg.Done()

	called := make(chan struct{})
	sent := make(chan struct{})

	// 防止超时后goroutine泄漏
	finish := make(chan struct{})
	defer close(finish)

	go func() {
		err := req.service.Call(req.method, req.args, req.reply)
		select {
		case <-finish:
			close(called)
			close(sent)
			return
		case called <- struct{}{}:
			if err != nil {
				req.h.Err = err.Error()
				s.sendResponse(cc, &req.h, invalidResponseBody, sending)
				sent <- struct{}{}
				return
			}
			s.sendResponse(cc, &req.h, req.reply.Interface(), sending)
			sent <- struct{}{}
		}
	}()

	if timeout == 0 {
<-called
<-sent
		return
	}

	select {
	case <-time.After(timeout):
		req.h.Err = fmt.Sprintf("rpc server: request handle timeout:except %d", timeout)
		s.sendResponse(cc, &req.h, invalidResponseBody, sending)
	case <-called:
<-sent
	}
}
```

实验如下：
```go
func main() {
	//badCase()
	godCase()
	
	// 阻塞main方法不结束
	for {

	}
}

func badCase() {
	ch := make(chan int)
	// 开启协程
	go func() {
		// 注释掉这行就不会超时，协程就可以正常关闭
		time.Sleep(2 * time.Second)
		println("end to sleep")
		ch <- 1
		println("通道赋值成功")
	}()

	select {
	case <-time.After(1 * time.Second):
		println("连接超时")
	case <-ch:
		println("正常完成")
	}
}

func godCase() {
	ch := make(chan int)
	finish := make(chan int)
	defer close(finish)
	go func() {
		time.Sleep(2 * time.Second)
		select {
		case <-finish:
			close(ch)
			fmt.Println("come in close chan")
			return
		case ch <- 1:
			println("通道赋值成功")
		}
	}()
	select {
	case <-time.After(1 * time.Second):
		println("连接超时")
	case <-ch:
		println("正常完成")
	}
}
```
调用`test`时，输出如下：
```
连接超时
end to sleep
```
可以看到子协程阻塞到`ch <- `，从而产生了协程泄漏；
调用`testChanClose`时，输出如下：
```
连接超时
come in close chan
```
可以看到正常关闭了chan，不会产生协程泄漏。

### 支持HTTP
通过HTTP客户端与服务器间建立连接，后续客户端和服务器间通过RPC进行交互，其过程如下：

1. 客户端向 RPC 服务器发送 CONNECT 请求
```
CONNECT 10.0.0.1:9999/gbankrpc HTTP/1.0
```
2. RPC 服务器返回 HTTP 200 状态码表示连接建立。
```
HTTP/1.0 200 Connected to Gbank RPC
```
3. 客户端使用创建好的连接发送 RPC 报文，先发送 Option，再发送 N 个请求报文，服务端处理 RPC 请求并响应。

可以理解成使用HTTP完成一次握手，后续的交互使用本文的RPC协议。
整体结构如下：
![GbankRPC_http](./fig-07.webp)
其中<strong>红色</strong>模块是新增模块

`server`改动：
```go
const (
	defaultRPCPath      = "/gbankrpc/"
	defaultDebugRPCPath = "/gbankrpc/debug"
	connected           = "200 Connected to Gbank RPC"
)

func (s *server) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	if req.Method != "CONNECT" {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.WriteHeader(http.StatusMethodNotAllowed)
		io.WriteString(w, fmt.Sprintf("405 Method not allowed"))
		return
	}

	conn, _, err := w.(http.Hijacker).Hijack()
	if err != nil {
		return
	}

	io.WriteString(conn, "HTTP/1.0 "+connected+"\n\n")
	s.ServeConn(conn)
}

// HandleHTTP 注册支持的 http url
func (s *server) HandleHTTP() {
	http.Handle(defaultRPCPath, s)
	http.Handle(defaultDebugRPCPath, &debugServer{s})
}
```

`client`改动：
```go
// XDial 根据协议的不同调用不同的方法连接服务端，并返回客户端实例
// eg.http@10.0.0.1:8888  tcp@10.0.0.1:9999  unix@10.0.0.1:7777
func XDial(rpcAddr string, opt *Option) (*Client, error) {
	parts := strings.Split(rpcAddr, "@")
	protocol, addr := parts[0], parts[1]

	switch protocol {
	case "http":
		return DialHTTP("tcp", addr, opt)
	default:
		return Dial(protocol, addr, opt)
	}
}
// DialHTTP 使用 http 协议连接服务端，返回客户端实例
func DialHTTP(network, address string, opt *Option) (*Client, error) {
	return dialTimeout(NewHTTPClient, network, address, opt)
}
// NewHTTPClient 新建 http 客户端
func NewHTTPClient(conn net.Conn, opt *Option) (*Client, error) {
	// 发送 CONNECT 请求
	io.WriteString(conn, fmt.Sprintf("CONNECT %s HTTP/1.0\n\n", defaultRPCPath))

	// 接收服务端回复，并进行校验
	rsp, err := http.ReadResponse(bufio.NewReader(conn), &http.Request{Method: "CONNECT"})
	if err == nil && rsp.Status == connected {
		return NewClient(conn, opt)
	}
	if err == nil {
		err = errors.New("unexpected HTTP response: " + rsp.Status)
	}
	return nil, err
}
```

此外，新增`debug`页面：
```go
const debugText = `<html>
<body>
<title>GBankRPC Services</title>
	{{range .}}
<hr>
	Service {{.Name}}
<hr>
<table>
<th align=center>Method</th><th align=center>Calls</th>
		{{range $Name, $mtype := .Method}}
<tr>
<td align=left font=fixed>{{$Name}}({{$mtype.ArgType}}, {{$mtype.ReplyType}}) error</td>
<td align=center>{{$mtype.CallNums}}</td>
</tr>
		{{end}}
</table>
	{{end}}
</body>
</html>`

var debug = template.Must(template.New("RPC debug").Parse(debugText))

type debugServer struct {
	*server
}
type debugService struct {
	Name   string
	Method map[string]*MethodType
}

func (d *debugServer) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	var services []debugService
	d.serviceTable.Range(func(key, val interface{}) bool {
		service := val.(*Service)
		services = append(services, debugService{
			Name:   key.(string),
			Method: service.methods,
		})
		return true
	})

	if err := debug.Execute(w, services); err != nil {
		fmt.Fprintln(w, "rpc: error executing template:", err.Error())
	}
}
```
这里的实现也比较简单，`debugServer`继承自`server`，方便统计`server`中各个方法的调用情况。

简单讨论一下`client`与`server`的http握手过程，首先客户端发送：
```go
// 发送 CONNECT 请求
io.WriteString(conn, fmt.Sprintf("CONNECT %s HTTP/1.0\n\n", defaultRPCPath))
```
请求头如下：（并未传输请求体）
```go
// 方法 url http版本
CONNECT /gbankrpc HTTP/1.0


```

服务端接收到请求后，先校验是否是`CONNECT`方法，然后回复：
```go
io.WriteString(conn, "HTTP/1.0 "+connected+"\n\n")
```
请求头如下：（并未传输请求体）
```go
// http版本 状态码 状态
HTTP/1.0 200 Connected to Gbank RPC 


```
这里直接向连接中写入符合`http 1.0`格式的数据，HTTP响应头和响应体之间通常由一个空行（即，\n\n或\r\n\r\n）分隔，使用`http 1.0`只写入了请求头，由于这里需要交互的信息比较简单，就只使用了`http 1.0`，并未使用灵活度更高的后续版本。

### 负载均衡
负载均衡可以想到以下几种方法：
- 随机选择策略 - 从服务列表中随机选择一个。
- 轮询策略(Round Robin) - 依次调度不同的服务器，每次调度执行 i = (i + 1) mode n。
- 加权轮询(Weight Round Robin) - 在轮询算法的基础上，为每个服务实例设置一个权重，高性能的机器赋予更高的权重，也可以根据服务实例的当前的负载情况做动态的调整，例如考虑最近5分钟部署服务器的 CPU、内存消耗情况。
- 哈希/一致性哈希策略 - 依据请求的某些特征，计算一个 hash 值，根据 hash 值将请求发送到对应的机器。一致性 hash 还可以解决服务实例动态添加情况下，调度抖动的问题。一致性哈希的一个典型应用场景是分布式缓存服务。

另外复杂均衡可以在服务端、客户端、代理服务器层实现，为实现简单，本文在客户端进行实现。

定义负载均衡策略，本文实现了随机选择策略、轮询策略。
```go
// SelectMode 负载均衡策略
type SelectMode int

const (
	RandomSelect SelectMode = iota
	RoundRobinSelect
)
```
服务发现模块 Discovery：
```go
type Discovery interface {
	// Refresh 从注册中心更新服务列表
	Refresh()
	// Update 手动更新服务列表
	Update([]string)
	// Get 根据负载均衡策略，选择一个服务实例
	Get(SelectMode) (string, error)
	// GetAll 返回全部的服务实例
	GetAll() []string
}
```
不需要注册中心，服务列表由手工维护的服务发现的结构体：
```go
type MultiServerDiscovery struct {
	// 记录轮询算法轮询到的位置
	index   int
	mu      sync.RWMutex
	// 全部服务实例
	servers []string
	// 随机数种子
	r       *rand.Rand
}

func NewMultiServerDiscovery(servers []string) *MultiServerDiscovery {
	res := &MultiServerDiscovery{
		servers: servers,
		r:       rand.New(rand.NewSource(time.Now().UnixNano())),
	}

	res.index = res.r.Intn(len(servers))
	return res
}

func (m *MultiServerDiscovery) Refresh() {
	return
}

func (m *MultiServerDiscovery) Update(servers []string) {
	m.mu.Lock()
	defer m.mu.Unlock()

	m.servers = servers
}

func (m *MultiServerDiscovery) Get(model SelectMode) (string, error) {
	m.mu.Lock()
	defer m.mu.Unlock()

	n := len(m.servers)
	if n == 0 {
		return "", errors.New("servers is empty")
	}

	switch model {
	case RandomSelect:
		return m.servers[m.r.Intn(n)], nil
	case RoundRobinSelect:
		index := m.index
		m.index = (index + 1) % n
		return m.servers[index], nil
	default:
		return "", errors.New("undefined model")
	}
}

func (m *MultiServerDiscovery) GetAll() []string {
	m.mu.RLock()
	defer m.mu.RUnlock()

	res := make([]string, len(m.servers), len(m.servers))
	copy(res, m.servers)
	return res
}
```
接着向用户暴露一个支持负载均衡的客户端`XClient`：

```go
type XClient struct {
	discovery Discovery
	mu        sync.Mutex
	mode      SelectMode
	opt       *GbankRPC.Option
	clients   map[string]*GbankRPC.Client
}
```
为了尽量地复用已经创建好的`Socket`连接，使用`clients`保存创建成功的`Client`实例，并提供`Close`方法在结束后，关闭已经建立的连接。

首先来看下核心功能`Call`的实现：
```go
func (x *XClient) Call(ctx context.Context, serviceMethod string, args, reply interface{}) error {
	// 负载均衡，查找待请求的节点
	addr, err := x.discovery.Get(x.mode)
	if err != nil {
		return err
	}

	return x.call(ctx, addr, serviceMethod, args, reply)
}

func (x *XClient) call(ctx context.Context, addr, serviceMethod string, args, reply interface{}) error {
	client, err := x.dial(addr)
	if err != nil {
		return err
	}

	return client.Call(ctx, serviceMethod, args, reply)
}

// 根据地址匹配可达的客户端
func (x *XClient) dial(addr string) (*GbankRPC.Client, error) {
	x.mu.Lock()
	defer x.mu.Unlock()

	client, ok := x.clients[addr]
	if ok && !client.IsAvailable() {
		client.Close()
		client = nil
		delete(x.clients, addr)
	}

	if client == nil {
		newClient, err := GbankRPC.XDial(addr, x.opt)
		if err != nil {
			return nil, err
		}
		client = newClient
		x.clients[addr] = newClient
	}
	return client, nil
}
```
复用`Client`的能力封装在方法`dial`中，逻辑如下：
1. 检查 xc.clients 是否有缓存的 Client，如果有，检查是否是可用状态，如果是则返回缓存的 Client，如果不可用，则从缓存中删除；
2. 如果步骤 1 没有返回缓存的 Client，则说明需要创建新的 Client，缓存并返回；

接着实现广播功能`Broadcast`，将请求广播到全部服务实例：
```go
// Broadcast 将请求广播到全部实例
func (x *XClient) Broadcast(ctx context.Context, serviceMethod string, arg, reply interface{}) error {
	servers := x.discovery.GetAll()

	wg := sync.WaitGroup{}
	mu := sync.Mutex{}
	var e error
	replyDone := reply == nil

	// 调用时产生错误，终止全部调用
	ctx, cancel := context.WithCancel(ctx)
	for _, serverAddr := range servers {
		wg.Add(1)
		go func(addr string) {
			defer wg.Done()

			var cloneReply interface{}
			if reply != nil {
				cloneReply = reflect.New(reflect.ValueOf(reply).Elem().Type()).Interface()
			}

			err := x.call(ctx, addr, serviceMethod, arg, cloneReply)
			mu.Lock()
			defer mu.Unlock()
			if err != nil && e == nil {
				e = err
				cancel()
			}

			if e == nil && !replyDone {
				reflect.ValueOf(reply).Elem().Set(reflect.ValueOf(cloneReply).Elem())
				replyDone = true
			}

		}(serverAddr)
	}

	wg.Wait()
	return e
}
```
`Broadcast`将请求广播到所有的服务实例，如果任意一个实例发生错误，则返回其中一个错误；如果调用成功，则返回其中一个的结果，注意：
1. 为了提升性能，请求是并发的；
2. 并发情况下需要使用互斥锁保证 error 和 reply 能被正确赋值；
3. 借助 context.WithCancel 确保有错误发生时，快速失败；

### 服务发现与注册中心
#### 注册中心
![GBankRPC_registry](./fig-08.webp)
注册中心的位置如上图所示。注册中心的好处在于，客户端和服务端都只需要感知注册中心的存在，而无需感知对方的存在：
1. 服务端启动后，向注册中心发送注册消息，注册中心得知该服务已经启动，处于可用状态。服务端还需要定期向注册中心发送心跳，证明自己还活着；
2. 客户端向注册中心询问，当前哪些服务是可用的，注册中心将可用的服务列表返回客户端；
3. 客户端根据注册中心得到的服务列表，选择其中一个发起调用；

注册中心的结构定义如下：
```go
// GBankRegistry 注册中心
type GBankRegistry struct {
	timeout time.Duration
	mu      sync.Mutex
	servers map[string]*ServerItem
}

// ServerItem 服务实例
type ServerItem struct {
	Addr  string
	start time.Time
}
```
其中，`GBankRegistry`字段定义：
- timeout：服务节点超时时间；
- mu：控制服务列表的并发访问；
- servers：全部服务，key是地址，value是服务实例；

服务实例`ServerItem`字段定义：
- Addr：服务地址；
- start：注册时间；

新建注册中心需要传入设定好的超时时间：
```go
// NewGBankRegistry 新建注册中心，传入设定的超时时间
func NewGBankRegistry(timeout time.Duration) *GBankRegistry {
	if timeout == 0 {
		timeout = DefaultTimeOut
	}

	return &GBankRegistry{
		timeout: timeout,
		servers: make(map[string]*ServerItem),
	}
}
```

注册中心对外提供HTTP接口：
```go
// HandleHTTP 注册http路径
func (g *GBankRegistry) HandleHTTP(registryPath string) {
	http.Handle(registryPath, g)
	log.Println("GBankRegistry registry url :", registryPath)
}

func (g *GBankRegistry) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	switch req.Method {
	case "GET":
		w.Header().Set("X-GBankRPC-servers", strings.Join(g.getAliveServers(), ","))
	case "POST":
		serverAddr := req.Header.Get("X-GBankRPC-server")
		if serverAddr == "" {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		g.putServer(serverAddr)
	default:
		w.WriteHeader(http.StatusMethodNotAllowed)
	}
}
```
使用HTTP的Header承载信息：
- Get：返回所有可用的服务列表，通过自定义字段`X-GBankRPC-servers`承载。
- Post：添加服务实例或发送心跳，通过自定义字段`X-GBankRPC-server`承载。

为`GBankRegistry`实现添加服务实例和返回服务列表的方法：
- putServer：添加服务实例，如果服务已经存在，则更新`start`字段；
- getAliveServers：返回可用的服务列表，如果存在超时的服务，则删除；

```go
// 注册服务实例
func (g *GBankRegistry) putServer(addr string) {
	g.mu.Lock()
	defer g.mu.Unlock()

	s := g.servers[addr]
	if s == nil {
		g.servers[addr] = &ServerItem{Addr: addr, start: time.Now()}
	} else {
		s.start = time.Now()
	}
}

// 获取全部活跃的服务实例
func (g *GBankRegistry) getAliveServers() []string {
	g.mu.Lock()
	defer g.mu.Unlock()

	var res []string
	for addr, s := range g.servers {
		if g.timeout == 0 || s.start.Add(g.timeout).After(time.Now()) {
			res = append(res, addr)
		} else {
			delete(g.servers, addr)
		}
	}
	sort.Strings(res)
	return res
}
```

最后实现心跳注册方法：
```go
// HeartBeat 定时心跳注册
func HeartBeat(registry, serverAddr string, duration time.Duration) {
	if duration == 0 {
		duration = DefaultTimeOut - time.Duration(1)*time.Minute
	}
	err := sendHeartBeat(registry, serverAddr)

	go func() {
		t := time.NewTicker(duration)
		for err == nil {
<-t.C
			err = sendHeartBeat(registry, serverAddr)
		}
		log.Println("HeartBeat error: ", err)
	}()
}

// 发送心跳请求
func sendHeartBeat(registry, serverAddr string) error {
	log.Println(serverAddr, "send heart beat to registry", registry)
	client := &http.Client{}
	req, err := http.NewRequest("POST", registry, nil)
	if err != nil {
		log.Println("rpc server: POST heart beat err:", err)
	}
	req.Header.Set("X-GBankRPC-server", serverAddr)
	if _, err := client.Do(req); err != nil {
		log.Println("rpc server: heart beat err:", err)
		return err
	}
	return nil
}
```
默认周期比注册中心设置的过期时间少1min。

#### 服务发现
实现支持自动发现服务的`Discovery`，`GBankRPCDiscovery`结构体定义如下：
```go
type GBankRPCDiscovery struct {
	*MultiServerDiscovery
	// 注册中心地址
	registryAddr string
	// 服务列表上次更新时间
	lastUpdateTime time.Time
	// 服务列表超时时间
	timeout time.Duration
}
```
其中，
- registry：注册中心的地址
- timeout：服务列表的过期时间
- lastUpdate：代表最后从注册中心更新服务列表的时间，默认 10s 过期，即 10s 之后，需要从注册中心更新新的列表。

新建`GBankRPCDiscovery`需要传入注册中心的地址和超时时间：
```go
func NewGBankRPCDiscovery(registryAddr string, timeout time.Duration) *GBankRPCDiscovery {
	if timeout == 0 {
		timeout = defaultTimeout
	}

	return &GBankRPCDiscovery{
		MultiServerDiscovery: NewMultiServerDiscovery(make([]string, 0)),
		registryAddr:         registryAddr,
		timeout:              timeout,
	}
}
```

最后实现`Discovery`必须的四个方法：
```go
// Refresh 从注册中心更新服务列表
func (g *GBankRPCDiscovery) Refresh() error {
	g.mu.Lock()
	defer g.mu.Unlock()

	if g.lastUpdateTime.Add(g.timeout).After(time.Now()) {
		// 无需更新
		return nil
	}

	log.Println("rpc registry: refresh servers from registry", g.registryAddr)

	rsp, err := http.Get(g.registryAddr)
	if err != nil {
		log.Println("rpc registry refresh err:", err)
		return err
	}

	servers := strings.Split(rsp.Header.Get("X-GBankRPC-servers"), ",")
	g.servers = make([]string, 0, len(servers))
	for _, server := range servers {
		if strings.TrimSpace(server) != "" {
			g.servers = append(g.servers, server)
		}
	}

	g.lastUpdateTime = time.Now()
	return nil
}

// Update 手动更新服务列表
func (g *GBankRPCDiscovery) Update(servers []string) {
	g.mu.Lock()
	defer g.mu.Unlock()

	g.servers = servers
	g.lastUpdateTime = time.Now()
}
```
超时更新服务列表的逻辑在`Refresh`中实现。

对于`Get`和`GetAll`方法，使用懒加载模式，获取服务节点时判断是否超时，若超时则重新拉取。
```go
// Get 根据负载均衡策略，选择一个服务实例
func (g *GBankRPCDiscovery) Get(mode SelectMode) (string, error) {
	if err := g.Refresh(); err != nil {
		return "", err
	}
	return g.MultiServerDiscovery.Get(mode)
}

// GetAll 返回全部的服务实例
func (g *GBankRPCDiscovery) GetAll() []string {
	if err := g.Refresh(); err != nil {
		return nil
	}
	return g.MultiServerDiscovery.GetAll()
}
```
至此一个简单的`RPC`实现完毕。

## 总结
通过这个小型项目的学习总结，学习到了一个`rpc`的构建流程。
对于注册中心的实现下面这几个开源项目可以进一步进行学习：
1. [etcd](https://github.com/etcd-io/etcd)
2. [zookeeper](https://github.com/apache/zookeeper)
3. [consul](https://github.com/hashicorp/consul)

实现一个简单的rpc框架后，对司内司外相关框架的使用和学习有了基础，可以进行进一步学习下列项目：
1. 司外：[grpc-go](https://github.com/grpc/grpc-go)
2. 司内：[trpc-go](https://github.com/trpc-group/trpc-go)

最后来看下项目的整体结构。
![GbankRPC_overview](./fig-09.webp)
