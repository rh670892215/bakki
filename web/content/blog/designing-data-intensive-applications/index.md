---
title: "数据密集型应用系统设计"
date: 2024-07-25
summary: "《数据密集型应用系统设计》读书笔记：可靠性、可扩展性与可维护性，数据模型与查询语言，存储与检索，编码与演化，数据复制。"
tags: ["分布式", "数据库", "读书笔记"]
draft: true
---

*** 
 <strong>数据系统基础</strong>

## 可靠、可扩展与可维护的应用系统

- 可靠性：当出现意外情况，如硬件、软件故障、人为失误等，系统应该可以继续正常运转；
- 可扩展性：随着规模的增长，如数据量、流量或复杂性，系统应以合理的方式来匹配这种增长；
- 可维护性：随着时间的推移，许多新的人员参与到系统开发和运维，以维护现有功能或适配新场景等，系统都应高效运转；

### 可靠性

可能影响可靠性的方面，及解决办法：

- 硬件故障：增加耽搁硬件的冗余度，云平台的设计优先考虑灵活性和弹性，而不是单及可靠性；
- 软件错误：仔细考虑交互和假设、彻底的测试、重启、监控；
- 人为错误：最小化犯错机会的方式设计系统（精心设计的抽象层、API）、容易犯错的地方解耦、充分的测试、监控；

### 可扩展性

 可扩展性（Scalability）是用来描述系统应对负载增长能力的术语。

### 描述负载

负载可以用称为「负载参数」的若干数字来描述。参数的最佳选择取决于系统的体系结构，可能是web服务器的每秒请求次数、数据库的写入比例、聊天室同事活动用户数量、缓存命中率等，有时平均值很重要，有时系统瓶颈来自少数峰值。

tweeter的两种处理方案：

1. **将发送的新tweet插入到全局的tweet集合中，查询的时候做join**。当用户查看时间线肘，首先查找所有的关注对象，列出这些人的所有tweet ，最后以时间为序来排序合井。如果以下图的关系型数据模型，可以执行下述的SQL查询语句

![twitter1](./fig-01.webp)

1. **推文插入到每个关注者的时间线中，「扇出」比较大，当有千万粉丝的大 V 发推压力大**。对每个用户的时间线维护一个缓存，如下图所示， 类似每个用户一个tweet邮箱。当用户推送新tweet时，查询其关注者，将tweet插入到每个关注者的时间线缓存中。因为已经预先将结果取出，之后访问时间线性能非常快。

![twitter2](./fig-02.webp)

### 描述性能

```markdown
当描述好负载以后，问题变成了：
1.增加负载参数并保持系统资源不变时，系统性能将受到什么影响？
2.增加负载参数并希望性能不变时，需要增加多少系统资源？
```

- 批处理系统：吞吐量；
- 在线系统：响应时间：（最好用百分位点，如中位数、P99等）

### 应对负载的方法

1. 纵向扩展：转向更强大的机器
2. 横向扩展：将负载分布到多台小机器上
3. 弹性系统：检测到负载增加时自动增加计算资源
4. 跨多台机器部署无状态服务比较简单，但是把带状态的数据系统从单节点变成分布式配置则可能引入许多额外复杂度。因此，应该尽量将数据库放在单个节点上。

### 可维护性

三个设计原则：

1. 操作性（Operability）便于运维团队保持系统平稳运行。
    1. 方法：尽量自动化；
2. 简单性（Simplicity）从系统中消除尽可能多的复杂度（complexity），使新工程师也能轻松理解系统。（注意这和用户接口的简单性不一样。）
    1. 方法：合理使用抽象，可以隐藏大量的实现细节，以消除额外的复杂度；
3. 可演化性（evolability）使工程师在未来能轻松地对系统进行更改，当需求变化时为新应用场景做适配。
    1. 方法：简单易懂的系统通常比复杂系统更容易修改；

## 数据模型

数据模型基本思想：每层都通过提供一个简洁的数据模型来隐藏下层的复杂性。

