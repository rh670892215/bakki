---
title: "使用golang实现简单的分布式缓存"
date: 2023-09-10
summary: "用 Go 从零实现分布式缓存 GemmaCache：从单机缓存到分布式节点，以及进一步的优化。"
tags: ["Go", "从零实现", "分布式"]
draft: false
---

## 导语
在学习了大佬的[博客](https://geektutu.com/post/geecache.html)后，为了加深理解，这里进行复现总结，实现一个简单的分布式缓存，本文的项目取名`GemmaCache`。

先来看下项目下效果：
main.go:
```go
var db = map[string]string{
	"Tom":  "630",
	"Jack": "589",
	"Sam":  "567",
}

func main() {
	// 解析输入参数
	var port int
	var api bool
	flag.IntVar(&port, "port", 8001, "GemmaCache server port")
	flag.BoolVar(&api, "api", false, "Start a api server?")
	flag.Parse()

	addrMap := map[int]string{
		8001: "http://localhost:8001",
		8002: "http://localhost:8002",
		8003: "http://localhost:8003",
	}
	var addrs []string
	for _, addr := range addrMap {
		addrs = append(addrs, addr)
	}

	group := GemmaCache.NewGroup("scores", 2<<10, GemmaCache.GetterFunc(
		func(key string) ([]byte, error) {
			log.Println("[SlowDB] search key", key)
			if v, ok := db[key]; ok {
				return []byte(v), nil
			}
			return nil, fmt.Errorf("%s not exist", key)
		}), nil)

	apiAddr := "http://localhost:9999"
	if api {
		go func() {
			http.Handle("/api", http.HandlerFunc(
				func(w http.ResponseWriter, r *http.Request) {
					key := r.URL.Query().Get("key")
					view, err := group.Get(key)
					if err != nil {
						http.Error(w, err.Error(), http.StatusInternalServerError)
						return
					}
					w.Header().Set("Content-Type", "application/octet-stream")
					w.Write(view.ByteSlice())

				}))
			http.ListenAndServe(apiAddr[7:], nil)
		}()
	}
	startCacheServer(addrMap[port], addrs, group)
}

func startCacheServer(addr string, addrs []string, group *GemmaCache.Group) {
	peers := GemmaCache.NewHTTPPool(addr)
	peers.Set(addrs...)
	group.RegisterPeers(peers)
	log.Println("gemmacache is running at", addr)
	log.Fatal(http.ListenAndServe(addr[7:], peers))
}
```
run.sh:
```bash
#!/bin/bash
trap "rm server;kill 0" EXIT

go build -o server
./server -port=8001 &
./server -port=8002 &
./server -port=8003 -api=1 &

sleep 2
echo ">>> start test"
curl "http://localhost:9999/api?key=Tom" &
curl "http://localhost:9999/api?key=Tom" &
curl "http://localhost:9999/api?key=Tom" &
curl "http://localhost:9999/api?key=Tom" &
curl "http://localhost:9999/api?key=Tom" &
curl "http://localhost:9999/api?key=Tom" &
curl "http://localhost:9999/api?key=Tom" &

wait
```
![result](./fig-01.webp)

上面测试代码的逻辑没有做逻辑上的修改直接复用了大佬项目中的代码，本文聚焦在内部的实现。
## 模块介绍
对于一个分布式缓存系统需要考虑：
1. 资源控制；
2. 淘汰策略；
3. 并发；
4. 分布式节点通信
5. ....

### 单机缓存
本模块来实现一个简单的单机缓存，结构如下：
![single_node](./fig-02.webp)

#### lru
```go
package lru

import (
	"container/list"
)

type Value interface {
	Len() int
}

// Entity 缓存的实体
type Entity struct {
	key   string
	value Value
}

// Cache lru缓存
type Cache struct {
	maxBytes  int64
	usedBytes int64
	ll        *list.List
	table     map[string]*list.Element
	callBack  func(key string, value Value)
}

// NewCache 新建一个lru缓存
func NewCache(maxBytes int64, callBack func(key string, value Value)) *Cache {
	return &Cache{
		maxBytes: maxBytes,
		table:    make(map[string]*list.Element),
		ll:       list.New(),
		callBack: callBack,
	}
}

// Add 添加key-value
func (c *Cache) Add(key string, value Value) bool {
	oldVal, ok := c.table[key]
	if ok {
		kv, ok := oldVal.Value.(*Entity)
		if !ok {
			return false
		}
		c.usedBytes -= int64(kv.value.Len() - value.Len())
		c.ll.MoveToFront(oldVal)
		kv.value = value
	} else {
		entity := &Entity{key, value}
		element := c.ll.PushFront(entity)
		c.table[key] = element
		c.usedBytes += int64(len(key) + value.Len())
	}

	// 校验是否需要进行淘汰
	if c.maxBytes > 0 && c.usedBytes > c.maxBytes {
		c.delOldest()
	}
	return true
}

// Get 根据key获取指定的value
func (c *Cache) Get(key string) (Value, bool) {

	val, ok := c.table[key]
	if !ok {
		return nil, false
	}

	kv, ok := val.Value.(*Entity)
	if !ok {
		return nil, false
	}

	return kv.value, true
}

// 删除最近最少使用的元素，即队尾元素
func (c *Cache) delOldest() {

	element := c.ll.Back()
	kv, ok := element.Value.(*Entity)
	if !ok {
		return
	}
	delete(c.table, kv.key)
	c.ll.Remove(element)
	c.usedBytes -= int64(len(kv.key) + kv.value.Len())

	if c.callBack != nil {
		c.callBack(kv.key, kv.value)
	}
}

// Len lru缓存长度
func (c *Cache) Len() int {
	return len(c.table)
}
```
本文实现的lru结构如下：
![lru](./fig-03.webp)
使用`map`和双向链表`list`实现，详细步骤在上面代码注释中给出。
#### cache
本部分首先对缓存的对象进行了封装：
```go
package single_node

import "unsafe"

// ByteView 缓存value结构体
type ByteView struct {
	value []byte
}

// Len 返回缓存长度
func (b *ByteView) Len() int {
	return len(b.value)
}

// String string类型返回缓存value
func (b *ByteView) String() string {
	return *(*string)(unsafe.Pointer(&b.value))
}

// ByteSlice []byte形式返回缓存value
func (b *ByteView) ByteSlice() []byte {
	return b.cloneBytes()
}

// 返回value副本，防止在外层的修改影响缓存对象
func (b *ByteView) cloneBytes() []byte {
	res := make([]byte, len(b.value))
	copy(res, b.value)
	return res
}
```
为了后面使用的方便，这里将缓存对象进行封装，通过对外提供通用型的类型转换输出接口，注意：
1. String方法中[]byte转string的方法，这样比较高效，详见[blog](https://rh670892215.github.io/2023/05/16/golang%E6%8C%87%E9%92%88/)
2. ByteSlice方法中，需要拷贝一份备份进行返回，防止外部对byte数组的修改影响内部数据的缓存；

为了后续扩展底层的缓存数据结构，在`lru`的基础上封装一层`cache`，同时在这一层做并发控制。
```go
package single_node

import (
	"GemmaCache/single_node/lru"
	"sync"
)

// Cache 缓存封装，方便后续扩展，增加其他类型的底层缓存策略：lfu、fifo等
type Cache struct {
	lru      *lru.Cache
	maxBytes int64
	mutex    sync.Mutex
}

// Add 添加 key - value
func (c *Cache) Add(key string, value *ByteView) bool {
	c.mutex.Lock()
	defer c.mutex.Unlock()

	if c.lru == nil {
		c.lru = lru.NewCache(c.maxBytes, nil)
	}

	return c.lru.Add(key, value)
}

// Get 通过key获取缓存的value
func (c *Cache) Get(key string) (*ByteView, bool) {
	if key == "" {
		return nil, false
	}

	c.mutex.Lock()
	defer c.mutex.Unlock()

	res, ok := c.lru.Get(key)
	if !ok {
		return nil, false
	}

	return res.(*ByteView), true
}
```
这里比较简单，只对外暴露了`Add`、`Get`方法，注意这里读写锁的使用；
#### group
首先来讨论`接口型函数`的使用：
```go
type Getter interface {
	Get(key string) ([]byte, error)
}

// GetterFunc 接口型函数
type GetterFunc func(key string) ([]byte, error)

func (f GetterFunc) Get(key string) ([]byte, error) {
	return f(key)
}
```
函数类型实现某一个接口，称之为接口型函数，方便使用者在调用时既能够传入函数作为参数，也能够传入实现了该接口的结构体作为参数。

接口型函数，原理参考官方包中的HandlerFunc，源码如下:
```go
type Handler interface {
	ServeHTTP(ResponseWriter, *Request)
}
type HandlerFunc func(ResponseWriter, *Request)

func (f HandlerFunc) ServeHTTP(w ResponseWriter, r *Request) {
	f(w, r)
}
```
使用场景:
```go
func main() {
	http.HandleFunc("/home", home)
	_ = http.ListenAndServe("localhost:8000", nil)
}

func (mux *ServeMux) HandleFunc(pattern string, handler func(ResponseWriter, *Request)) {
	if handler == nil {
		panic("http: nil handler")
	}
	mux.Handle(pattern, HandlerFunc(handler))
}
```
可以看到 HandleFunc 的第二个参数是 HandlerFunc 类型，此时 HandleFunc 函数的第二个参数可以传入:
1. 实现了 ServeHTTP 方法的结构体;
2. 函数签名是 type HandlerFunc 的匿名函数;
3. 函数签名是 type HandlerFunc 的函数;

使用场景:
这种方式适用于逻辑较为复杂的场景，如果对数据库的操作需要很多信息，地址、用户名、密码，还有很多中间状态需要保持，比如超时、重连、加锁等等。
这种情况下，更适合封装为一个结构体作为参数。这样，既能够将普通的函数类型（需类型转换）作为参数，也可以将结构体作为参数，使用更为灵活。

本模块使用`接口型函数`暴露给用户，使用户可以自行注册函数，在缓存不存在时，调用这个函数，得到源数据。

```go
package single_node

import (
	"GemmaCache/single_node/lru"
	"errors"
	"fmt"
	"sync"
)

var (
	groups map[string]*Group
	mutex  sync.RWMutex
)

type Group struct {
	mainCache *Cache
	name      string
	getter    Getter
}

// 初始化map
func init() {
	if groups == nil {
		groups = make(map[string]*Group)
	}
}

// NewGroup 新建group
func NewGroup(name string, maxBytes int64, getter Getter, callback func(key string, value lru.Value)) *Group {
	group := &Group{
		name:   name,
		getter: getter,
		mainCache: &Cache{
			maxBytes: maxBytes,
			lru:      lru.NewCache(maxBytes, callback),
		},
	}

	mutex.Lock()
	defer mutex.Unlock()
	groups[name] = group
	return group
}

// GetGroup 根据name在groups获取group
func GetGroup(name string) *Group {
	mutex.RLock()
	defer mutex.RUnlock()

	res, ok := groups[name]
	if !ok {
		return nil
	}

	return res
}

// Get 根据key获取缓存中的value
func (g *Group) Get(key string) (*ByteView, error) {
	res, ok := g.mainCache.Get(key)
	if ok {
		return res, nil
	}

	return g.load(key)
}

// 根据用户自定义的操作去数据库中查询指定的key
func (g *Group) load(key string) (*ByteView, error) {
	// 若缓存中查询不到，则根据用户注册的查询方法去数据库中查询数据，并更新缓存
	dbRes, err := g.getter.Get(key)
	if err != nil {
		return nil, err
	}

	byteView := &ByteView{value: dbRes}
	if ok := g.mainCache.Add(key, byteView); !ok {
		return nil, errors.New(fmt.Sprintf("group name is %s,mainCache add error,key :%s,value: %s",
			g.name, key, byteView.String()))
	}

	return byteView, nil
}
```
- 一个group可以认为是一个缓存的命名空间，每个group有唯一的name；
- `getter Getter`，缓存未命中时获取源数据的回调(callback)；
- `mainCache *Cache`，一开始实现的并发缓存；

`Group`的核心方法是Get方法，流程如下：
```
                            是
接收 key --> 检查是否被缓存 -----> 返回缓存值 ⑴
                |  否                         
                |-----> 调用`回调函数`，获取值并添加到缓存 --> 返回缓存值 ⑵
```

#### http server
```go
package single_node

import (
	"fmt"
	"net/http"
	"strings"
)

const (
	defaultBasePath = "/gemmacache/"
)

type HTTPPool struct {
	// 记录自身地址
	self string
	// 监听统一前缀
	basePath string
}

func NewHTTPPool(self string) *HTTPPool {
	return &HTTPPool{
		self:     self,
		basePath: defaultBasePath,
	}
}

// ServeHTTP
func (h *HTTPPool) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	path := r.URL.Path
	if !strings.HasPrefix(path, h.basePath) {
		http.Error(w, fmt.Sprintf("your path error.shoule has prefix %s", h.basePath), 500)
		return
	}

	// 地址: /gemmacache/
	parts := strings.SplitN(path[len(h.basePath):], "/", 2)
	if len(parts) != 2 {
		http.Error(w, fmt.Sprintf("your path error.shoule be %s[group name]/[key name]", h.basePath), 500)
		return
	}

	groupName := parts[0]
	keyName := parts[1]

	group := GetGroup(groupName)
	if group == nil {
		http.Error(w, "no such group: "+groupName, http.StatusNotFound)
		return
	}
	res, err := group.Get(keyName)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}

	w.Header().Set("Content-Type", "application/octet-stream")
	w.Write(res.value)
}
```
`HTTPPool`有两个字段：
- `self`，记录自己的地址，包括主机名/IP和端口；
- `basePath`，节点通讯前缀，默认是`/gemmacache/`，那么`/http://localhost:9999/gemmecache/`就是请求的开头；

`ServeHTTP`的实现逻辑比较简单，首先判断访问路径的前缀是否是 basePath，不是返回错误。
约定访问路径格式是 /basepath/groupname/key，通过 groupname 得到 group 实例，再使用 group.Get(key) 获取缓存数据。
最终使用 w.Write() 将缓存值作为 httpResponse 的 body 返回

本部分完整代码见[single_node](https://github.com/rh670892215/GemmaCache/tree/main/single_node)
### 分布式缓存

#### 一致性哈希
![一致性哈希](./fig-04.webp)
一致性哈希是指将「存储节点」和「数据」都映射到一个首尾相连的哈希环上，如果增加或者移除一个节点，仅影响该节点在哈希环上顺时针相邻的后继节点，其它数据也不会受到影响
一致性哈希网上介绍的资料很多，这里只是实现一个简单的哈希环；
```go
package consistent_hash

import (
	"fmt"
	"hash/crc32"
	"sort"
)

type Hash func([]byte) uint32

type Map struct {
	hash      Hash
	hashMap   map[int]string
	replicas  int
	hashCodes []int
}

func NewMap(replicas int, hash Hash) *Map {
	if hash == nil {
		hash = crc32.ChecksumIEEE
	}

	return &Map{
		hash:     hash,
		replicas: replicas,
		hashMap:  make(map[int]string),
	}
}

func (m *Map) Add(addrs ...string) {
	for _, addr := range addrs {
		for i := 0; i < m.replicas; i++ {
			hashCode := int(m.hash([]byte(fmt.Sprintf("%d%s", i, addr))))
			m.hashMap[hashCode] = addr
			m.hashCodes = append(m.hashCodes, hashCode)
		}
	}
	sort.Ints(m.hashCodes)
}

func (m *Map) Get(key string) string {
	if key == "" {
		return ""
	}
	hashCode := int(m.hash([]byte(key)))
	// 找到第一个大于等于hashCode的addr
	index := sort.Search(len(m.hashCodes), func(i int) bool {
		return m.hashCodes[i] >= hashCode
	})

	// 取余计算，形成环
	return m.hashMap[m.hashCodes[index%len(m.hashCodes)]]
}
```
Map 是一致性哈希算法的主数据结构，包含 4 个成员变量：
1. Hash 函数 hash；
2. 虚拟节点倍数 replicas；
3. 哈希环 hashCodes；
4. 虚拟节点与真实节点的映射表 hashMap，键是虚拟节点的哈希值，值是真实节点的名称(地址)；

这里注意两点：
1. 加入虚拟节点倍数是为了防止节点过少时的数据倾斜问题；
2. 时刻保证`hashCodes`有序，查找时要对结果索引取余，来形成环；

#### 分布式节点通信
整体结构如下：
![distribute_node](./fig-05.webp)
```
使用一致性哈希选择节点        是                                    是
    |-----> 是否是远程节点 -----> HTTP 客户端访问远程节点 --> 成功？-----> 服务端返回返回值
                    |  否                                    ↓  否
                    |----------------------------> 回退到本地节点处理。
```
这里涉及到远程节点的选取和从对应的group查询缓存值的接口，抽象成两个接口：
```go
package distributed_node

type PeerPicker interface {
	PickPeer(key string) (PeerGetter, bool)
}

type PeerGetter interface {
	Get(group, key string) ([]byte, error)
}
```
之前我们的`httppool`只有服务端，为了请求远程节点，要实现客户端：
```go
type HTTPGetter struct {
	basePath string
}

func (p *HTTPGetter) Get(group, key string) ([]byte, error) {
	url := fmt.Sprintf(
		"%v%v/%v",
		p.basePath,
		url.QueryEscape(group),
		url.QueryEscape(key),
	)

	res, err := http.Get(url)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()

	if res.StatusCode != 200 {
		return nil, fmt.Errorf("server returned: %v", res.Status)
	}

	return ioutil.ReadAll(res.Body)
}
```
同时，在`httppool`中，增加维护一致性哈希的字段和对其他远程节点连接的字段：
- hashRing：一致性哈希环，用来实现key到节点的映射；
- getters：映射远程节点与对应的 httpGetter。每一个远程节点对应一个 httpGetter，因为httpGetter与远程节点的地址 baseURL有关；

增加在group中设置远程节点的方法和根据key查找节点的方法；
- PickPeer：包装了一致性哈希算法的 Get() 方法，根据具体的 key，选择节点，返回节点对应的 HTTP 客户端；
- Set：方法实例化了一致性哈希算法，并且添加了传入的节点；

```go
type HTTPPool struct {
	// 记录自身地址
	self string
	// 监听统一前缀
	basePath string

	mutex    sync.Mutex
	hashRing *consistent_hash.Map
	getters  map[string]PeerGetter
}

// PickPeer 根据key在哈希环中查找缓存位置节点
func (h *HTTPPool) PickPeer(key string) (PeerGetter, bool) {
	h.mutex.Lock()
	defer h.mutex.Unlock()

	addr := h.hashRing.Get(key)
	h.Log("Pick peer %s", addr)
	if addr == "" || addr == h.self {
		return nil, false
	}
	return h.getters[addr], true
}

// Set 设置节点
func (h *HTTPPool) Set(addrs ...string) {
	h.mutex.Lock()
	defer h.mutex.Unlock()

	h.hashRing = consistent_hash.NewMap(50, nil)
	h.hashRing.Add(addrs...)

	for _, addr := range addrs {
		h.getters[addr] = &HTTPGetter{basePath: addr + h.basePath}
	}
}
```
每个节点都包装成一个httpPool，内部维护与其他节点的通信方式，同时实现`PickPeer`接口。也就是说，HTTPPool 既具备了提供 HTTP 服务的能力，也具备了根据具体的 key，创建 HTTP 客户端从远程节点获取缓存值的能力

最后，在`group`中增加节点选取的字段。
- 新增`RegisterPeers`方法，将实现了 PeerPicker 接口的 HTTPPool 注入到 Group 中；
- 改造`Get`接口，当本节点缓存中不存在指定的key时，去查询key应该缓存在哪个节点上，若本就应缓存在本节点，则调用`getter`查询DB更新缓存，否则去远程节点上获取数据；

```go
type Group struct {
	mainCache *Cache
	name      string
	getter    Getter

	picker PeerPicker
}

// RegisterPeers 注册节点
func (g *Group) RegisterPeers(peers PeerPicker) {
	if g.picker != nil {
		return
	}
	g.picker = peers
}

// Get 根据key获取缓存中的value
func (g *Group) Get(key string) (*ByteView, error) {
	res, ok := g.mainCache.Get(key)
	if ok {
		log.Println("[GemmaCache] hit")
		return res, nil
	}

	return g.load(key)
}
// 根据用户自定义的操作去数据库中查询指定的key
func (g *Group) load(key string) (*ByteView, error) {
	// 查询是否属于其他节点
	if g.picker != nil {
		peer, ok := g.picker.PickPeer(key)
		if ok {
			bytes, err := peer.Get(g.name, key)
			if err == nil {
				return &ByteView{value: bytes}, nil
			}
		}
	}

	return g.updateLocalCache(key)
}

func (g *Group) updateLocalCache(key string) (*ByteView, error) {
	// 若缓存中查询不到，则根据用户注册的查询方法去数据库中查询数据，并更新缓存
	dbRes, err := g.getter.Get(key)
	if err != nil {
		return nil, err
	}

	byteView := &ByteView{value: cloneBytes(dbRes)}
	if ok := g.mainCache.Add(key, byteView); !ok {
		return nil, errors.New(fmt.Sprintf("group name is %s,mainCache add error,key :%s,value: %s",
			g.name, key, byteView.String()))
	}
	return byteView, nil
}
```

完整代码见：[distribute_node](https://github.com/rh670892215/GemmaCache/tree/main/distributed_node)
### 优化
#### 防止缓存击穿
```
缓存雪崩：缓存在同一时刻全部失效，造成瞬时DB请求量大、压力骤增，引起雪崩。缓存雪崩通常因为缓存服务器宕机、缓存的 key 设置了相同的过期时间等引起。
```
```
缓存击穿：一个存在的key，在缓存过期的一刻，同时有大量的请求，这些请求都会击穿到 DB ，造成瞬时DB请求量大、压力骤增。
```
```
缓存穿透：查询一个不存在的数据，因为不存在则不会写到缓存中，所以每次都会去请求 DB，如果瞬间流量过大，穿透到 DB，导致宕机。
```
```go
package single_flight

import (
	"sync"
)

type Caller struct {
	wg  sync.WaitGroup
	val interface{}
	err error
}

type ConcurrencyLimiter struct {
	mutex   sync.Mutex
	callers map[string]*Caller
}

func (c *ConcurrencyLimiter) Do(key string, f func() (interface{}, error)) (interface{}, error) {
	c.mutex.Lock()
	if c.callers == nil {
		c.callers = make(map[string]*Caller)
	}

	caller, ok := c.callers[key]
	if ok {
		c.mutex.Unlock()
		caller.wg.Wait()
		return caller.val, caller.err
	}

	caller = &Caller{}
	caller.wg.Add(1)
	c.callers[key] = caller
	c.mutex.Unlock()

	caller.val, caller.err = f()
	caller.wg.Done()

	c.mutex.Lock()
	delete(c.callers, key)
	c.mutex.Unlock()
	return caller.val, caller.err
}
```
- caller 代表正在进行中，或已经结束的请求。使用 sync.WaitGroup 锁避免重入；
- ConcurrencyLimiter 是 single_flight 的主数据结构，管理不同 key 的请求(call)，其中的mutex是为了保证并发读写callers线程安全引入的锁；
- Do 方法，接收 2 个参数，第一个参数是 key，第二个参数是一个函数 f。Do 的作用就是，针对相同的 key，无论 Do 被调用多少次，函数 f 都只会被调用一次，等待 f 调用结束了，返回返回值或错误；

完整代码见:[GemmaCache](https://github.com/rh670892215/GemmaCache/tree/main/GemmaCache)

## 总结
通过这个小型项目的学习总结，学习到了一个基本分布式缓存的构建流程，过程中学习到：
1. lru的实现；
2. 接口型函数的使用；
3. 一致性哈希的实现；
4. 防止缓存击穿实践；

本文实现的分布式缓存比较简单，后续可以学习golang版本的memcache，[groupcache](https://github.com/golang/groupcache/tree/master)，这里记一下todo：
1. 将lru替换成其他类型的更新策略；
2. 实现缓存击穿、缓存雪崩的预防；
3. 实现线程安全的[一致性哈希算法](https://github.com/xiaoxuxiansheng/consistent_hash/tree/main)；
4. 学习[groupcache](https://github.com/golang/groupcache/tree/master)；

整体的项目结构如下：
![GemmaCache_struct](./fig-06.webp)

其中，每个`node`对外通过`HTTPPool`对外实现`client`和`server`，`client`用于向其他节点发送请求，拉取指定 key 的value，`server`用于监听其他节点的请求，本文client和server间的通信使用http协议。
`server`只需实现`ServeHTTP`方法，监听指定地址；
`client`的实现依赖于哈希环和map，其中：
- 哈希环：通过一致性哈希，实现key到具体节点地址的映射，通过传入要查找的key，计算其hash值，并找到其存储的节点地址；
- getters map：key是节点地址，value是实现了通过http get去指定节点获取指定key的value的接口`PeerGetter`；
  
通过哈希环获取到指定key存储的节点地址，接着通过getters map获取对应的Get方法，最后去指定节点上查询key下面缓存的value；

`node`是物理上的概念，实际部署在服务器上，每个node上可能有多个group，而group是逻辑上的概念，一个group根据其中缓存的key计算的hash值不同，可能缓存在多个节点上。
每一个节点的一个group分成如下几层：
- cache：封装的缓存结构，控制并发；
- lru/fifio：缓存更新策略；
- ByteView：实际的缓存对象；

对于一个`Group`的一次`Get`，分成如下几步：
1. 查询本地`mainCache`，即本地缓存是否命中，若命中直接返回；
2. 根据key计算hash值，去指定的节点查询是否存在，跳转至1，若存在则返回；
3. 若key应该缓存在本节点，且缓存不存在，则根据用户注入的数据库查询方法更新缓存；

对于一个`group`的初始化：
1. 传入`name`、`max size`、缓存失效时查询数据库的方法，新建一个`group`；
2. 根据本节点的地址，新建`HTTPPool`；
3. 在新建`HTTPPool`注册其他节点的地址，即在哈希环和`getters map`中进行登记；
4. 最后在`group`注册`HTTPPool`，使其可以均匀的缓存到其他节点；

最后，我们通过使用map缓存key和查找的方法，保证同一时刻对于一个key，只有一个请求去查询数据，使用waitgroup实现在查询结果返回之前若又有查询相同key的请求到来，则不进行查询，而是等待上次查询的结果返回或失败，以此解决了缓存击穿的问题。
