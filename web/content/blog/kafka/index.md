---
title: "Kafka"
date: 2023-05-16
summary: "Kafka 学习笔记：生产者与消费者、主题与分区、日志存储与索引、时间轮与控制器、事务与可靠性（LEO / HW）。"
tags: ["Kafka", "消息队列"]
draft: false
---

<h2>基本概念</h2>
<h4>功能：</h4>
<ol>
<li>
<div>消息系统：系统解耦、冗余存储、流量削峰、缓冲、异步通信、扩展性、可恢复性，消息顺行保障及回溯消费；</div>
</li>
<li>
<div>存储系统：消息持久化磁盘，降低数据丢失风险；</div>
</li>
<li>
<div>流式处理平台：为每个流行的流式处理框架提供可靠的数据来源，提供玩这个的流式处理类库；</div>
</li>
</ol>
<div><br /></div>
<h4>基本概念：</h4><img src="./fig-01.webp" height="1532" width="1845" />
<ul>
<li>
<div>Topic：抽象的虚拟概念，一个集群可以有多个topic，一个生产者将一条消息发送到一个topic，一个消费者订阅一个topic拉取消息；</div>
</li>
<li>
<div>broker：<span style="font-size: 14px;">一个Kafka集群有多个broker，<span
                        style="font-family: Helvetica Neue, Helvetica, sans-serif;"><span
                            style="color: rgba(0, 0, 0, 0.75);">一个Topic有N个Partition，一个集群有N个Broker，那么每个Broker都会存储一个这个Topic的Partition。如果某topic有N个partition，集群有(N+M)个broker，那么其中有N个broker存储该topic的一个partition，剩下的M个broker不存储该topic的partition数据。如果某topic有N个partition，集群中broker数目少于N个，那么一个broker存储该topic的一个或多个partition；</span></span></span>
</div>
</li>
<li>
<div>producer：消息生产者，指定消息发送的topic，一般写入的消息通过轮询将消息写入各partition，也可以设定消息key值将消息吸入固定分区；（写入分区越均匀Kafka性能越好）</div>
</li>
<li>
<div>consumer：消息消费者；</div>
</li>
<li>
<div>partition：物理概念，一个topic对应一个或多个partition，同一个partition内的消息是有序的；</div>
</li>
<li>
<div>
                replication：一个partition有多个replication副本，每个broker存储成百上千个不同主题和分区的副本，存储内容分成两种：master副本和follower副本，所有内容的写入和消费都会经过master，follower不处理客户端请求，只同步master内容进行复制，master死掉后从follower中选取新的mater；
</div>
</li>
<li>
<div>offset：偏移量是一种元数据，是不断递增的整数。在消息写入时Kafka会把它添加到消息里。在分区内偏移量是唯一的。消费过程中会把最后读取的偏移量存储在Kafka中，消费者关闭便宜量不丢失，重启继续消费。
</div>
</li>
</ul>
<div>tips：</div>
<ol>
<li>
<div>kafka保证分区内有序，而不是主题有序；</div>
</li>
<li>
<div>一个topic可以横跨多个broker；</div>
</li>
<li>
<div>每一条消息发送到broker前，会根据分区选择存储到哪个具体的分区；</div>
</li>
</ol><img src="./fig-02.webp" height="600" width="922" />
<div><br /></div>
<ul>
<li>
<div>AR：分区中所有副本；</div>
</li>
<li>
<div>ISR：所有与leader副本保持一定程度同步的副本；</div>
</li>
<li>
<div>OSR：与leader副本同步滞后过多的副本；</div>
</li>
</ul>
<div><br /></div>
<div>HW：high watermark</div>
<p>LEO：log end offset</p><img src="./fig-03.webp" height="394"
        width="916" />
<div>exp：</div>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:726px;"
        width="726px">
<colgroup>
<col style="width: 536px;" />
<col style="width: 190px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-04.webp" height="406" width="780" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-05.webp" height="748" width="1344" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-06.webp" height="243" width="462" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>此时只能消费到HW前的消息，即0～3</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-07.webp" height="744" width="1508" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><br /></div>
</td>
</tr>
</tbody>
</table>
<div><br /></div>
<h2>生产者</h2>
<h4>生产逻辑需要具备的步骤：</h4>
<ol>
<li>
<div>配置生产者客户端及创建相应的生产者实例；</div>
</li>
<li>
<div>构建待发送的消息；</div>
</li>
<li>
<div>发送消息；</div>
</li>
<li>
<div>关闭生产者实例；</div>
</li>
</ol>
<div><br /></div>
<div>生产者是线程安全的美可以在多线程的环境中复用；</div>
<div><br /></div>
<h4>生产者客户端参数配置：</h4>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:747px;"
        width="747px">
<colgroup>
<col style="width: 190px;" />
<col style="width: 190px;" />
<col style="width: 367px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>name</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>含义</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>用途</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>topic</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>主题</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>partition</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>分区</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>header</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消息头部</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>设定一些与应用相关的信息</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>key</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>键</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>指定消息的键，不仅是消息的附加信息，还可以用来计算分区好让消息发往特定的分区，有key的消息支持日志压缩</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>value</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>值</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消息体</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>timestamp</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>时间戳</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>CreateTime（消息创建时间）</div>
<div>LogAppendTime（消息追加到日志时间）</div>
</td>
</tr>
</tbody>
</table>
<div><br /></div>
<p>必须参数：</p>
<ul>
<li>
<p>bootstrap.servers：指定生产者客户端连接Kafka集群所需的broker地址清单（host1:port1
                host2:port2），并非需要所有的broker地址，生产者或从给定的broker里查找其他broker信息，一般建议给定两个地址，一个宕机了还可以使用另一个；</p>
</li>
<li>
<p>key.serializer、value.serializer：key和value需要序列化，使用该参数指定序列化操作的序列化器；</p>
</li>
<li>
<p>client-id：设定KafkaProducer对应的客户端id，默认是“”，若不设置，自动分配“producer-1”“producer-2”；</p>
</li>
</ul>
<p><br /></p>
<div><br /></div>
<h4>消息发送：</h4>
<div>必填项：topic、value</div>
<div>三种消息发送方式：发后即忘、同步、异步</div>
<div><br /></div>
<div>消息在通过send()发往broker的过程中，可能需要经过拦截器、序列化器、分区器；（若没有指定partition，则需要根据key计算partition的值）</div>
<div><br /></div>
<h4>分区器：</h4>
<ol>
<li>
<div>Key不为空的时候回采用MurmurHash2算法计算hash值，根据hash值计算分区号，相同key的消息会被写入相同分区；</div>
</li>
<li>
<div>key是null的时候，消息会以轮询的方式发往topic内的各个可用分区；</div>
</li>
</ol>
<div>可以根据需要自定义分区器；</div>
<div><br /></div>
<h4>拦截器：</h4>
<ul>
<li>
<div>生产者在消息序列化和计算分区前会调用生产者拦截器的onSend()方法对消息进行相应的定制化操作；</div>
</li>
<li>
<div>生产者在消息被应答之前或消息发送失败时调用生产者拦截器的onAcknowledgement()方法，优先于用户设定的Callback之前执行；</div>
</li>
<li>
<div>可以指定拦截器的执行顺序，形成一条拦截链，若其中一个拦截器执行失败，则下一个拦截器会接着从上一个执行成功的拦截器继续执行；</div>
</li>
</ul>
<div><br /></div>
<div><br /></div>
<h3>原理分析</h3><img src="./fig-08.webp" height="1290" width="1514" />
<div>RecordAccumulator：</div>
<div>
        缓存待发送的消息，缓存的大小通过参数buffer.memory配置，默认是32MB，为每个partition都维护一个双端队列，同时为了防止频繁的内存创建和释放，内部维护一个BufferPool，针对特定大小的ButeBuffer进行管理，这个特定大小通过参数batch.size设置，默认是16kb，ProducerBatch的大小与batch.size关系密切，新来一条消息先从双端队列尾部取出一个ProducerBatch，若剩余空间足够则直接写入，若不够则比较需要的空间是否小于batch.size，若小于申请batch.size大小的空间，后续复用，否则直接申请需要的大小，不可复用；