### 关系模型
数据被组织成关系（SQL中称作表），其中每个关系是元组（SQL中称作行）的无序集合。

如这个「简历」场景：
![简历](./fig-03.webp)
其中存在三种关系型模型：
- 一对多：如positions、education；一个user对应多个position和eduction；
- 多对一：organization （用户所在的公司）和school_name （用户所在的学校）都是字符串。若每个组织、学校或大学都可以拥有自己的网页（logo 、新闻发布源等）。每个简历都可以链接到相关组织和学校，包括他们的logo和其他信息；多个user可能对应同一个组织；
- 多对多：一个用户可以推荐其他用户。推荐显示在被推荐者的简历上，并附上推荐人的姓名和照片。如果推荐人更新了他们的片， 他们所写的任何推荐都需要显示新照片；一个推荐者可以推荐多个user，同时多个推荐者也可推荐同一个user；

在关系数据库中，查询优化器自动决定查询的哪些部分以哪个顺序执行，以及使用哪些索引。这些选择实际上是“访问路径”，但最大的区别在于它们是由查询优化器自动生成的，不需要程序猿考虑。

### 文档模型

### 图数据模型
对于多对多的关系，关系模型只是可以胜任，图数据模型对这种关系支持的最好。

一个图又两种对象组成：
1. 顶点；
2. 边；

图数据结构示例：
![图结构示例](./fig-04.webp)

在属性图模型中，每个「顶点（vertex）」包括：
- 唯一的标识符
- 一组 出边（outgoing edges）
- 一组 入边（ingoing edges）
- 一组属性（键值对）

每条「边（edge）」包括：
- 唯一标识符
- 边的起点/尾部顶点（tail vertex）
- 边的终点/头部顶点（head vertex）
- 描述两个顶点之间关系类型的标签
- 一组属性（键值对）

使用关系模式来表示属性图：
```sql
CREATE TABLE vertices (
  vertex_id  INTEGER PRIMARY KEY,
  properties JSON
);

CREATE TABLE edges (
  edge_id     INTEGER PRIMARY KEY,
  tail_vertex INTEGER REFERENCES vertices (vertex_id),
  head_vertex INTEGER REFERENCES vertices (vertex_id),
  label       TEXT,
  properties  JSON
);

CREATE INDEX edges_tails ON edges (tail_vertex);
CREATE INDEX edges_heads ON edges (head_vertex);
```

关于这个模型的一些重要方面是：
1. 任何顶点都可以有一条边连接到任何其他顶点。没有模式限制哪种事物可不可以关联。
2. 给定任何顶点，可以高效地找到它的入边和出边，从而遍历图，即沿着一系列顶点的路径前后移动。（这就是为什么在tail_vertex和head_vertex列上都有索引的原因。）
3. 通过对不同类型的关系使用不同的标签，可以在一个图中存储几种不同的信息，同时仍然保持一个清晰的数据模型

### 对比

文档模型：
- 文档模型对一对多的关系更友好，可以一次直接将一对多的关系全部加载入内存—（如json），无需集联；
- 如果应用程序经常需要访问整个文档（例如，将其渲染至网页），那么存储局部性会带来性能优势。（局部性仅仅适用于同时需要文档绝大部分内容的情况）
- 更新文档时，通常需要整个重写。只有不改变文档大小的修改才可以容易地原地执行。（通常建议保持相对小的文档，并避免增加文档大小的写入）
- 文档模型是「读时模式」（数据结构是隐式的，只有在读取时才解释），「读时模式」变更字段很容易，只需修改应用层代码即可；

关系模型：
- 关系模型由于外键的存在，相较于文档模型，对多对一、多对多的关系支持更好；
- 关系模型是「写时模式」（数据结构是显式的，数据库确保写入时都必须遵循），「写时模式」变更字段速度比较慢，而且要求停运；

## 查询语言
查询语言分成两类：
- 命令式语言：告诉计算机以特定顺序执行某些操作；
- 声明式语言：只需指定所需的数据模式，结果需要满足什么条件，以及如何转换数据（如排序、分组、聚合），而不需要指明如何实现这一目标；

