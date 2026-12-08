---
title: "消息队列对比"
date: 2023-07-30
summary: "Kafka、RocketMQ、RabbitMQ、Pulsar 的优缺点与适用场景对比。"
tags: ["消息队列", "Kafka"]
draft: false
---

## 几种MQ的优缺点对比：
<table style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:873px;" width="873px"><colgroup><col style="width: 85px;"/><col style="width: 270px;"/><col style="width: 259px;"/><col style="width: 259px;"/></colgroup><tbody><tr><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>
</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>优点</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>缺点</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>使用场景</div></td></tr><tr><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>Kafka</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">

*   <div>高吞吐量、低时延；</div>
*   <div>支持热扩展；</div>
*   <div>持久性、可靠性；</div>
*   <div>一个数据多个副本，少数机器宕机，不丢失数据；</div>
*   <div>支持数千个客户端同时读写；</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">

*   <div>同一分区有序，不能保证全局有序；</div>
*   <div>消息顺序是按照写入时的顺序，不支持延时消息；</div>
*   <div>可能会重复消费；（offset未提交）；</div>
*   <div>rebalance过程中所有消费实例都会停止工作；</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="color: rgb(0, 253, 255);"><span style="font-weight: bold;">日志收集</span></span>：大量的日志消息先写入kafka，数据服务通过消费kafka消息将数据落地；</span></span></div><div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">消息系统</span>：解耦生产者和消费者、缓存消息等；</span></span></div><div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="color: rgb(0, 253, 255);"><span style="font-weight: bold;">用户活动跟踪</span></span>：kafka经常被用来记录web用户或者app用户的各种活动，如浏览网页、搜索、点击等活动，这些活动信息被各个服务器发布到kafka的topic中，然后消费者通过订阅这些topic来做实时的监控分析，亦可保存到数据库；</span></span></div><div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="color: rgb(0, 253, 255);"><span style="font-weight: bold;">运营指标</span></span>：记录运营、监控数据，包括收集各种分布式应用的数据，生产各种操作的集中反馈，比如报警和报告；</span></span></div><div><span style="font-size: 13px;"><span style="font-family: PingFang SC;"><span style="color: rgb(0, 253, 255);"><span style="font-weight: bold;">流式处理</span></span>：比如</span><span style="font-family: Helvetica Neue;">spark streaming</span></span></div></td></tr><tr><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>RabbitMQ</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">

*   <div>基于AMQP协议；</div>
*   <div>健壮、稳定、易用；</div>
*   <div>社区活跃，文档完善；</div>
*   <div>支持定时消息；</div>
*   <div>可插入身份验证；</div>
*   <div>支持根据消息标识查询消息，也支持根据消息内容查询消息；</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">

*   <div>不利于二次开发和维护；</div>
*   <div>学习和维护成本高；</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>
</div></td></tr><tr><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>Pulsar</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">

*   <div>灵活扩容；</div>
*   <div>无缝故障恢复；</div>
*   <div>支持延时消息；</div>
*   <div>内置的复制功能，用于跨地域复制；</div>
*   <div>支持两种消费模式：流（独享模式）、队列（共享模式）</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>
</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>
</div></td></tr><tr><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><div>RocketMQ</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">

*   <div><span style="font-size: 14px;"><span style="font-family: Helvetica Neue;">支持发布/订阅（Pub/Sub）和点对点（P2P）消息模型；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: Helvetica Neue;">顺序队列：在一个队列中可靠的先进先出（FIFO）和严格的顺序传递；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: Helvetica Neue;">支持拉（pull）和推（push）两种消息模式；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: Helvetica Neue;">单一队列百万消息的堆积能力；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: Helvetica Neue;">支持多种消息协议，如 JMS、MQTT 等；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: Helvetica Neue;">分布式横向扩展架构</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: Helvetica Neue;">满足至少一次消息传递语义；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: Helvetica Neue;">提供丰富的Dashboard，包含配置、指标和监控等；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">支持的客户端，目前是</span><span style="font-family: Helvetica Neue;">java</span><span style="font-family: PingFang SC;">、</span><span style="font-family: Helvetica Neue;">c++</span><span style="font-family: PingFang SC;">及</span><span style="font-family: Helvetica Neue;">golang</span></span></div><div>
</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">

*   <div>社区活跃度一般；</div>
*   <div>延时消息：开源版不支持任意时间精度，仅支持特定的level；</div></td><td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">

*   <div>为金融互联网而生，对于可靠度要求很高的场景；</div></td></tr></tbody></table><div>
</div>

## Kafka：
![](./fig-01.webp)<div>概念：</div>