</div>
<div><br /></div>
<div>Sender：</div>
<div>Sender线程中缓存消息的封装转换如下</div>
<div>&lt;分区，Deque&lt;ProducerBatch&gt;&gt;</div>
<div>&lt;Node，List&lt;ProducerBatch&gt;&gt;</div>
<div>&lt;Node，Request&gt;</div>
<div>Map&lt;Nodeid，Deque&lt;Request&gt;&gt;</div>
<div><br /></div>
<div>元数据更新：</div>
<div>
        元数据指集群中有哪些topic，这些topic有哪些partition，每个partition都leader副本分配在那个节点上，follower副本分配在那些节点上，哪些副本在AR、ISR等集合中，集群中有哪些节点，控制器节点又是哪一个等信息；
</div>
<div>当客户端中没有需要使用的元数据信息时或超过metadata.max.age.ms时间没有更新元数据时（默认5min），集群会选择负载最低的节点进行元数据的更新；</div>
<div><br /></div>
<h3>重要的生产者参数</h3>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:686px;"
        width="686px">
<colgroup>
<col style="width: 122px;" />
<col style="width: 190px;" />
<col style="width: 374px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>name</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>功能</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>备注</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>acks</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>指定分区中必须要有多少副本收到这条消息</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<ul>
<li>
<div>acks=1，生产者发送消息后，只要分区的leader副本成功写入消息就会收到来自服务端的成功响应；</div>
</li>
<li>
<div>acks=0，生产者发送消息后不需要等待任何服务端的响应；</div>
</li>
<li>
<div>acks=-1或acks=all，生产者发送消息后，需要等待ISR中所有副本都成功写入消息后才能收到来自服务端的成功响应；</div>
</li>
</ul>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>max.request.size</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>限制生产者客户端能发送消息的最大值</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认1MB，不建议盲目增大该值，尤其是对Kafka整体脉络没有足够把控的时候；</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>retires&amp;retry.backoff.ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置生产者重试的次数</div>
<div>设定两次重试间的时间间隔</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认是0</div>
<div>默认是100</div>
<p>一般需要保证消息顺序的场合建议吧参数max.in.flight.request.per.connection设置成1，而不是那acks配置成0</p>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>compression.type</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>指定消息的压缩方式</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值是“none”，即不压缩</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>connectios.max.idle.ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>指定多久之后关闭限制的连接</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值是9min</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>linger.ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>指定生产者发送ProducerBatch之前等待更多消息加入ProducerBatch的时间</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值是0，增大这个参数会增加消息的延迟，同时能提升一定的吞吐量，类似TCp协议中的Nagle算法</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>receive.buffer.bytes</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>设置Socket接收消息缓冲区的大小</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值32KB</div>
<p>设置成-1时使用系统默认值</p>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>send.buffer.bytes</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>设置Socket发送消息缓冲区的大小</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值128KB</div>
<p>设置成-1时使用系统默认值</p>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>request.timeout.ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置Producer等待请求响应的最长时间</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值是30000ms</div>
</td>
</tr>
</tbody>
</table><img src="./fig-09.webp" height="184" width="916" /><img
        src="./fig-10.webp" height="790" width="918" />
<div><br /></div>
<h2>消费者</h2>
<div>每个消费者都属于一个消费者组，当消息被发布到topic中，只会投递给订阅它的每个消费者组中的一个消费者；</div><img
        src="./fig-11.webp" height="508" width="904" />
<ul>
<li>
<div>消费组是一个逻辑上的概念，它将旗下的消费者归为一类，每一个消费者只隶属于一个消费组。每一个消费组都会有一个固定的名称，消费者在进行消费前需要指定其所属消费组的名称，这个可以通过消费者客户端参数 group
                .id 来配置，默认值为空宇符串。</div>
</li>
<li>
<p>消费者并非逻辑上的概念，它是实际的应用实例，它可以是一个钱程，也可以是一个进程。同一个消费组内的消费者既可以部署在同一 台机器上，也可以部署在不同的机器上。</p>
</li>
</ul>
<div>一个分区只能被同一个消费者组中的一个消费者消费；</div>
<div><br /></div>
<h3>消费逻辑需要具备的步骤：</h3>
<ol>
<li>
<div>配置消费者客户端参数及创建相应的消费者实例；</div>
</li>
<li>
<div>订阅topic；</div>
</li>
<li>
<div>拉取消息并消费；</div>
</li>
<li>
<div>提交消费位移；</div>
</li>
<li>
<div>关闭消费者实例；</div>
</li>
</ol>
<div><br /></div>
<div>必须参数：</div>
<ol>
<li>
<div>bootstrap.servers：与producer中的相同，指定连接Kafka集群所需的broker地址清单；</div>
</li>
<li>
<div>group.id：消费者隶属的消费者组的名称，默认值是“”；</div>
</li>
<li>
<p>key.deserializer、value.deserializer：指定key、value的反序列化操作的反序列化器；</p>
</li>
<li>
<p>client.id：设定consumer对应的客户端id，默认值是“consumer-1”、“consumer-2”；</p>
</li>
</ol>
<p><br /></p>
<div>消费者前后两次订阅了不同的主题，那么消费者以最后一次的为准；</div>
<div>消费者使用正则表达式的方式订阅，在之后的过程中，如果有人又创建了新的主题，并且主题的名字与正则表达式相匹配，那么这个消费者就可以消费到新添加的主题中的消息；</div>
<div><br /></div>
<p>消费者的三种订阅方式：</p>
<ol>
<li>
<p>集合订阅；subscribe(Collection)</p>
</li>
<li>
<p>正则表达式订阅；subscribe(Pattern)</p>
</li>
<li>
<p>指定分区订阅；assign(Collection)</p>
</li>
</ol>
<div><br /></div>
<h3>消息消费</h3>
<div>Kafka使用poll方法轮询消息，可以设置超时时间poll(Duration)</div>
<div>消息类型ConsumerRecord结构：</div><img src="./fig-12.webp" height="686"
        width="828" />
<div>poll方法还涉及涉及消费位移、消费者协调器、组协调器、消费者的选举、分区分配的分发、再均衡的逻辑、心跳等内容；</div>
<div><br /></div>
<h3>消息提交</h3>
<div>为了每次调用poll拉取消息时，返回的是还没有被消费的消息集，所以需要记录上一次消费的消费位移，消费位移存储在Kafka内部的主题__consumer_offsets中，这里把消费位移存储起来的操作叫做“提交”；
</div><img src="./fig-13.webp" height="448" width="958" />
<div>提交的位移并不是x，而是x+1；</div>
<div><br /></div>
<h4>自动提交</h4>
<div>自动提交是每隔一段固定时间，（默认5s）消费者提交目前的消费位移，（开关enable.auto.commit）消息消费后的自动提交可能会导致重复消费或消息丢失；</div>
<ul>
<li>
<div>重复消费：假设刚刚提交完一次消费位移，然后拉取一批消息进行消费，在下一次自动提交消费位移之前，消费者崩溃了，那么又得从上一次位移提交的地方重新开始消费，这样便发生了重复消费的现象（对于再均衡的情况同样适用）
</div>
</li>
<li>
<div>消息丢失：如下图，拉取线程 A 不断地拉取消息并存入本地缓存，比如在 BlockingQueue 中，另一个处理线程 B 从缓存中读取消息并进行相应的逻辑处理。假设目前进行到了第 y+1次拉取，以及第 m
                次位移提交的时候，也就是 x+6 之前的位移己经确认提交了，处理线程 B 却还正在消费 x + 3的消息 。 此时如果处理线程 B 发生了异常，待其恢复之后会从第 m 此位移提交处，也就是 x+6
                的位置开始拉取消息，那么 x+3 至 x+6 之间的消息就没有得到相应的处理，这样便发生消息丢失的现象 。</div>