下面来看集中查询语言；
### Cypher查询语言
Cypher是一种用于属性图的声明式查询语言，最早为Neo4j 图形数据库而创建。

```sql
CREATE
(NAmerica:Location {name :’ North America ’, type: ' continent ’}),
(USA: Location {name: 'United States ’ , type :’ country ’}),
(Idaho:Location {name :’ Idaho', type :’ state' } ) ,
(Lucy:Person {name :’ Lucy ’ }),
(Idaho) -[ :WITHIN]-> (USA) -[:WITHIN] - > (NAmerica),
(Lucy) -[ :BORN _IN] -> (Idaho)
```
采用Cypher查询从美国移民到欧洲的人员名单：
```sql
MATCH
    (person) -[:BORN_IN]->  () -[:WITHIN*0..]-> (us:Location {name:'United States'}),
    (person) -[:LIVES_IN]-> () -[:WITHIN*0..]-> (eu:Location {name:'Europe'})
RETURN person.name
```

### SQL
sql大家比较熟悉了，这里不再赘述。

表定义：
```sql
CREATE TABLE vertices (
  vertex_id  INTEGER PRIMARY KEY,
  properties JSON
);

CREATE TABLE edges (
  edge_id     INTEGER PRIMARY KEY,
  tail_vertex INTEGER REFERENCES vertices (vertex_id),
  head_vertex INTEGER REFERENCES vertices (vertex_id),
  label       TEXT,
  properties  JSON
);

CREATE INDEX edges_tails ON edges (tail_vertex);
CREATE INDEX edges_heads ON edges (head_vertex);
```
查询从美国移民到欧洲的人员名单的sql：
```sql
WITH RECURSIVE
-- in usa is the set of vertex IDs of all locations within the United States
in_usa(vertex_id) AS (
SELECT vertex_id FROM vertices WHERE properties->> ’ name’=’United States’
UNION
SELECT edges.tail_vertex FROM edges 
JOIN in_usa ON edges.head_vertex = in_usa.vertex_id
WHERE edges.label = 'within'
-- in_europe is the set of vertex IDs of all locations within Europe
in_europe(vertex id) AS (
SELECT vertex_id FROM vertices WHERE properties->> ' name '='Europe'
UNION
SELECT edges.tail_vertex FROM edges
JOIN in_europe ON edges.head vertex = in_europe.vertex id
WHERE edges.label = 'within'
-- born_in_usa is the set of vertex IDs of all people born in the US
born_in_usa(vertex_id) AS （
SELECT edges.tail_vertex FROM edges
JOIN in_usa ON edges.head_vertex = in_usa.vertex_id
WHERE edges.label = 'born_in'
-- lives_in_europe is the set o于vertex IDs of all people living in Europe
lives_in_europe(vertex_id) AS ( 
    SELECT edges.tail_vertex FROM edges
    JOIN in_europe ON edge s.head vertex = i n_europe.vertex_id
    WHERE edges.label = 'lives_in'
)
SELECT vertices.properties - >> 'name '
FROM vertices
-- join to find t hose people who were both born in the US *a nd* live i n Europe
JOIN born in usa ON vertices.vertex id = born_in_usa.vertex id
JOIN lives_in_europe ON vertices.vertex_id = lives_in_europe.vertex_id;
```
如果相同的查询可以用一种查询语言写4行代码完成，而另一种查询语言则需要29行代码，这足以说明不同的数据模型适用于不同的场景。因此，选择适合应用程序的数据模型非常重要。

### 三元组存储
- 在三元组存储中，所有信息都以非常简单的三部分表示形式存储（主语，谓语，宾语）。例如，三元组 (吉姆, 喜欢 ,香蕉) 中，吉姆 是主语，喜欢 是谓语（动词），香蕉 是对象。
- 三元组的主语相当于图中的一个顶点。而宾语是下面两者之一：
  1. 原始数据类型中的值，例如字符串或数字。在这种情况下，三元组的谓语和宾语相当于主语顶点上的属性的键和值。例如，(lucy, age, 33)就像属性{“age”：33}的顶点lucy。
   2. 图中的另一个顶点。在这种情况下，谓语是图中的一条边，主语是其尾部顶点，而宾语是其头部顶点。例如，在(lucy, marriedTo, alain)中主语和宾语lucy和alain都是顶点，并且谓语marriedTo是连接他们的边的标签。