*   <div>Topic：抽象的虚拟概念，一个集群可以有多个topic，一个生产者将一条消息发送到一个topic，一个消费者订阅一个topic拉取消息；</div>
*   <div>broker：<span style="font-size: 14px;">一个Kafka集群有多个broker，<span style="font-family: Helvetica Neue, Helvetica, sans-serif;"><span style="color: rgba(0, 0, 0, 0.75);">一个Topic有N个Partition，一个集群有N个Broker，那么每个Broker都会存储一个这个Topic的Partition。如果某topic有N个partition，集群有(N+M)个broker，那么其中有N个broker存储该topic的一个partition，剩下的M个broker不存储该topic的partition数据。如果某topic有N个partition，集群中broker数目少于N个，那么一个broker存储该topic的一个或多个partition；</span></span></span></div>
*   <div>producer：消息生产者，指定消息发送的topic，一般写入的消息通过轮询将消息写入各partition，也可以设定消息key值将消息吸入固定分区；（写入分区越均匀Kafka性能越好）</div>
*   <div>consumer：消息消费者；</div>
*   <div>partition：物理概念，一个topic对应一个或多个partition，同一个partition内的消息是有序的；</div>
*   <div>replication：一个partition有多个replication副本，每个broker存储成百上千个不同主题和分区的副本，存储内容分成两种：master副本和follower副本，所有内容的写入和消费都会经过master，follower不处理客户端请求，只同步master内容进行复制，master死掉后从follower中选取新的mater；</div>
*   <div>offset：偏移量是一种元数据，是不断递增的整数。在消息写入时Kafka会把它添加到消息里。在分区内偏移量是唯一的。消费过程中会把最后读取的偏移量存储在Kafka中，消费者关闭便宜量不丢失，重启继续消费。</div><div>
</div><div>
</div>

## RabbitMQ：
![](./fig-02.webp)<div>
</div>

*   <div>producer：消息生产者；</div>
*   <div>broker：接受客户端链接实体，实现AMQP消息队列和路由功能；</div>
*   <div>connection：客户端和集群的tcp连接；</div>
*   <div>channel：客户端与broker之间的信息交换不能直接走tcp，需要使用channel；</div>
*   <div>exchange：解析客户端发送的消息，将其转发到消息队列，根据不同的exchange type决定路由规则（direct、fanout、topic）；</div>
*   <div>message queue：消息队列；</div>
*   <div>message：消息由header和body组成，body是消息实体，header是生产者添加的各种属性，包含message是否持久化、哪个message queue接收、优先级；</div>
*   <div>virtual host：虚拟概念，权限控制的最小单位，一个virtual host中包含多个exchange和queue；</div>
*   <div>consumer：消息消费者；</div>
*   <div>binding：连接exchange和message queue。服务器运行时，会生产一张路由表，记录着MessageQueue的条件和BindingKey值。exchange收到消息后，会解析消息的header获取RoutingKey，根据路由表和exchangeType将消息发送到对应的MessageQueue；</div><div>ExchangeType：</div><div>direct：</div><img src="./fig-03.webp" alt="">

*   <div>只有RoutingKey和BindingKey完全匹配的时候，消息队列才可以获取消息；</div>
*   <div>Broker<span style="font-size: 13px;"><span style="font-family: PingFang SC;">默认提供一个</span></span>Exchange<span style="font-size: 13px;"><span style="font-family: PingFang SC;">，类型是</span></span>Direct<span style="font-size: 13px;"><span style="font-family: PingFang SC;">名字是空字符串，绑定到所有的</span></span>Queue<span style="font-size: 13px;"><span style="font-family: PingFang SC;">（这里通过</span></span>Queue<span style="font-size: 13px;"><span style="font-family: PingFang SC;">名字来区分）；</span></span></div><div>Fanout：</div>

![](./fig-04.webp)

*   <div>将消息转发到所有路由；</div><div>Topic：</div>

![](./fig-05.webp)

*   <div>RoutingKey为一个句点号“. ”分隔的字符串（将被句点号“. ”分隔开的每一段独立的字符串称为一个单词），如“quick.orange.rabbit”。BindingKey与RoutingKey一样；</div>
*   <div>Bindingkey<span style="font-size: 13px;"><span style="font-family: PingFang SC;">中的两个特殊字符</span></span>"#"<span style="font-size: 13px;"><span style="font-family: PingFang SC;">和“”用于模糊匹配，“</span></span>_#_<span style="font-size: 13px;"><span style="font-family: PingFang SC;">”用于匹配多个单次，“”用来匹配单个单词（包含零个）；</span></span></div><div>
</div>

## <span style="font-family: PingFang SC;">Pulsar：（暂未理解）</span>
![](./fig-06.webp)<div>
</div>

![](./fig-07.webp)