</li>
</ul><img src="./fig-14.webp" height="700" width="1192" />
<div><br /></div>
<h4>手动提交</h4>
<div>手动提交分成同步提交和异步提交，</div>
<div>同步提交：commitSync()，无参commitSync的会根据poll()方法拉取的最新位移来进行提交，会阻塞消费者线程直至提交完成，commitSync还可以指定offset进行更细粒度的提交；</div>
<div>
        异步提交：commitAsync()，提交时消费者线程不会阻塞，提交成功后会回调参数中指定的OffsetCommitCallback中的onComplete()方法；为了避免重复消费，可以设置一个递增的序号来维护异步提交的顺序，每次位移提交之后就增加序号相对应的值。在遇到位移提交失败需要重试的时候，可以检查所提交的位移和序号的值的大小，如果前者小于后者，则说明有更大的位移己经提交了，不需要再进行本次重试：如果两者相同，则说明可以进行重试提交。除非程序编码错误，否则不会出现前者大于后者的情况
        。</div>
<div><br /></div>
<h3>指定位移消费</h3>
<div>当有消费者查找不到所记录的消费位移时，会根据auto.offset.reset参数决定从何开始消费，latest表示从分区的末尾开始消费，earliest表示从分区的起始处开始消费；</div>
<div><br /></div>
<div>
        使用seek()方法可以通过参数partition制定分区，通过offset参数指定从分区的那个位置开始消费，在执行seek方法之前需要先执行一次poll方法，等到分配到分区之后才可以重置消费位置，通过assignment()方法可以获取消费者所分配到的分区信息；
</div>
<div>通过beginningOffsets()方法可以获取分区的开头，endOffsets()方法可以获取分区的结尾；</div>
<div><br /></div>
<h3>再均衡</h3>
<div>再均衡是指分区的所属权从一个消费者转移到另一个消费者的行为；</div>
<div>在再均衡发生期间的这一小段时间 内，消费组会变得不可用 。另外，当一个分区被重新分配给另一个消费者时， 消费者当前的状态也会丢失。比如消费者消费完某个分区中的一部分消息时还没有来得及提交消费位移就发生了再均衡操作 ，
        之后这个分区又被分配给了消费组内的另一个消费者，原来被消费完的那部分消息又被重新消费一遍，也就是发生了重复消费；</div>
<p>为了避免重复消费，可以使用以下两个方法：</p>
<ol>
<li>
<p>void onPartitionsRevoked(Collection&lt;TopicPartition&gt;
                partitions)这个方法会在再均衡开始之前和消费者停止读取消息之后被调用。可以通过这个回调方法来处理消费位移的提交，
                以此来避免一些不必要的重复消费现象的发生。参数partitions表示再均衡前所分配到的分区。</p>
</li>
<li>
<p>void onPartitionsAssigned(Collection&lt;TopicPartition&gt; partitions)这个方法会在重新分配分区之后和消费者开始读取消费之前被调用 。参数
                partition表示再均衡后所分配到的分区 。</p>
</li>
</ol>
<p><br /></p>
<h3>消费者拦截器</h3>
<div>与生产者拦截器类似，在消费者消费到信息或再提交消费位移时可以进行一些定制化的操作；</div>
<div>KafkaConsumer会在 poll()方法返回之前调用拦截器的 onConsume()方法来对消息进行相应的定制化操作，比如修改返回的消息内容、按照某种规则过滤消息；</div>
<div>KafkaConsumer会在提交完消费位移之后调用拦截器的 onCommit()方法，可以使用这个方法来记录跟踪所提交的位移信息；</div>
<div><br /></div>
<h3>多线程实现</h3>
<div>生产者是线程安全的，消费者不是，所以在调用消费者的公有方法时，内部会调用acquire()方法来检测当前是否只有一个线程在操作，调用release()，类似于加锁、解锁操作；</div>
<div>多线程的实现方式如下；</div>
<ul>
<li>
<div>线程封闭：一个线程对应一个KafkaConsumer实例，一个消费线程可以消费一个或多个分区中的消息，所有的消费线程都隶属于同一个消费组，这种实现的并发度受限于分区的实际个数；</div>
</li>
</ul><img src="./fig-15.webp" height="460" width="1206" />
<ul>
<li>
<div>多个消费者线程同时消费一个分区：通过assign()和seek()实现，可以打破原有的消费线程个数不能超过分区数的限制，但是对于唯一提交和顺序控制的处理会变得非常复杂；</div>
</li>
<li>
<div>多线程处理消息：poll拉取消息很快，所以第一种方式的性能瓶颈在于消息的处理，可以将消息处理模块改成多线程的实现方式；</div>
</li>
</ul><img src="./fig-16.webp" height="464" width="1166" />
<div>第三种方式没法保证消息的顺序消费，因此可以增加一个共享变量offset记录偏移量，每一个处理消息的 RecordHandler 类在处理完消息之后都将对应的消费位移保存到共享变量 offsets 中，
        KafraConsumerThread 在每一次 poll（）方法之后都读取 offsets 中的内容并对其进行位移提交；（注意对offset的读写要加锁处理）</div><img
        src="./fig-17.webp" height="592" width="1226" />
<div>上述方式也可能导致消息的丢失，可以使用滑动窗口来将拉取到的消息暂存起来，多个消费线程可以拉取暂存的消息；</div><img
        src="./fig-18.webp" height="642" width="1134" />
<div>和tcp的滑动窗口类似，当窗口一直悬停时需要设置超时时间，将消费失败的消息存储下来，方便后续进行分析；</div>
<h3>重要的消费者参数</h3>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:686px;"
        width="686px">