- 当主语一样的时候，可以进行省略写法
```sql
@prefix : <urn:example:>.
_:lucy      a :Person;   :name "Lucy";          :bornIn _:idaho.
_:idaho     a :Location; :name "Idaho";         :type "state";   :within _:usa
_:usa       a :Loaction; :name "United States"; :type "country"; :within _:namerica.
_:namerica  a :Location; :name "North America"; :type "continent".
```

### SPARQL
SPARQL是一种采用RDF数据模型的三元存储查询模型，与Cypher十分相似，如查询从美国移民到欧洲的人员：
```sql
PREFIX : <urn:example:>
SELECT ?personName WHERE {
  ?person :name ?personName.
  ?person :bornIn  / :within* / :name "United States".
  ?person :livesIn / :within* / :name "Europe".
}
```

## 数据存储与检索

### 索引
为了高效查找数据库中特定键的值，我们需要一个数据结构：索引。

#### 哈希索引

#### SSTable和LSM-Tree
基于合并和压缩排序文件原理的存储引擎通常都被称为LSM存储引擎。
![LSM-Tree架构](./fig-05.webp)

其中，
- wal：智能在尾部追加写入的记录日志结构文件，用来当系统崩溃重启是重放操作，使MemTable和Immutable Memtable中未持久化道磁盘中的数据不会丢失；
- MemTbale：通常是一个跳表组织的有序数据结构；
- SSTable：一般由一组数据block和一组元数据block组成，元数据block存储了SSTable的描述信息，数据block存储真实数据；

##### 数据写入过程
LSM Tree写入数据时，先写一条记录到WAL中，然后将数据写入内存中的MemTable中，这样写入操作就完成了。

写MemTable时，写入新的数据，与修改现有数据的部分字段以及修改现有数据的所有字段，写入操作过程几乎是一样的，都是把传入的数据（合并）写入到MemTable中。删除数据时，则是在MemTable中写入一条删除标记。当MemTable的大小达到设定的大小（典型值是64KB）时，LSM Tree会把当前MemTable冻结为一个不可修改的Immutable MemTable，然后创建一个新的MemTable供新的数据写入。同时，LSM Tree后台线程负责将Immutable MemTable flush到磁盘中，将数据持久化。已经flush到磁盘中的Immutable MemTable对应的WAL就可以从磁盘中删除了。
##### 数据查找过程

按新到老的顺序查找SSTable，直到在某个（或某些个）SSTable中查找到了所需的数据，或者最老的SSTable查找完也没有找到需要的数据。具体查找顺序为：先在内存MemTable中查找，然后在内存中的Immutable MemTable中查找，然后在level 0 SSTable中查找，最后在level N SSTable中查找。

查找某个具体的SSTable时，一般先把SSTable的元数据block读到内存中，根据BloomFilter可以快速确定数据在当前SSTable中是否存在，如果存在，则采用二分法确定数据在哪个数据block，然后将相应数据block读到内存中进行精确查找。

注意这里会有「空间放大」的问题，即一个key可能同时在系统中有多个数据版本；
注意这里会有「读放大」的问题，若查找一个不存在的key，会读取全部的SSTable，可以使用布隆过滤器防止读放大的发生；

##### SSTable合并
SSTable合并分为minor compaction和major compaction：
- minor compaction是指将内存中的Immutable MemTable内容flush到磁盘中形成SSTable时进行的数据处理过程
- major compaction则是指相邻的两级level将数字小level（如level 0）的SSTable合并入数字大level（如level 1）的SSTable中的过程。