*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">Property</span>：代表租户，每个property都可以代表一个团队、一个功能、一个产品线。一个property可包含多个namesapce，多租户是一种资源隔离手段，可以提高资源利用率；</span></span></div>
*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">Namespace</span>：Pulsar的基本管理单元，在namaspace级别可设置权限、消息TTL、Retention 策略等。一个namaspace里的所有topic都继承相同的设置。命名空间分为两种：本地命名空间，只在集群内可见、全局命名空间对多个集群可见集群命名空间；</span></span></div>
*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">Producer</span>：数据生产方，负责创建消息并将消息投递到 Pulsar 中；</span></span></div>
*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">Consumer</span>：数据消费方，连接到 Pulsar接收消息并进行相应的处理；</span></span></div>
*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">Broker</span>：无状态Proxy服务，负责接收消息、传递消息、集群负载均衡等操作，它对 client 屏蔽了服务端读写流程的复杂性，是保证数据一致性与数据负载均衡的重要角色。Broker 不会持久化保存元数据。可以扩容但不能缩容；</span></span></div>
*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">BookKeeper</span>：有状态，负责持久化存储消息。当集群扩容时，Pulsar会在新增BookKeeper和Segment（即 Bookeeper 的 Ledger），不需要像kafka一样在扩容时进行Rebalance。扩容结果是 Fragments跨多个Bookies以带状分布，同一个Ledger的Fragments 分布在多个Bookie上，导致读取和写入会在多个 Bookies 之间跳跃；</span></span></div>
*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">ZooKeeper</span>：存储 Pulsar 、 BookKeeper 的元数据，集群配置等信息，负责集群间的协调、服务发现等；</span></span></div>
*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">Topic</span>：用作从producer到consumer传输消息。Pulsar在Topic级别拥有一个leader Broker，称之为拥有 Topic 的所有权，针对该 Topic 所有的 R/W 都经过该 Broker 完成。Topic的 Ledger 和 Fragment 之间映射关系等元数据存储在 Zookeeper 中，Pulsar Broker 需要实时跟踪这些关系进行读写流程；</span></span></div>
*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">Ledger</span>：即Segment，Pulsar底层数据以Ledger的形式存储在BookKeeper上。是Pulsar删除的最小单位；</span></span></div>
*   <div><span style="font-size: 13px;"><span style="font-family: Helvetica Neue;"><span style="font-weight: bold;">Fragment</span> </span><span style="font-family: PingFang SC;">：每个</span><span style="font-family: Helvetica Neue;"> Ledger </span><span style="font-family: PingFang SC;">由若干</span><span style="font-family: Helvetica Neue;"> Fragment </span><span style="font-family: PingFang SC;">组成。</span></span></div><div>
</div><div>
</div>

## <span style="font-family: PingFang SC;">RocketMQ：</span>
![](./fig-08.webp)

*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">NameServer：负责对元数据的管理，包括Topic1和路由信息，每个Nameserver没有通信；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">Broker：存储消息，以Topic为维度轻量级的队列；转发消息，单个Broker节点与所有的NameServer节点保持长链接及心跳，会定时将Topic信息注册到NameServer；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">Topic：</span><span style="font-family: Helvetica Neue, Helvetica, sans-serif;"><span style="color: rgba(0, 0, 0, 0.75);">一个Topic可以有0个、1个、多个生产者向其发送消息，一个生产者也可以同时向不同的Topic发送消息。一个Topic也可以被0个、1个、多个消费者订阅；</span></span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">Group：</span><span style="font-family: Helvetica Neue, Helvetica, sans-serif;"><span style="color: rgba(0, 0, 0, 0.75);">一个组可以订阅多个Topic，ProducerGroup、ConsumerGroup分别是一类生产者和一类消费者；</span></span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">Tag：</span><span style="font-family: Helvetica Neue, Helvetica, sans-serif;"><span style="color: rgba(0, 0, 0, 0.75);">消息二级类型，可以为用户提供额外的灵活度，一条消息可以没有tag；</span></span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">MessageQueue：</span><span style="font-family: Helvetica Neue, Helvetica, sans-serif;"><span style="color: rgba(0, 0, 0, 0.75);">消息的物理管理单位，一个Topic可以有多个Queue，Queue的引入实现了水平扩展的能力；</span></span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">Offset：</span><span style="font-family: Helvetica Neue, Helvetica, sans-serif;"><span style="color: rgba(0, 0, 0, 0.75);">通过Offset访问存储单元，RocketMQ中所有消息都是持久化的，且存储单元定长。Offset为Java Long类型，理论上100年内不会溢出，所以认为Message Queue是无限长的数据，Offset是下标；</span></span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">Producer：消息生产者；</span></span></div>
*   <div><span style="font-size: 14px;"><span style="font-family: PingFang SC;">Consumer：支持push和pull两种消费模式，支持集群消费和广播消费；</span></span></div>