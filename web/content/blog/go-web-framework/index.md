---
title: "使用golang实现简单的web框架"
date: 2023-09-07
summary: "用 Go 从零实现 Web 框架 Gbank：路由组、动态路由、中间件与模板渲染。"
tags: ["Go", "从零实现"]
draft: false
---

## 序言
在学习了[geektutu](https://geektutu.com/post/gee.html)的博客后，为了加深理解，这里进行总结，复现，实现一个简单的web框架，其核心思想来自上面的博客，本文只是根据自己的理解进行复现，本文的框架取名`Gbank`。
框架在基础的路由功能上实现了：
1. 路由组；
2. 动态路由；
3. 中间件；
4. 模板渲染；

## 模块介绍
### 基础功能
首先来实现一个web框架的基本功能。
实现了`ServeHTTP(w http.ResponseWriter, req *http.Request)`方法的类都可以传入`http.ListenAndServe(addr, e)`中来注册服务http的请求。
这里我们先来实现一个基本的web框架，结构如下：
![Gbank_base](./fig-01.webp)
可以看到engine中对外暴露四个接口：
1. GET：注册get方法路径及处理方法；
2. POST：注册post方法路径及处理方法；
3. RUN：阻塞监听端口；
4. ServeHTTP：提供http服务；

`GET`、`POST`方法将`method`和`path`组合成`key`，`handle`方法作为`value`统一存入到内存表，完成路径和处理方法映射关系的存储，实现路由功能；

对于`http`请求的`http.ResponseWriter`和`http.Request`使用`Context`进行封装，`Context`对外提供三种请求处理方法：
1. String：返回string类型数据；
2. HTML：返回html类型数据；
3. JSON：返回json类型数据；

这里请求的处理通过`ServeHTTP`入口进入，将http的`ResponseWriter`和`Request`封装成`Context`，接着去查找路由表找到对应的处理方法进行响应。

这部分的实现比较简单，只做简单介绍，完整程序见：[base](https://github.com/rh670892215/Gbank/tree/main/base/gbank)。
### 动态路由
这一部分我们来实现动态路由功能；
注册`/hello/:name`，实现监听`hello/bank`，并解析`name = bank`
注册`/assets/*filepath`，实现监听`/assets/css/file.css`，并解析`filepath = css/file.css`
这里需要使用到前缀树，注册`/hello/:name`、`/assets/*filepath`、`/hello/b/c`后的前缀树如下：
![Gbank_route_tire](./fig-02.webp)
实现代码如下：
```go
type Node struct {
	part     string
	pattern  string
	isWild   bool
	children []*Node
}

func (n *Node) Insert(parts []string, pattern string, height int) {
	if len(parts) == height {
		// 若所有的part都成功插入，设置当前节点的pattern，设置可以匹配到完整路径
		n.pattern = pattern
		return
	}

	// 查找匹配的子节点，若存在则递归向下继续查找，若没有则新建节点
	part := parts[height]
	child := n.matchChild(part)
	if child == nil {
		// 新建节点，若part以 : 或 * 开头，则是通配节点
		child = &Node{part: part, isWild: part[0] == ':' || part[0] == '*'}
		n.children = append(n.children, child)
	}
	child.Insert(parts, pattern, height+1)
}

func (n *Node) Search(parts []string, height int) *Node {
	if len(parts) == height || strings.HasPrefix(n.part, "*") {
		// 若所有的part都匹配到了对应的节点 或 当前节点的part是 * 说明通配part后面全部的字段
		if n.pattern == "" {
			// 这里再做一次校验，若当前节点的pattern不是空，说明匹配到了完整路径，则匹配成功
			return nil
		}
		return n
	}

	part := parts[height]
	children := n.matchChildren(part)
	for _, child := range children {
		// 递归查询子节点
		res := child.Search(parts, height+1)
		if res != nil {
			return res
		}
	}
	return nil
}

// 匹配当前节点的子节点中是否有指定part的节点
func (n *Node) matchChild(part string) *Node {
	for _, child := range n.children {
		if child.part == part || child.isWild {
			return child
		}
	}
	return nil
}

// 匹配所有part等于传入参数相等的子节点
func (n *Node) matchChildren(part string) []*Node {
	var res []*Node
	for _, child := range n.children {
		if child.part == part || child.isWild {
			res = append(res, child)
		}
	}
	return res
}
```
同时，需要对`router`和`context`进行改造，其核心思想是通过所有注册的`path`来创建前缀树，接下来根据请求的路径去前缀树中查询是否有匹配的路径，并对路径中的动态参数进行解析，如注册了`/assets/*filepath`，请求`/assets/css/file.css`，
这时需要去注册时构建好的前缀树中查询路径，对于这个例子查询到的节点结构如下：
```
part = *filepath
pattern = /asset/*filepath
```
因此`filepath = css/file.css`；
再根据`method + "_" + pattern`去构建key，在`router`中的`funcMap`中查询具体的方法处理请求。
上面简述了整个请求的流程，下面来看下`router`和`Context`的改造：
```go
type Router struct {
	// 前缀树根节点
	root           map[string]*Node
	// method + path 与 HandlerFunc 的映射关系 
	handlerFuncMap map[string]HandlerFunc
}

// AddRoute 添加路由规则
func (r *Router) AddRoute(method, path string, handlerFunc HandlerFunc) {
	key := method + "_" + path
	r.handlerFuncMap[key] = handlerFunc

	parts := r.parsePath(path)
	_, ok := r.root[method]
	if !ok {
		// 若没有对应method的根节点，则先创建根节点
		r.root[method] = &Node{}
	}
	// 插入新节点
	r.root[method].Insert(parts, path, 0)
}
// 解析path，只允许一个*
func (r *Router) parsePath(path string) []string {
	parts := strings.Split(path, "/")
	var res []string
	for _, part := range parts {
		if part == "" {
			continue
		}
		res = append(res, part)

		if strings.HasPrefix(part, "*") {
			break
		}
	}
	return res
}

// Handle 处理请求
func (r *Router) Handle(c *Context) {
	n, params := r.getRoute(c.method, c.path)
	if n == nil {
		c.String(404, "not found path %s", c.path)
		return
	}
	c.params = params
	key := c.method + "_" + n.pattern
	handle, ok := r.handlerFuncMap[key]
	if !ok {
		c.String(404, "not found path %s", c.path)
		return
	}

	handle(c)
}

// 根据method、path查找对应的节点，返回查找的节点和映射关系
// 如 /hello/bank - /hello/:name 		=> name - bank
// 如 /get/css/log.txt - /get/*filepath => filepath - css/log.txt
func (r *Router) getRoute(method, path string) (*Node, map[string]string) {
	rootNode, ok := r.root[method]
	if !ok {
		return nil, nil
	}

	parts := r.parsePath(path)
	n := rootNode.Search(parts, 0)
	if n == nil {
		return nil, nil
	}
	searchRes := r.parsePath(n.pattern)
	res := make(map[string]string, 0)
	for index, part := range searchRes {
		if part[0] == ':' {
			res[part[1:]] = parts[index]
		}
		// 若匹配到 * ，则取后面所有的parts
		if part[0] == '*' && len(part) > 1 {
			res[part[1:]] = strings.Join(parts[index:], "/")
			break
		}
	}
	return n, res
}
```
`route`要改造添加路由和查找路由的方法，添加路由需要增加插入前缀树节点的逻辑，查找路由不再是直接在路由表中查找，而是先查找前缀树，查到其对应的动态路由地址，接着再去路由表中查询需要执行的handle。
```go
type Context struct {
	writer     http.ResponseWriter
	Req        *http.Request
	StatusCode int
	method     string
	path       string

	params map[string]string
}
```
详细代码实现见[route_tire](https://github.com/rh670892215/Gbank/tree/main/route_tire/gbank)
### 路由组
有些业务场景需要对路由规则进行分组控制，接下来我们来实现路由组的功能。
```go
type RouteGroup struct {
	prefix string
	parent *RouteGroup
	engine *Engine
}

func (r *RouteGroup) NewGroup(prefix string) *RouteGroup {
	group := &RouteGroup{
		prefix: r.prefix + prefix,
		parent: r,
		engine: r.engine,
	}
	return group
}

func (r *RouteGroup) GET(path string, handlerFunc HandlerFunc) {
	r.addRoute("GET", path, handlerFunc)
}

func (r *RouteGroup) POST(path string, handlerFunc HandlerFunc) {
	r.addRoute("POST", path, handlerFunc)
}

func (r *RouteGroup) addRoute(method, path string, handlerFunc HandlerFunc) {
	pattern := r.prefix + path
	r.engine.router.AddRoute(method, pattern, handlerFunc)
}
```
这部分需要新增`RouteGroup`路由组的结构体来进行分组路由，同时将注册路由的接口收拢到里面，后面的`Engine`继承它，保证都可以注册路由信息。
```go
type Engine struct {
	RouteGroup
	routeGroups []*RouteGroup
	router      *Router
}

func NewEngine() *Engine {
	engine := &Engine{router: NewRouter()}
	engine.RouteGroup = RouteGroup{engine: engine}
	engine.routeGroups = []*RouteGroup{&engine.RouteGroup}
	return engine
}

func (e *Engine) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	ctx := NewContext(w, req)
	e.router.Handle(ctx)
}

func (e *Engine) Run(addr string) {
	http.ListenAndServe(addr, e)
}
```
对`Engine`的改造，需要其继承自`RouteGroup`，同时保存所有的路由组和路由表，可以将`Engine`理解成所有路由组的父节点，所有的路由组都继承自`Engine`，同时`Engine`也提供基础服务，路由表的信息都存在里面。
完整代码见[route_group](https://github.com/rh670892215/Gbank/tree/main/route_group/gbank)
### 中间件
本节介绍一些中间件功能的添加。
中间件(middlewares)，简单说，就是非业务的技术类组件。Web 框架本身不可能去理解所有的业务，因而不可能实现所有的功能。因此，框架需要有一个插口，允许用户自己定义功能，嵌入到框架中。
对于中间件的适配只需修改`RouteGroup`、`Engine`、`Router`、`Context`四个部分。
```go
type RouteGroup struct {
	prefix string
	parent *RouteGroup
	engine *Engine

	// 中间件
	middleWares []HandlerFunc
}

// Use 添加中间件
func (r *RouteGroup) Use(handlerFunc ...HandlerFunc) {
	r.middleWares = append(r.middleWares, handlerFunc...)
}
```
首先对于`RouteGroup`，添加存储中间件的字段，并对外暴露添加中间件的接口；
```go
type Context struct {
	writer     http.ResponseWriter
	Req        *http.Request
	StatusCode int
	method     string
	path       string

	// 存储前缀树解析路径结果
	params map[string]string

	index   int
	handles []HandlerFunc
}

// Next 将执行权交给下一个中间件
func (c *Context) Next() {
	c.index++
	for ; c.index < len(c.handles); c.index++ {
		c.handles[c.index](c)
	}
}
```
`Context`，添加已经执行到的中间件的索引，同时增加控制中间件执行权的接口；
这里来看下中间件的执行流程，如：（引入两个中间件）
```
middleware1(c){
	part1
	c.Next()
	part2
}

middleware2(c){
	part3
	c.Next()
	part4
}
```
执行顺序：part1 -> part3 -> handle -> part4 -> part2
```go
func (e *Engine) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	var handles []HandlerFunc
	for _, group := range e.routeGroups {
		if strings.HasPrefix(req.URL.Path, group.prefix) {
			handles = append(handles, group.middleWares...)
		}
	}
	ctx := NewContext(w, req)
	ctx.handles = handles
	e.router.Handle(ctx)
}
```
`Engine`，由于添加了中间件，这里只是通过url的前缀来决定是否引入中间件，若需要引入则将待执行的中间件存到上下文`Context`中。
```go
// Handle 处理请求
func (r *Router) Handle(c *Context) {
	n, params := r.getRoute(c.method, c.path)
	if n == nil {
		c.handles = append(c.handles, func(c *Context) {
			c.String(404, "not found path %s", c.path)
		})
	} else {
		c.params = params
		key := c.method + "_" + n.pattern
		handle, ok := r.handlerFuncMap[key]
		if !ok {
			c.handles = append(c.handles, func(c *Context) {
				c.String(404, "not found path %s", c.path)
			})
		} else {
			c.handles = append(c.handles, handle)
		}
	}

	c.Next()
}
```
`Router`，将查找到的响应函数放到处理队列尾部，等待执行；
最后调用Next函数，启动处理函数队列的执行。
若还是上面添加两个中间件的例子，此时`Context`中的`[]HandlerFunc`是:
```
middleware1、middleware2、handle
```
根据具体的Next函数来决定执行的顺序。

完整代码见：[middleware](https://github.com/rh670892215/Gbank/tree/main/middleware/gbank)
### 模板渲染
```go
type RouteGroup struct {
	prefix string
	parent *RouteGroup
	engine *Engine

	// 中间件
	middleWares []HandlerFunc

	// 模板相关
	templates *template.Template
	funcMap   template.FuncMap
}

// Static 请求静态文件，relativePath是请求的相对路径 root 是服务端文件根路径
func (r *RouteGroup) Static(relativePath string, root string) {
	handler := r.createStaticHandler(relativePath, http.Dir(root))
	urlPattern := path.Join(relativePath, "/*filepath")

	// 注册handler
	r.GET(urlPattern, handler)
}

// 创建文件请求handler
func (r *RouteGroup) createStaticHandler(relativePath string, fs http.FileSystem) HandlerFunc {
	absolutePath := path.Join(r.prefix, relativePath)
	fileServer := http.StripPrefix(absolutePath, http.FileServer(fs))

	return func(c *Context) {
		fileName := c.params["filepath"]
		if _, err := fs.Open(fileName); err != nil {
			c.setCode(500)
			return
		}
		fileServer.ServeHTTP(c.writer, c.Req)
	}
}

// LoadHTMLTemplate 加载html模板文件
func (r *RouteGroup) LoadHTMLTemplate(pattern string) {
	r.templates = template.Must(template.New("").Funcs(r.funcMap).ParseGlob(pattern))
}

// SetFuncMap 设置html模板内嵌函数
func (r *RouteGroup) SetFuncMap(funcMap template.FuncMap) {
	r.funcMap = funcMap
}
```
首先在`RouteGroup`中加入存储模板及模板方法的字段，并对外暴露注册请求静态文件的方法、及加载模板文件的方法；
- 注册请求静态文件：传入请求的相对路径、服务器静态文件路径；
- 加载模板文件：传入服务端模板文件路径；

```go
func (e *Engine) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	var handles []HandlerFunc
	for _, group := range e.routeGroups {
		if strings.HasPrefix(req.URL.Path, group.prefix) {
			handles = append(handles, group.middleWares...)
		}
	}
	ctx := NewContext(w, req)
	ctx.handles = handles
	ctx.engine = e
	e.router.Handle(ctx)
}
```
```go
type Context struct {
	writer     http.ResponseWriter
	Req        *http.Request
	StatusCode int
	method     string
	path       string

	// 存储前缀树解析路径结果
	params map[string]string

	index   int
	handles []HandlerFunc

	engine *Engine
}

// HTML html类型返回数据
func (c *Context) HTML(code int, name string, data interface{}) {
	c.setHeader("Content-Type", "text/html")
	c.setCode(code)

	if err := c.engine.templates.ExecuteTemplate(c.writer, name, data); err != nil {
		http.Error(c.writer, err.Error(), 500)
	}
}
```
由于模板文件的相关配置放在了`RouteGroup`中，因此在`Context`中加入`Engine`字段，方便其读取模板相关的文件，同时对`HTML`方法进行改造，读取模板文件进行渲染、解析并返回。
注意在`ServeHTTP`方法中，构建Context时要对初始化的Context的engine字段进行赋值，这里是建立Context和engine联系的入口。

完整代码见[template](https://github.com/rh670892215/Gbank/tree/main/template/gbank)

## 总结
`Gbank`的整体结构如下：
![Gbank_struct](./fig-03.webp)

其中，各部分定义如下：
`Engine`：
- router：路由表；
- routeGroups：全部路由组；
- RouteGroup：engine作为最顶层的分组，且拥有RouteGroup的一切能力；

`Context`：封装一次会话相关的参数，方便后续调用的数据交互，一次回话中需要的各类数据都可以在其中找到；

`RouteGroup`：
- prefix：前缀，分辨请求path是否归属本组；
- parent：父路由组，支持分组嵌套；
- engine：指向最顶层的分组`engine`，路由的控制统一都由`engine`进行控制，通过`RouteGroup`添加路由规则，`RouteGroup`只做前缀与路径的拼接；
- middleWares：中间件；

`Router`：
- 路由表：存储全部注册的方法，用于具体的方法执行，其中key : method + path，value : 注册的方法；
- 前缀树：每种 method 存储一棵树，用于实现动态路由，其中key : method ，value : 前缀树的根节点；

`Gbank`的整体流程如下：
1. 首先新建`Engine`，这个`Engine`作为最顶层的分组，对外暴露`ServeHTTP`接口用来提供http服务，暴露`Run`接口，监听指定端口的连接；
2. 使用`RouteGroup`实现了分组权限控制，`Engine`拥有`RouteGroup`的全部能力，`RouteGroup`对外暴露`Get`接口注册get方法、`Post`接口注册post方法、`Use`接口添加中间件、`NewRouteGroup`接口新建子分组，`RouteGroup`可以看成是`Engine`和`Router`间的中间层，只是将路径拼接上本组的前缀，然后统一注册到`Router`路由表中，方便后续的路由调用；
3. 使用`Router`实现路由功能，具体的路径和方法的关系存储在这里，同时引入前缀树，实现动态路由的能力；
4. 使用`Context`封装一次会话中全部的信息，贯穿三层，进行数据交互；

通过这个小型项目的学习总结，学习到了一个基本web框架的构建流程，同时实现了：
1. 路由组；
2. 动态路由；
3. 中间件；
4. 模板渲染；

在路由组中，学习到了权限组的控制，这里对类边界的划分尽量在理解了，但是感觉还是划分的不够清晰；
动态路由中学习到了前缀树的构建；
中间件中学习到了插件构建的基本流程，体会到了context的强大之处，使用Next控制处理流程感觉也比较巧妙；
模板渲染中学习到了服务端文件请求的流程，并练习了模板引擎的使用；

不足之处：
本文只作为学习型项目，并未进行并发测试、性能测试，后续可以继续进行深入研究；