###### 触发SSTable合并的时机
- leveled compaction：为每层level的SSTable数据总大小设置一个阈值，level数越大，阈值设置的也越大，比如level0阈值为10MB、level1阈值设置为100MB、level2阈值设置为1000MB。当某level层的数据总量大小超过设置的阈值时，则选取一个SSTable合并入高一级level层的一个或多个SSTable中
![leveled_compaction](./fig-06.webp)

- tiered compaction：当某level层的SSTable数量达到设定的阈值时，则将该层的多个SSTable合并为一个新的SSTable，并放入高一层level中。
![tiered_compaction](./fig-07.webp)

#### B-Tree

##### 数据写入过程

1. 定位插入位置：
从B-Tree的根节点开始，根据关键字的大小关系，逐级向下查找合适的叶子节点进行插入。
在叶子节点中，通过比较关键字的大小，找到关键字应该插入的位置。
2. 插入关键字：
如果叶子节点有足够的空间（未达到最大关键字数限制），则直接将关键字插入到对应的位置，并调整节点的关键字和指针顺序。
如果叶子节点已满（达到最大关键字数限制），则需要进行节点分裂。
   - 节点分裂：
   将叶子节点中的关键字和指针一分为二，中间的关键字（或中间两个关键字的平均值）提升到父节点中，作为新分裂出的两个节点的分隔关键字。
   如果父节点也满了，则需要进行递归的节点分裂，直到找到一个未满的节点或到达根节点。
   如果分裂到达根节点，并且根节点也满了，则需要创建一个新的根节点，并将原根节点的关键字和指针一分为二，分别作为新根节点的左右子节点。
3. 更新索引信息：
在插入关键字和分裂节点的过程中，需要更新相关节点的指针信息，确保索引结构的正确性。

#### 对比
LSM-Tree写入更快，B-Tree读取更快。

### 事务处理与分析处理

| 属性         | 事务处理系统(OLTP)             | 分析系统(OLAP)             |
| ------------ | ------------------------------ | -------------------------- |
| 主要读特征   | 基于健，每次查询返回少量的记录 | 对大量记录进行汇总         |
| 主要写特征   | 随机访问，低延迟写入用户的输入 | 批量导入(ETL)或事件流      |
| 典型实用场景 | 终端用户，通过网络应用程序     | 内部分析师，为决策提供支持 |
| 数据表征     | 最新的数据状态(当前时间点)     | 随时间而变化的所有事件历史 |
| 数据规模     | GB到TB                         | TB到PB                     |
| 瓶颈         | 磁盘寻道时间                   | 磁盘带宽                   |

OLTP系统和OLAP系统的关系如下图所示：
![数据仓库和ETL](./fig-08.webp)

星型分析模式
![星型分析模式](./fig-09.webp)

模式的中心是一张事实表，事实表的每一行表示在特定事件发生的事件，事实表中的列是属性，可能会引用其他表的外键，称为维度表，维度通常代表事件的who、what、where、when、how、why。

### 列式存储
面向列的存储布局依赖一组列文件，每个文件以相同顺序保存着数据行。因此，如果需要重新组装整行，可以从每个单独的列文件中获取第23个条目，并将它们放在一起构成表的第23行。

同时，面向列的存储也很方便压缩：
![压缩位图](./fig-10.webp)

## 数据编码与演化

### 二进制编码
#### Thrift
```thrift
struct Person {
  1: required string userName,
  2: optional i64  favoriteNumber,
  3: optional list<string> interests
}
```
thrift有两种编解码方式：
1. binary；
2. compact；

![thrift_binary](./fig-11.webp)

![thrift_compact](./fig-12.webp)

#### Protocol Buffers

```protobuf
message Person {
  required string userName  = 1;
  optional i64  favoriteNumber = 2;
  optional list<string> interests = 3;
}
```
![protobuf](./fig-13.webp)

注意，新增字段时，为了向后兼容要新增「optional」类型的字段，由于thrift和protobuf是按照field tag进行编解码的，对字段顺序有要求，新增字段需要在后面追加，同时只能删除「optional」类型的字段；
修改字段类型时可能会有截断或丢失精度的风险。

#### Avro

![avro](./fig-14.webp)