<colgroup>
<col style="width: 122px;" />
<col style="width: 190px;" />
<col style="width: 374px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>name</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>功能</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>备注</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>fetch.min.bytes</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置一次拉取请求(poll)中能从Kafka中拉取的最小数据量</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值1B</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>fetch.max.bytes</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置一次拉取请求(poll)中能从Kafka中拉取的最大数据量</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值50MB</div>
<div>如果在第一个非空分区中拉取的第一条消息大于该值，那么该消息将仍然返回，以确保消费者继续工作</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>fetch.max.wait.ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>指定Kafka的等待时间</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认500ms</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>Max.partition.fetch.bytes</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置每个分区里返回给Consumer的最大数据量</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值1MB</div>
<div>这个参数与fetch.max.bytes参数相似，只不过前者用来限制一次拉取中每个分区的消息大小，而后者用来限制一次拉取中整体消息的大小。</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>max.poll.records</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置Consumer一次拉取请求中拉取的最大消息数</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认500条</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>connections.max.idle.ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>指定在多久之后关闭限制的连接</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值9min</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>exclude.internal.topics</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>指定 Kafka 中的内部主题（__consumer_offsets、 __transaction_state o）是否可以向消费者公开</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>true：只能使用 subscribe(Collection）的方式而不能使用 subscribe(Pattern）的方式来订阅内部主题；</div>
<p>false：没有限制；</p>
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>receive.buffer.bytes</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>设置 Socket 接收消息缓冲区（SO_RECBUF）的大小</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值64KB</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>send.buffer.bytes</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>设置 Socket 发送消息缓冲区（SO_SNDBUF）的大小</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值128KB</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>request.timeout.ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置 Consumer 等待请求响应的最长时间</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值30000ms</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>metadata.max.age.ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置元数据的过期时间</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值5min</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>reconnect.backoff.ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置尝试重新连接指定主机之前的等待时间（也称为退避时间），避免频繁连接主机</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值50ms</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>retry.backoff. ms</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置尝试重新发送失败的请求到指定的主题分区之前的等待（退避）时间，避免在某些故障情况下频繁地重复发送</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>默认值100ms</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<p>isolation.level</p>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>配置消费者的事务隔离级别</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<p> read committed ：消费者就会忽略事务未提交的消息，即只能消费到 LSO ( LastStableOffset）的位置，</p>
<p>“read_uncommitted ：（默认值）可以消费到 HW (High Watermark ）处的位置。</p>
</td>
</tr>
</tbody>
</table><img src="./fig-19.webp" height="938" width="1496" /><img
        src="./fig-20.webp" height="1032" width="1494" />
<div><br /></div>
<h2>主题与分区</h2>
<div><br /></div>
<div>使用kafka-topics.sh脚本创建主题的指令格式：</div>
<div>kafka- topics.sh - -zookeeper &lt;String : hosts&gt; -create -- topic [String: topic] --partitions &lt;Integer:
        # of partitions&gt; replication-factor &lt;Integer : replication factor&gt;</div>
<div><br /></div>
<div>在创建主题时，如果使用了replica-assignment参数，那么就按照指定的方案来进行分区副本的创建；</div>
<div>如果没有使用replica-assignment参数，那么就需要按照内部的逻辑来计算分配方案了 。</div>
<div>使用kafka-topics.sh脚本创建主题时的内部分配逻辑按照机架信息划分成两种策略 ： </div>
<ul>
<li>
<div>未指定机架信息： 如果集群中所有的broker节点都没有配置broker.rack参数，或者使用disable-rack-aware参数来创建主题，那么采用的就是未指定机架信息的分配策略；</div>
</li>
<li>
<div>指定机架信息：</div>
</li>
</ul>
<div><br /></div>
<div>分区分配算法：（源码）</div>
<div>startIndex和nextReplicaShift是随机产生的，范围是0～brokerArray.length</div><img
        src="./fig-21.webp" height="1098" width="1760" /><img
        src="./fig-22.webp" height="312" width="1702" />
<div><br /></div>
<h3>主题相关命令</h3>
<div>查看所有主题：</div><img src="./fig-23.webp" height="394" width="1860" />
<div><br /></div>
<div>查看主题详细信息：</div><img src="./fig-24.webp" height="746"
        width="1846" />
<div>topics-with-overrides参数：找出所有包含覆盖配置的主题，只会列出包含了与集群不一样配置的topic；</div>
<div>under-replicated-partitions参数、unavailable-partitions：找出有问题的分区；</div>
<div><br /></div>
<div>修改主题：</div>
<div>修改分区数（只支持增加分区，不支持减少分区）</div>
<div>kafka-topics.sh（旧）</div><img src="./fig-25.webp" height="316"
        width="1856" />
<div><br /></div>
<div>kafka-configs.sh（新）</div>
<p>查看相关 describe</p>
<p>exp：查看主题topic-config配置</p><img src="./fig-26.webp" height="148"
        width="1848" /><img src="./fig-27.webp" height="416" width="1852" />
<div><br /></div>
<div>修改相关 alter</div>
<div>add-condig：配置的增、改</div>
<div>delete-config：配置的删除</div><img src="./fig-28.webp" height="274"
        width="1978" />
<div><br /></div>
<div>与主题相关的所有配置参数在broker层面都有对应参数，若没有修改过主题的任何参数，那么就会使用broker端端对应参数作为其默认值；</div><img
        src="./fig-29.webp" height="208" width="596" /><img
        src="./fig-30.webp" height="692" width="598" /><img
        src="./fig-31.webp" height="308" width="597" />
<div><br /></div>
<h3>分区、副本相关内容</h3>
<div><br /></div>
<h4>优先副本</h4>
<div>优先副本是指在 AR 集合列表中的第一个副本 ，理想情况下优先副本就是该分区的leader副本；</div>
<div>优先副本的选举是指通过一定的方式促使优先副本选举为 leader 副本，以此来促进集群的负载均衡 ， 这一行为也可以称为“分区平衡” 。</div>
<div><br /></div>
<h4>分区重分配</h4>
<div>执行kafka-reassign-partitions.sh脚本</div>
<div>步骤：</div>
<ol>
<li>
<div>创建一个包含主题清单的JSON文件；</div>
</li>
<li>
<div>根据主题清单和broker节点清单生成一份重分配方案；（也可以手动制定重分配方案）</div>
</li>
<li>
<div>根据这份方案执行重分配动作；</div>
</li>
</ol>
<div>（注：应降低重分配的粒度，分成多个小批次执行，将负面的影响降到最低；若需要将某个broker下线，在执行分区重分配前最好先关闭或重启broker）</div>
<div><br /></div>
<h4>复制限流</h4>
<ul>
<li>
<div>kafka-config.sh：可以灵活配置四个参数，但比较繁琐</div>
</li>
<li>
<div>kafka-reassign-partitions.sh：原理与上条一致，参数少，建议使用这种</div>
</li>
</ul><img src="./fig-32.webp" height="182" width="1848" />
<ul>
<li>
<div>kafka-config.sh可配置的四个参数</div>
</li>
</ul>
<div>follower.replication.throttled.rate设置follower副本复制速度</div>
<div>leader.replication.throttled.rate设置leader副本传输的速度</div>
<div>leader.replication.throttled.replicas配置被限制速度的主题对应的leader副本列表</div>
<div>follower.replication.throttled.replicas配置被限制速度的主题对应的follower副本列表</div>
<div><br /></div>
<div><br /></div>
<h4>修改副本因子</h4>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:564px;"
        width="564px">
<colgroup>
<col style="width: 300px;" />
<col style="width: 264px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>修改前的project.json</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>修改后的project.json</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-33.webp" height="740" width="688" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-34.webp" height="886" width="704" />
</td>
</tr>
</tbody>
</table>
<p><br /></p>
<div><br /></div>
<h4>性能相关</h4>
<div>性能测试工具：</div>
<ul>
<li>
<div>kafka-producer-perf-test.sh</div>
</li>
<li>
<div>kafka-consumer-perf-test.sh</div>
</li>
</ul><img src="./fig-35.webp" height="216" width="1892" />
<div>其中throughput用来进行限流控制，当设定的值效益0时不限流，当设定的值大于0时，当发送的吞吐量大于该值时就会被阻塞一段时间；</div>
<div><br /></div>
<div>注意：并不是分区越多吞吐量也就越高，当分区数超过默一个临界值的时候吞吐量会不升反降；</div>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:1146px;"
        width="1146px">
<colgroup>
<col style="width: 353px;" />
<col style="width: 793px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>生产者</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消费者</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-36.webp" height="510" width="1106" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-37.webp" height="514" width="1096" />
</td>
</tr>
</tbody>
</table>
<div><br /></div>
<div>注意：每新增一个分区会占用一个文件描述符，当文件描述符超过上限的时候kafka会奔溃；</div>
<div>查看文件描述符上限的指令：ulimit -Sn（软限制）、ulimit -Hn（硬限制）</div>
<div>修改文件描述符上限的指令：ulimit -n xxx</div>
<div><br /></div>
<div>小建议：可以将分区数设定为集群中 broker 的倍数，即假定集群中有 3 个 broker 节点，可以设定分区数为 3 、 6 、 9 等 ， 至于倍数的选定可以参考预估的吞吐量</div>
<div><br /></div>
<div><br /></div>
<div><br /></div>
<h2>日志存储</h2>
<div>日志文件关系</div><img src="./fig-38.webp" height="922" width="1522" />
<h3>日志文件</h3>
<h4>V0版本日志</h4>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:753px;"
        width="753px">
<colgroup>
<col style="width: 422px;" />
<col style="width: 117px;" />
<col style="width: 214px;" />
</colgroup>
<tbody>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"
                    rowspan="8"><img src="./fig-39.webp" height="1254"
                        width="1008" />
<div><br /></div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>字段名称</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>字段解释</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>crc32</div>
<div>（4B）</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>crc32校验值，校验范围时magic至value之间</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>magic</div>
<div>（1B）</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消息格式版本号，此时是0</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>attributes</div>
<div>（1B）</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消息的属性，共1个字节，低三位表示压缩类型：0-&gt;NONE、1-&gt;GZIP、2-&gt;SNAPPY、3-&gt;LZ4</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>key length</div>
<div>（4B）</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消息的key长度，若是-1，则表示没有设置key</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>key</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>可以为空</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>value length</div>
<div>（4B）</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>实际消息体长度，若是-1，则消息是空</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>value</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消息体，可以为空</div>
</td>
</tr>
</tbody>
</table>
<h4>v1版本日志</h4><img src="./fig-40.webp" height="1240" width="904" />
<div><br /></div>
<h4>消息压缩</h4><img src="./fig-41.webp" height="898" width="792" /><img
        src="./fig-42.webp" height="696" width="724" />
<div>外层消息保存了内层消息中最后一条消息的绝对位移，即外层消息的1030是内层消息offset=5的消息的偏移量；</div>
<div><br /></div>
<div>外层消息的 time stamp 设置为 ：</div>
<ul>
<li>
<p>如果 time stamp 类型是 CreateTime，那么设置的是 内层消息中最大的时间戳。</p>
</li>
<li>
<p>如果 time stamp 类型是 LogAppendTime，那么设置的是 Kafka 服务器当前的时间戳 。</p>
</li>
</ul>
<p>内层消息的 time stamp 设置为 ：</p>
<ul>
<li>
<p>如果外层消息的time stamp类型是 CreateTime，那么设置的是生产者创建消息时的时间戳。</p>
</li>
</ul>
<ul>
<li>
<p>如果外层消息的time stamp类型是 LogAppendTime，那么所有内层消息的时间戳都会被忽略。</p>
</li>
</ul>
<div><br /></div>
<div>Varints模型：使用一个或多个字节来序列化整数的一种方法；（小端字节序，即最小的字节放在前面）</div>
<div>Varints中的每个字节都有一个位于最高位的 msb 位（ most significant bit ），除最后一个字节外，其余 msb 位都设置为 1 ， 最后一个字节的 msb 位为
        0。这个msb位表示其后的字节是否和当前字节一起来表示一个整数；</div>
<div>数字300:</div>
<div>1010 1100 0000 0010</div>
<div>010 1100 000 0010（去掉msb位）</div>
<div>000 0010 010 1100（翻转）</div>
<div>0000 0001 0010 1100 -&gt; 300</div>
<div><br /></div>
<h4 />
<h4>v2版本日志</h4>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:963px;"
        width="963px">
<colgroup>
<col style="width: 417px;" />
<col style="width: 137px;" />
<col style="width: 409px;" />
</colgroup>
<tbody>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"
                    rowspan="17"><img src="./fig-43.webp" height="1360"
                        width="1272" />
<div><br /></div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>字段名称</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>字段含义</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>length</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消息总长度</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>attributes</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>弃用，占据1B的大小，以备未来的格式扩展</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>timestamp delta</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>时间戳增量，保存与RecordBatch的其实时间戳的差值</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>offset delta</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>位移增量，保存与RecordBatch起始位移的差值</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>headers</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>用来支持应用级别的扩展</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>first offset</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>当前RecordBatch的起始位移</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>length</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>从partition leader epoch字段开始到末尾的长度</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>magic</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消息格式的版本号</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>attributes</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消息属性，注意这里占用了两个字节 。 低 3 位表示压缩格式，可以参考v0和v1；第 4 位表示时间戳类型；第 5 位表示此 RecordBatch 是否处于事务中，0表示非事务，1表示事务
                        。第6位表示是否是控制消息 （ ControlBatch ），0表示非控制消息，而1表示是控制消息，控制消息用来支持事务功能</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>last offset delta</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>RecordBatch中最后一个Record的offset与first offset的差值</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>first timestamp</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>RecordBatch中第一条Record的时间戳</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>max timestamp</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>RecordBatch中最大的时间戳</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>producer id</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>PID用来支持幂等事务</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>producer epoch</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>用来支持幂等事务</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>first sequence</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>用来支持幂等事务</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>records count</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>RecordBatch中Record的个数</div>
</td>
</tr>
</tbody>
</table>
<div><br /></div>
<h3>日志索引</h3>
<div>kafka使用稀疏索引，并通过MappedByteBuffer将索引文件映射到内存中，偏移量索引文件和时间戳索引文件都是严格递增的，在查找时使用二分查找；</div>
<div><br /></div>
<div>日志分段文件切分条件：</div>
<ol>
<li>
<div>当前日志分段文件的大小超过了broker端参数log.segment.bytes配置的值。log.segment.bytes参数的默认值为 1073741824 ，即 1GB；</div>
</li>
<li>
<div>当前日志分段中消息的最大时间戳与当前系统的时间戳的差值大于 log.roll .ms或 log.roll.hours 参数配置的值。如果同时配置了 log.roll.ms 和 log.roll.hours
                参数，那么 log.roll.ms 的优先级高 。 默认情况下，只配置了 log.roll.hours 参数，其值为 168,即 7 天；</div>
</li>
<li>
<div>偏移量索引文件或时间戳索引文件的大小达到 broker 端参数log.index.size .max.bytes配置的值。log.index.size .max.bytes的默认值为 10485760 ，即
                l0MB </div>
</li>
<li>
<div>追加的消息的偏移量与当前日志分段的偏移量之间的差值大于 Integr.MAX_VALUE,即要追加的消息的偏移量不能转变为相对偏移量（ offset - baseOffset &gt; 
                Integr.MAX_VALUE）</div>
</li>
</ol>
<div><br /></div>
<h3>偏移量索引</h3>
<ol>
<li>
<div>relativeOffset：相对偏移量，表示消息相对于baseOffset的偏移量，占用4个字节，当前索引文件的文件名即为baseOffset的值；</div>
</li>
<li>
<div>position：物理地址，也就是消息在日志分段文件中对应的物理位置，占用4个字节；</div>
</li>
</ol><img src="./fig-44.webp" height="158" width="576" />
<div>索引偏移量示意图：</div><img src="./fig-45.webp" height="930"
        width="1270" />
<div><br /></div>
<h3>时间戳索引</h3>
<ol>
<li>
<div>timestamp：当前日志分段的最大时间戳；</div>
</li>
<li>
<div>relativeOffset：时间戳对应的消息的相对偏移量；</div>
</li>
</ol><img src="./fig-46.webp" height="140" width="534" />
<div>时间戳索引示意图：</div><img src="./fig-47.webp" height="1126"
        width="1420" />
<div><br /></div>
<div><br /></div>
<div><br /></div>
<h3>日志清理</h3>
<div>两种方式：日志删除、日志压缩</div>
<h4>日志删除</h4>
<div>日志分段的保留策略：</div>
<ol>
<li>
<div>基于时间</div>
</li>
<li>
<div>基于日志大小</div>
</li>
<li>
<div>基于日志起始偏移量</div>
</li>
</ol>
<div><br /></div>
<div>基于时间</div><img src="./fig-48.webp" height="454" width="784" />
<div>查询日志分段文件所对应的时间戳索引文件，查找时间戳索引文件中最后一条索引项，获取日志分段文件的最大时间戳的值，比较这个值与log.retention.ms等过期时间设定值；</div>
<div>删除步骤：</div>
<ol>
<li>
<div>先切分出一个新的日志分段作为activeSegment；（当所有日志分段都过期时）</div>
</li>
<li>
<div>删除日志分段时，首先从log对象中所维护日志分段的跳跃表中移出待删除的日志分段；</div>
</li>
<li>
<div>然后将日志分段对应的所有文件添加“.delete”后缀；</div>
</li>
<li>
<div>最后交给一个一“delete-file”命名的延迟任务来删除这些文件；</div>
</li>
</ol>
<div><br /></div>
<div><br /></div>
<div>基于日志大小</div><img src="./fig-49.webp" height="474" width="812" />
<div>log.retention.bytes配置log中所有文件都总大小，默认-1，即无穷大；</div>
<div>log.segment.bytes配置单个日志文件大小，默认是1GB；</div>
<div><br /></div>
<div>基于日志起始偏移量</div><img src="./fig-50.webp" height="400" width="856" />
<div>判断依据：某日志分段的下一日志分段的其实偏移量baseOffset是否小于等于logStartOffset，若是，则可以删除此日志分段；</div>
<div><br /></div>
<h3>日志压缩</h3><img src="./fig-51.webp" height="908" width="1454" />
<div>（这里流程暂未搞懂）</div>
<div><br /></div>
<h3>磁盘存储</h3>
<div>kafka采用文件追加的方式来写入消息，且不允许修改已写入的消息；</div>
<div><br /></div>
<div>页缓存：</div>
<div>把磁盘中的数据缓存到内存中，把对磁盘的访问变成对内存的访问；</div>
<div>当一个进程准备读取磁盘上的文件 内容时，操作系统会先查看待读取的数据所在的页( page ）是否在页缓存（ page cache ）中，如果存在（命中〉 则直接返回数据，从而避免了对物理磁盘的 I/O
        操作；如果没有命中，则操作系统会向磁盘发起读取请求并将读取的数据页存入页缓存，之后再将数据返回给进程 。</div>
<div>kafka中大量使用的页缓存；</div>
<div><br /></div>
<div>零拷贝：通过DMA技术将文件在内核中进行复制；</div><img src="./fig-52.webp" height="738"
        width="840" />
<div>Kafka使用了零拷贝技术；</div>
<div><br /></div>
<div>磁盘IO流程：</div><img src="./fig-53.webp" height="1518" width="1046" />
<div><br /></div>
<div>linux I/O调度策略：</div>
<ol>
<li>
<div>NOOP：（No operation）实现了最简单的FIFO队列，所有I/O请求大致按照先来后到的顺序操作；</div>
</li>
<li>
<div>CFQ：（completely fair queuing）按照I/O请求的地址进行排序，而不是按照先来后到的顺序进行响应；（以尽量少的磁盘旋转次数来满足尽可能多的I/O请求）</div>
</li>
<li>
<div>
                DEADLINE：在CFQ的基础上，解决了I/O请求饿死的情况，除了CFQ本身具有的I/O排序队列，还为读I/O和写I/O提供了FIFO队列，读FIFO队列最大等待时间是500ms，写FIFO队列最大等待时间是5s； 
                                                             （优先级：FIFO(read) &gt; FIFO(write) &gt; CFQ）</div>
</li>
<li>
<div>ANTICIPATORY：（适用于连续I/O请求）在DEADLINE的基础上，为每个读 I/O 都设置了 6ms 的等待时间窗口 。 如果在 6ms 内 OS 收到了相邻位置的读 νo 请求，就可以立即满足
                。 ANTICIPATORY 算法通过增加等待时间来获得更高的性能，假设一个块设备只有一个物理查找磁头（例如一个单独的 SATA
                硬盘），将多个随机的小写入流合并成一个大写入流（相当于将随机读写变顺序读写），通过这个原理来使用读取／写入的延时换取最大的读取／写入吞吐量</div>
</li>
</ol>
<div><br /></div>
<div><br /></div>
<h2>深入服务端</h2>
<h3>协议相关</h3>
<div>请求体：kafka有43种协议，每种协议的request有相同的请求头RequestHeader</div><img
        src="./fig-54.webp" height="288" width="1474" />
<div>协议请求头：</div><img src="./fig-55.webp" height="464" width="1846" />
<div>响应体：</div><img src="./fig-56.webp" height="284" width="1466" />
<div><br /></div>
<h4>发送消息协议</h4>
<div>ProduceRequest结构：</div><img src="./fig-57.webp" height="896"
        width="1586" /><img src="./fig-58.webp" height="902" width="1836" />
<div><br /></div>
<div>ProduceResponse结构：</div><img src="./fig-59.webp" height="882"
        width="1474" />
<div><br /></div><img src="./fig-60.webp" height="1048" width="1838" />
<div><br /></div>
<h4>拉取消息协议</h4>
<div>ResponseRequest：</div><img src="./fig-61.webp" height="1122"
        width="1544" />
<div><br /></div><img src="./fig-62.webp" height="576"
        width="1474" /><img src="./fig-63.webp" height="1478"
        width="1478" />
<div><br /></div>
<div>session_id和epoch确定一条拉取链路的fetch session，session建立或变更时发送全量FetchRequest；</div>
<div>当session稳定时会发送增量式的FetchRequest请求；（里面的topic是空，因为topic域的内容已经缓存）</div>
<div><br /></div>
<div>FetchResponse结构：</div><img src="./fig-64.webp" height="760"
        width="1220" />
<div><br /></div>
<div>综上，kafka消息的写入和拉取都是细化到每一个分区层级的；</div>
<div>为了应对有大量分区副本需要及时同步的场景，kafka引入了session_id，将partition 、 fetch_offset 、log_start_ offset</div>
<p>和max_bytes这几个固定的字段缓存起来；</p>
<p><br /></p>
<div><br /></div>
<h3>时间轮</h3><img src="./fig-65.webp" height="534" width="968" />
<div>时间轮中的每个槽下面挂着一个双向链表TimerTaskList，当时间到达时触发链表中对应的事件；</div><img
        src="./fig-66.webp" height="970" width="1080" />
<div>如插入一个450ms的定时任务，先查到第三层的，400ms到了之后，再将该事件降级插入到第二层中，当440ms到达之后，再降级插入到第一层时间轮中；</div>
<div><br /></div>
<div>Kafka使用时间轮实现定时任务的插入和删除，使用DelayQueue来实现时间的推进；</div>
<div>原因：</div>
<p>试想一下， DelayQueue 中的第一个超时任务列表的 expiration 为 200ms ， 第二个超时任务为 840ms ， 这里获取 DelayQueue 的 队头只需要O(1 ）的时间 复杂度（获取之后
        DelayQueue 内部才会再次切换出新的队头）。如果采用每秒定时推进，那么获取第一个超时的任务列表时执行的 200 次推进中有 199 次属于“空推进”，而获取第二个超时任务时又需要执行 639 次“空推进” ，
        这样会无故空耗机器的性能资源，这里采用 DelayQueue 来辅助以少量空间换时间 ，从而做到了 “精准推进” 。 Kafka 中的定时器真可谓“知人善用” ， 用 TimjngWheel
        做最擅长的任务添加和删除操作，而用 DelayQueue 做最擅长的时间推进工作，两者相辅相成 。</p>
<p><br /></p>
<div><br /></div>
<h3>延时操作</h3><img src="./fig-67.webp" height="692" width="1102" />
<div>延时操作由超时事件或外部事件触发：</div>
<ol>
<li>
<div>超时事件：等到超时时间之后触发第二次读取日志的操作；</div>
</li>
<li>
<div>外部事件：</div>
</li>
<ol>
<li>
<div>follower副本延时拉取：外部事件是消息追加到了leader副本的本地日志文件中；</div>
</li>
<li>
<div>消费者客户端的延时拉取：外部事件是HW的增长；</div>
</li>
</ol>
</ol>
<div><br /></div>
<div><br /></div>
<h3>控制器</h3>
<div>kafka中会将一个broker选举成控制器，负责leader的重新选取和当ISR集合发生变化时通知所有broker更新元数据；</div><img
        src="./fig-68.webp" height="1008" width="940" />
<div>
        kafka的控制器使用单线程基于事件队列的模型，将每个事件都做一层封装，然后按照事件发生的先后顺序插入到LinkedBlockingQueue中，最后用一个专用的线程（ControllerEventThread）按照FIFO的原则顺序处理各个事件，这样不需要锁机制就可以在多线程间维护线程安全；
</div>
<div><br /></div>
<div><br /></div>
<h3>优雅的关闭</h3>
<div>一般cpu的内存管理单元MMU的PAGE_SIZE是4096，也就是说ps命令的输出字符串长度限制在4096内；</div>
<div><br /></div>
<ol>
<li>
<div>获取 Kafka 的服务进程号PIDS。可以使用 Java 中的 jps 命令或使用 Linux 系统中的ps 命令来查看；</div>
</li>
<li>
<div>使用 kill - s TERM $PIDS 或 kill -15 $PIDS 的方式来关闭进程，注意千万不要使用 kill -9的方式;</div>
</li>
</ol>
<div><br /></div>
<div>controlledShutdown动作执行步骤：</div><img src="./fig-69.webp"
        height="734" width="1250" />
<div>优点：</div>
<ol>
<li>
<div>可以让消息完全同步到磁盘上，在下次服务上线时不必进行日志恢复的操作；</div>
</li>
<li>
<div>关闭服务前会对其上的leader副本进行迁移，减少分区不可用时间；</div>
</li>
</ol>
<div><br /></div>
<div><br /></div>
<h3>分区leader的选举</h3>
<div>时机：分区上线、分区下线</div>
<div>策略：按照AR集合中副本的顺序查找第一个存活的副本，并且这个副本在ISR集合中；</div>
<div><br /></div>
<div><br /></div><img src="./fig-70.webp" height="454" width="1004" />
<div>客户端连接kafka集群流程：</div>
<ol>
<li>
<div>客户端 KafkaProducer2 与 bootstrap.servers 参数所指定的 Server 连接，井发送MetadataRequest 请求来获取集群的元数据信息 ；</div>
</li>
<li>
<div>Server 在收到 MetadataRequest 请求之后，返回 MetadataResponse给KafkaProducer2,在MetadataResponse 中包含了集群的元数据信息；
</div>
</li>
<li>
<div>客户端 KafkaProducer2 收到的 MetadataResponse 之后解析出其中包含的集群元数据信息，然后与集群中的各个节点建立连接，之后就可以发送消息了。</div>
</li>
</ol>
<div><br /></div>
<div><br /></div>
<div><br /></div>
<h2>深入客户端</h2>
<div><br /></div>
<div>消费者客户端与订阅主题之间的分区分配策略：</div>
<ul>
<li>
<div>RangeAssigner：按照消费者总数和分区总数进行整除运算来获得一个跨度，然后将分区按照跨度进行平均分配；</div>
</li>
</ul>
<div>n=分区数/消费者数量</div>
<div>m=分区数%消费者数量</div>
<div>前m个消费者分配n+1个分区，后面的（消费者数量-m）个消费者每个分配n个分区</div>
<div><br /></div>
<ul>
<li>
<div>RoundRobinAssignor：将消费者组内所有消费者及消费者订阅的所有主题的分区按照字典序排序，然后通过轮询的方式将分区逐个分配给各个消费者</div>
</li>
</ul>
<div>若同一个消费者组内的消费者订阅的信息是不同的，那么执行分区的时候就不是轮询分配，可能会导致分区分配不均匀</div>
<div><br /></div>
<ul>
<li>
<div>StickyAssignor：（1）分区的分配要尽可能均匀；（2）分区的分配尽可能与上次分配保持相同；（1）&gt;（2）</div>
</li>
</ul>
<div><br /></div>
<ul>
<li>
<div>自定义分区分配策略：实现org.apache.kafka.clients.consumer.internals.PartitionAssignor接口</div>
</li>
</ul>
<div>可以通过自定义分区策略实现同一个消费者组内的任意消费者都可以消费订阅主题的所有分区，实现“组内广播”功能，但可能出现消息丢失或消息重复消费的情况，需要配合数据库，将所有消费者的消费偏移存储起来；</div>
<div><br /></div>
<h3>消费者协调器、组协调器</h3>
<div>GroupCoorinator：服务端用于管理消费者组的组件</div>
<div>ConsumerCoorinator：客户端中负责与GroupCoorinator交互的组件</div>
<div><br /></div>
<div>触发再均衡的操作：</div>
<ol>
<li>
<div>有新的消费者加入消费者组；</div>
</li>
<li>
<div>有消费者宕机下线；</div>
</li>
<li>
<div>有消费者主动退出消费者组；</div>
</li>
<li>
<div>消费者组所对应的GroupCoorinator节点发生了变更；</div>
</li>
<li>
<div>消费者组所订阅的任一主题或者分区的分区数量发生变化；</div>
</li>
</ol>
<div><br /></div>
<div>第一阶段：</div>
<div>
        消费者需要知道它所属的消费者组对应的GroupCoorinator所在的broker，并创建与该GroupCoorinator相互通信的网络连接；（若消费者保存了相关信息则可以直接进入第二阶段，否则需要发送请求FindCoorinatorRequest来查找，发送到负载最小的节点）
</div>
<div><br /></div>
<div><br /></div>
<div><br /></div><img src="./fig-71.webp" height="512" width="1522" />
<div>coordinator_key是消费者组的名称，即groupID</div>
<div><br /></div>
<div>第二阶段：</div>
<div>消费者会向GroupCoordinator发送JoinGroupRequest请求；</div>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:963px;"
        width="963px">
<colgroup>
<col style="width: 170px;" />
<col style="width: 793px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>JoinGroupRequest</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-72.webp" height="728" width="1502" />
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>JoinGroupResponse</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-73.webp" height="716" width="1476" />
</td>
</tr>
</tbody>
</table>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:756px;"
        width="756px">
<colgroup>
<col style="width: 86px;" />
<col style="width: 352px;" />
<col style="width: 318px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>步骤</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>操作</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>备注</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>第一步</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-74.webp" height="664" width="852" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>第二步</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-75.webp" height="674" width="830" />
<div><br /></div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消费者leader是随机选取的；</div>
<div><br /></div>
<p>根据各个消费者呈报的分配策略，选取出消费者支持最多的策略作为分区分配策略；</p>
<div><br /></div>
<div>GroupCoordinator传给leader的members中保存各个成员的信息，member_metadata中保存了确定的</div>
<div>protocol_name-&gt;protocol_metadata（分配策略）</div>
<div><br /></div>
</td>
</tr>
</tbody>
</table>
<div>protocol_metadata：</div><img src="./fig-76.webp" height="162"
        width="796" />
<div><br /></div>
<div><br /></div>
<div>第三阶段</div>
<div>leader消费者根据在第二阶段中选举出来的分区分配策略来实施具体的分区分配，leader通过GroupCoordinator这个“中间人”来分发选定的分区策略；</div><img
        src="./fig-77.webp" height="596" width="880" />
<div><br /></div>
<div><br /></div>
<div>第四阶段</div>
<div>正常消费之前，消费者还需要确定拉取消息的起始位置；</div>
<div><br /></div>
<h3>位移提交</h3>
<div>位移提交的内容最终会保存在kafka的内部主题__consumer_offsets中，客户端的位移提交是通过请求OffsetCommitRequest实现的</div>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:983px;"
        width="983px">
<colgroup>
<col style="width: 190px;" />
<col style="width: 793px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>请求</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>结构</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>OffsetCommitRequest</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-78.webp" height="904" width="1496" />
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>OffsetCommitResponse</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-79.webp" height="918" width="1578" />
</td>
</tr>
</tbody>
</table>
<div>最终提交的位移信息会按照消息的形势发送到__consumer_offsets，消息格式：</div>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:585px;"
        width="585px">
<colgroup>
<col style="width: 82px;" />
<col style="width: 503px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>key</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-80.webp" height="474" width="466" />
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>value</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-81.webp" height="550" width="470" />
</td>
</tr>
</tbody>
</table>
<div><br /></div>
<div><br /></div>
<h3>事务</h3>
<ul>
<li>
<div>至少一次</div>
</li>
<li>
<div>只多一次</div>
</li>
<li>
<div>恰好一次</div>
</li>
</ul>
<div><br /></div>
<h4>幂等</h4>
<div>PID：producer id</div>
<div>sequence number：序列号</div>
<div>对于每个PID，消息发送到的每一个分区都会被分配一个序列号，生产者每发送一条消息就会将&lt;PID，分区&gt;对应的序列号的值加一；</div>
<div>broker 端会在内存中为每一对＜PID ，分区＞维护一个序列号。对于收到的每一条消息，只有当它的序列号的值（ SN new ）比 broker 端中维护的对应的序列号的值（ SN old ）大 1 （ 即 SN
        new= SN old + 1 ）时， broker 才会接收它 。 如果 SN new&lt; SN old + 1， 那么说明消息被重复写入 ，broker 可以直接将其丢弃 ；</div>
<div>如果 SN new&gt; SN old + 1，那么说明中间有数据尚未写入， 出现了乱序 ，暗示可能有消息丢失，对应的生产者会抛出 OutOfOrderSequenceException异常；</div>
<div><br /></div>
<div><br /></div>
<h4>事务</h4>
<div>事务通过应用程序提供唯一的transactionalId来支持，transactionalId通过客户端参数transactional.id来显式设置；</div>
<div>transactionalId与PID一一对应，PID由kafka内部分配，transactionalId由用户显式设置；</div>
<div><br /></div>
<div>生产者角度分析事务：</div>
<ol>
<li>
<div>保证跨生产者会话的消息幂等发布：具有相同transactionalId的新生产者实例被创建且工作的时候，旧的具有相同transactionalId的生产者实例不再工作；</div>
</li>
<li>
<div>保证跨生产者会话的事务恢复：当某个生产者实例宕机后，新的生产者实例可以保证任何未完成的事务要么提交要么终止；</div>
</li>
</ol>
<div><br /></div>
<div>消费者角度分析事务：</div>
<div>事务能保证的语义相对较弱，因为消息可能被清理或人为的跳过；</div>
<div><br /></div>
<div>消费端参数isolation.level：</div>
<ul>
<li>
<div>read_uncommitted：消费端应用可以消费到未提交的事务；</div>
</li>
<li>
<div>read_committed：消费端应用不可以消费到未提交的事务；</div>
</li>
</ul>
<div><br /></div>
<div>ControlBatch：控制消息，专门标志一个事务的结束（COMMIT/ABORT）</div><img
        src="./fig-82.webp" height="490" width="1158" />
<div><br /></div>
<div>消费-转换-生产模型：</div><img src="./fig-83.webp" height="687"
        width="796" />
<div>一、</div>
<div>寻找TransactionCoordinator节点</div>
<div>二、</div>
<div>
        向TransactionCoordinator节点初始化transactionalID，TransactionCoordinator会将transactionalID和PID的关系以消息的形势保存在主题__transaction_state中，&lt;transaction_id,PID&gt;
</div>
<div>三、</div>
<div>开启事务</div>
<div>四、</div>
<div style="padding-left:40px;">
        4.1：发送请求AddPartitionsToTxnRequest，让TransactionCoordinator将&lt;transactionID,TopicPartition&gt;的对应关系存储在主题__transaction_state中；
</div>
<div style="padding-left:40px;">4.2：生产者发送消息；</div>
<div style="padding-left:40px;">
        4.3：生产者发送offsets和groupID到TransactionCoordinator节点，TransactionCoordinator节点通过groupID推导出在__consumer_offsets中的分区，并将这个分区保存在__transaction_state中；
</div>
<div style="padding-left:40px;">
        4.4：生产者发送TxnOffsetCommitRequest请求给GroupCoordinator，将本次事务中的消费位移信息offsets存储到主题__consumer_offsets中；</div>
<div>五、</div>
<div>提交事务或终止事务</div>
<div style="padding-left:40px;">5.1：将PREPARE_COMMIT或PREPARE_ABORT写入主题__transaction_state；</div>
<div style="padding-left:40px;">5.2：通过WriteTxnMarkersRequest请求将COMMIT或ABORT写入用户所使用的普通主题__consumer_offsets；</div>
<div style="padding-left:40px;">5.3：将COMPLETE_COMMIT或COMPLETE_ABORT信息写入内部主题__transaction_state；</div>
<div><br /></div>
<div><br /></div>
<div><br /></div>
<h2>可靠性探究</h2>
<div><br /></div>
<div>失效副本判定：</div><img src="./fig-84.webp" height="1018" width="1076" />
<div>
        follower副本将leader副本LEO之前的日志全部同步时，认为该followeer副本追赶上了leader副本，更新lastCaughtUpTimeMs标识，并通过定时任务检测lastCaughtUpTimeMs是否大于参数leader.replica.lag.time.max.ms；
</div>
<div><br /></div>
<div><br /></div>
<h3>LEO与HW</h3>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:756px;"
        width="756px">
<colgroup>
<col style="width: 319px;" />
<col style="width: 437px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-85.webp" height="372" width="692" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-86.webp" height="378" width="700" />
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>起始状态，follower向leader拉取消息，拉取请求中带有自身的LEO</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>leader返回给follower相应的消息，带有自身的HW</div>
<p>HW算法是比较自身的LEO和leader传来的HW，取较小值做HW</p>
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-87.webp" height="372" width="702" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-88.webp" height="370" width="712" />
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><br /></div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>此时HW=3</div>
</td>
</tr>
</tbody>
</table>
<div>对于LEO，leader记录所有节点的LEO，follower只记录自身的LEO；</div>
<div>对于HW，每个节点都只记录自身的HW；</div>
<div><br /></div>
<div><br /></div>
<h3>Leader Epoch</h3>
<div>问题一：数据丢失</div>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:760px;"
        width="760px">
<colgroup>
<col style="width: 406px;" />
<col style="width: 354px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-89.webp" height="342" width="952" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>leader：B 两条消息、HW=2</div>
<p>follower：A 两条消息，HW=1</p>
<p>follower的HW从1更新到2需要拉取一次消息</p>
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-90.webp" height="300" width="942" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>在follower将HW从1更新到2期间A重启</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-91.webp" height="332" width="888" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>此时B宕机，这样A就选举成新的leader，但此时HW是1，消息m2就丢失了</div>
</td>
</tr>
</tbody>
</table>
<div>问题二：数据不一致</div>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:758px;"
        width="758px">
<colgroup>
<col style="width: 407px;" />
<col style="width: 351px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-92.webp" height="320" width="920" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>leader：A </div>
<p>follower：B </p>
<p>此时A、B全部宕机</p>
<div><br /></div>
<div><br /></div>
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-93.webp" height="328" width="922" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>B先上线，选取成新的leader</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-94.webp" height="306" width="922" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>B收到新的消息m3，此时A上线，两者HW一致，到消息不一致</div>
</td>
</tr>
</tbody>
</table>
<div><br /></div>
<div>leader epoch：leader的纪元信息，每当leader变更一次，leader epoch的值就会加1</div>
<div>StartOffset：当前leader epoch下写入的第一条消息的偏移量</div>
<div><br /></div>
<div>数据丢失解决：</div>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:758px;"
        width="758px">
<colgroup>
<col style="width: 393px;" />
<col style="width: 365px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-95.webp" height="398" width="990" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-96.webp" height="448" width="920" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>A重启时，会向leader请求，查找当前leader epoch对应的start offset，也就是leader epoch A对应的LEO</div>
<div><br /></div>
<div><br /></div>
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-97.webp" height="432" width="924" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>此时A收到2后发现与当前的LEO相同，也就不需要截断日志了</div>
</td>
</tr>
</tbody>
</table>
<div><br /></div>
<div>数据不一致解决：</div>
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:760px;"
        width="760px">
<colgroup>
<col style="width: 427px;" />
<col style="width: 333px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-98.webp" height="368" width="892" />
<div><br /></div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-99.webp" height="378" width="912" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>B写入消息m3，将LEO和HW更新至2，此时LeaderEpoch已经从LE0增至LE1了</div>
<div><br /></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<img src="./fig-100.webp" height="480" width="928" />
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>A 恢复过来成为 follower 并向 B 发送 OffsetsForLeaderEpochRequest 请求，此时 A</div>
<p>的 LeaderEpoch 为 LEO 。 B 根据 LEO 查询到对应的 offset 为 1 并返回给 A, A 就截断日志并删除了消息 m2</p>
</td>
</tr>
</tbody>
</table>
<div><br /></div>
<div><br /></div>
<div><br /></div>
<h3>为何不支持读写分离</h3>
<div>kafka只支持主写主读有以下几个优点：</div>
<ul>
<li>
<div>简化代码逻辑，减少出错的可能；</div>
</li>
<li>
<div>将负载粒度细化均摊，与主写从读相比，不仅负载效能更好，而且对用户可控；</div>
</li>
<li>
<div>没有延时的影响；</div>
</li>
<li>
<div>在副本稳定的情况下，不会出现数据不一致的情况；</div>
</li>
</ul>
<div><br /></div>
<div>kafka优秀的架构设计可以做到很大程度上的负载均衡，</div><img src="./fig-101.webp"
        height="750" width="1180" />
<table
        style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:588px;"
        width="588px">
<colgroup>
<col style="width: 215px;" />
<col style="width: 373px;" />
</colgroup>
<tbody>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><b>可能造成负载不均衡的情况</b></div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div><b>解决办法</b></div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>broker端的分区分配不均</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>主题创建的时候尽可能使分区分配均衡</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>生产者写入消息不均</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>主写从读也无法解决</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>消费者消费消息不均</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>主写从读也无法解决</div>
</td>
</tr>
<tr>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>leader副本切换不均</div>
</td>
<td
                    style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>优先副本选举</div>
</td>
</tr>
</tbody>
</table>
<div><br /></div>
<div>kafka的日志同步机制：</div>
<p>ISR模型 &amp; （f+1）个副本数的配置</p>
<div>在 Kafka 中动态维护着一个 ISR 集合，处于 ISR 集合内的节点保持与 leader 相同的高水位（HW），只有位列其中的副本才有资格被选为新的leader，写入消息时只有等到所有 ISR
        集合中的副本都确认收到之后才能被认为已经提交；</div>
<div>一个kafka分区的f+1个副本能够容忍最大f个节点失败；</div>
<div><br /></div>
<div><br /></div>
<div><br /></div>