这种方式没有使用过，暂时搁置，后续使用后再来完善这一小节。

### 数据流模式

#### 基于数据库的数据流
一个进程写入编码数据，另一个进程在将来某个时刻再次读取该数据。

当旧版本的应用程序更新新版本的程序所写入的数据时，需要小心，否则可能会丢失数据（如服务在滚动升级时）
![基于数据库的数据流](./fig-15.webp)
#### 基于服务的数据流 REST/RPC
一个进程通过网络向另一个进程发送请求，并期望尽快得到响应。

REST
- REST不是一个协议，而是一个基于HTTP原则的设计哲学。
- 它强调简单的数据格式，使用URL来标识资源，并使用HTTP功能进行缓存控制，身份验证和内容类型协商。
- 与SOAP相比，REST已经越来越受欢迎，至少在跨组织服务集成的背景下，并经常与微服务相关。
- 根据REST原则设计的API称为RESTful。

RPC

RPC模型试图向远程网络服务发出请求，看起来与在同一进程中调用编程语言中的函数或方法相同

#### 基于消息传递的数据流
节点之间通过互相发送消息进行通信，如mq，优点如下：
- 如果收件人不可用或过载，可以充当缓冲区，从而提高系统的可靠性。
- 它可以自动将消息重新发送到已经崩溃的进程，从而防止消息丢失。
- 避免发件人需要知道收件人的IP地址和端口号（这在虚拟机经常出入的云部署中特别有用）。
- 它允许将一条消息发送给多个收件人。
- 将发件人与收件人逻辑分离（发件人只是发布邮件，不关心使用者）

***
 <strong>分布式数据系统</strong>

## 数据复制

### 主节点和从节点

#### 主从复制
主从复制工作原理：
1. 副本之一被指定为领导者（leader，也被称作主库）
   - 客户端写数据时，要把请求发送给领导者；
   - 领导者把新输入写入本地存储。
2. 其他副本被称为追随者（followers，也被称作只读副本、从库、热备）
   - 每当领导者将新数据写入本地存储时，他会把数据变更发送给所有的追随者，通过复制日志或变更流的方式同步数据。
   - 每个追随者从领导者拉取日志，并相应更新其本地数据库副本，方法是按照领导者处理的相同顺序应用所有写入。
3. 当客户想要从数据库中读取数据时，它可以向领导者或追随者查询。 但只有领导者才能接受写操作（从客户端的角度来看从库都是只读的）

![主从复制](./fig-16.webp)

再来看下同步复制与异步复制：
![同步复制与异步复制](./fig-17.webp)
其中follower 1是同步复制，follower 2是异步复制。

同步复制：
- 优点：从库保证和主库一致的最新数据副本
- 缺点：如果从库没有响应（如已崩溃、网络故障），主库就无法处理写入操作。主库必须阻止所有的写入，等待副本再次可用。

半同步：通常使用一个从库与主库是同步的，而其他从库是异步的。这保证了至少两个节点拥有最新的数据副本。

1. 在某个时刻获取主库的一致性快照（如果可能），而不必锁定整个数据库。大多数数据库都具有这个功能，因为它是备份必需的。对于某些场景，可能需要第三方工具，例如MySQL的innobackupex 。
2. 将快照复制到新的从库节点。
3. 从库连接到主库，并拉取快照之后发生的所有数据变更。这要求快照与主库复制日志中的位置精确关联。该位置有不同的名称：例如，PostgreSQL将其称为 日志序列号（log sequence number, LSN），MySQL将其称为 二进制日志坐标（binlog coordinates）。
4. 当从库处理完快照之后积压的数据变更，我们说它 赶上（caught up） 了主库。现在它可以继续处理主库产生的数据变化了。

#### 节点失效
节点失效分成主节点失效和从节点失效两种情况，分别进行讨论；
1. 从节点失效（追赶式恢复）

    从节点下线重启后，只需要根据其副本的复制日志，知道其下线前消费的最后一笔事务，连接到主节点后请求自最后一笔事务后的的数据变更即可，在收到这些数据日志后，将其应用到本地来追赶主节点；

2. 主节点失效（节点切换）

    主节点故障的处理比较棘手，大致分成以下几步：

    1. 确认主节点失效：一般通过心跳机制判断节点是否下线；
    2. 选举新的主节点：可以通过选（超过多数的节点达成共识）举的方式选举新的主节点，或通过控制节点来指定新的主节点；
    3. 重新配置系统，使新主节点生效：客户端需要将新的写请求发送到新的主节点，同时，原来的主节点重新上线需要将其进行降级成从节点；

    主节点的掉线可能引发以下问题：
    
    1. 如何设置心跳的合适超时时间来检测节点失效？超时时间过短可能会导致不必要的主节点频繁切换，超时时间设置的过长会导致总体的恢复时间过长；
    2. 脑裂现象；可能出现两个节点都认为自己是主节点的情况，两个节点都接受写请求，并且没有特别好的解决办法，一般强制一个节点下线来解决，但可能出现两个节点都被关闭的情况；
    3. 若使用异步复制，新的主节点并未收到原主节点的全部数据，在选举中之后，原主节点很快又重新上线并加入到集群，由于此时原主节点并未意识到角色变化，可能继续同步其他节点，此时新的主节点可能会收到冲突的写请求，常见的解决方案是，原主节点并未完成复制的写请求直接丢弃，但这可能会影响数据更新持久化；

#### 复制日志的实现

##### 基于语句复制
主节点记录执行的每个写请求，并将其操作语句作为日志传给从节点，在从节点看来这些请求就和来自客户端一致，如mysql中将所有的insert、update、delete语句全部传给从节点；
但是，若语句中存在一些对顺序性要求较高或使用非确定性函数（如NOW函数）的语句产生问题；

##### 基于预写日志（WAL）传输

无论是日志结构存储引擎（如LSM-Tree），还是覆盖写磁盘的B-Tree结构，每次修改前都会预先写入日志，从节点可以订阅WAL日志，建立和主节点内容完全相同的数据副本；

##### 基于行的逻辑日志复制

也可以复制和存储使用不同的日志格式，这样复制和存储逻辑剥离，这种日志称作逻辑日志，mysql中的binlog就使用了这种方式；

关系数据库的逻辑日志是指一些列记录来描述数据表行级别的写请求：
- 行插入：日志记录所有相关列的新值；
- 行删除：日志记录删除行的唯一标识；
- 行更新：日志记录更新行的唯一标识和所有列的新值；

##### 基于触发器的复制

上面的各种方式都是数据层来实现，但在一些要求高灵活度的场景，如指定数据复制范围，这时就需要将控制权交给应用层，许多关系型数据库都支持「触发器」和「存储过程」；

「触发器」支持注册应用层代码，当数据库发生数据更改时自动执行自定义代码，要注意，基于「触发器」的复制要比其他方式的开销更高，也更容易出错，需要慎重使用；

### 复制滞后问题
对于主从结构，通过扩展从节点数量，使系统有更高的吞吐量，主节点负责写，从节点负责读，从节点越多系统能抗住的读请求也就更多；为了满足更高的吞吐量只能使用异步复制，这时就可能出现从节点和主节点数据不一致，但这种“不一致”只是一种暂时状态，如果停止写数据库，经过一段时间后从节点最终会追赶上主节点，这就是「最终一致性」；

这里讨论三种复制滞后可能出现的问题；

#### 读自己的写
![读自己的写](image.png)
上图中，用户写入一条数据后立即查询，写请求打到主节点，但读请求打到了一个并未同步完成完成的从节点上，看起来像是刚刚提交的数据丢失了，这时需要保证「写后读一致性」；

若用户访问可能会被修改的内容，在主节点读，否则在从节点读；
跟踪最近更新的时间，若在更新后的一分钟内则在主节点读，并监控从节点的复制滞后程度，避免从那些滞后时间超过1分钟的从节点读取

#### 单调读

![单调读](image-1.png)

#### 前缀一致读

![前缀一致读](image-2.png)

