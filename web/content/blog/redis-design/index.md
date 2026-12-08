---
title: "redis的设计与实现"
date: 2023-07-30
summary: "《Redis 设计与实现》读书笔记：底层数据结构与对象、RDB / AOF 持久化与事件模型、复制、哨兵与集群。"
tags: ["Redis", "数据库", "读书笔记"]
draft: false
---

<!--?xml version="1.0" encoding="UTF-8"?-->

<h2><span style="font-size: 36px;">第一部分 数据结构和对象</span></h2>
<h3><span style="font-size: 24px;">SDS：</span></h3>
<img src="./fig-01.webp" height="298" width="734" />
<div>
   free：未分配空间；
</div>
<div>
   len：保存字符串长度；
</div>
<div>
   buf：char数组，最后一位保存’\0’
</div>
<div>
   与C字符串相比的优点：
</div>
<ol>
<li>
<div>
     常数复杂度获取字符串长度；
</div></li>
<li>
<div>
     杜绝缓冲区溢出；
</div></li>
<li>
<div>
     减少修改字符串时带来的内存充分配次数；
</div></li>
</ol>
<div>
   &nbsp;&nbsp; &nbsp;&nbsp;&nbsp; &nbsp;&nbsp; &nbsp;&nbsp;具体策略：
</div>
<ul>
<ul>
<li>
<div>
      空间预分配：对SDS修改时，除了给SDS分配len还要分配free；当len&lt;1MB时，free=len；否者len=1MB；
</div></li>
<li>
<div>
      惰性空间释放：当字符串缩短时，并不直接回收多出来的空间，而是由free接管；
</div></li>
</ul>
</ul>
<ol start="4">
<li>
<div>
     二进制安全：redis保存一系列二进制数据，来保证数据在写入时是什么样，读取时将是什么样；（c格式的字符串以空格’\0’表示结束，所以不能保存空格，而redis可以）
</div></li>
<li>
<div>
     兼容部分C字符串函数；
</div></li>
</ol>
<div>
<br />
</div>
<table style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:680px;" width="680px">
<colgroup>
<col style="width: 294px;" />
<col style="width: 386px;" />
</colgroup>
<tbody>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       C字符串
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       SDS
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       获取字符串长度的复杂度是O（N）
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       获取字符串长度的复杂度是O（1）
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       API不安全，可能会造成缓冲区溢出
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       API安全，不会造成缓冲区溢出
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       修改字符串长度N次必然会执行N次内存重分配
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       修改字符串长度N最多会执行N次内存重分配
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       只能保存文本数据
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       可以保存文本或者二进制数据
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       可以使用&lt;string.h&gt;库中的函数
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       可以使用部分&lt;string.h&gt;库中的部分函数
</div></td>
</tr>
</tbody>
</table>
<div>
<br />
</div>
<h3>链表：</h3>
<div>
   链表节点结构：
</div>
<img src="./fig-02.webp" height="172" width="1582" />
<div>
   链表结构：
</div>
<img src="./fig-03.webp" height="464" width="1446" />
<div>
   特性：双端、无环、带表头指针和表尾指针、带链表长度计数器、多态；
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<h3><span style="font-size: 24px;">字典：</span></h3>
<div>
   redis的字典使用哈希表作为底层实现，一个哈希表里面可以有多个哈希表节点，每个哈希表节点就保存了字典中的一个键值对；
</div>
<img src="./fig-04.webp" height="970" width="1772" />
<div>
<br />
</div>
<div>
   dict：
</div>
<div>
   type：指向dicType结构的指针，保存一系例用于操作特定类型键值对的函数；
</div>
<div>
   privdata：保存需要传给那些类型的特殊函数的可选参数；
</div>
<div>
   ht：包含两个项的数组，其中每一项是一个dictht哈希表，一般字典使用ht[0]，rehash时使用h[1]
</div>
<div>
   rehashidx：记录rehash的进度，若目前没有在rehash则是-1；
</div>
<div>
<br />
</div>
<h3>哈希表（dictht）：</h3>
<div>
   table：数组，每个元素指向一个键值对；
</div>
<div>
   size：容量；
</div>
<div>
   sizemask：size-1；
</div>
<div>
   used：存储键值对个数；
</div>
<div>
<br />
</div>
<div>
   哈希表节点结构（dictEntry）：
</div>
<img src="./fig-05.webp" height="544" width="568" />
<div>
<br />
</div>
<div>
   哈希算法：Redis使用MurmurHash2算法计算键的hash值；
</div>
<div>
<br />
</div>
<div>
   解决键冲突：Redis使用链地址法解决键冲突；
</div>
<div>
<br />
</div>
<div>
   rehash：
</div>
<div>
   扩展操作：ht[1]的大小是第一个大于等于ht[0].used*2的（2的n次方）
</div>
<div>
   收缩操作：ht[1]的大小是第一个大于等于ht[0].used的（2的n次方）
</div>
<div>
   以下情况会触发rehash：
</div>
<ol>
<li>
<div>
     服务器目前没有在执行BGSAVE命令或BGREWRITEAOF命令，且哈希表的负载因子大于等于1；
</div></li>
<li>
<div>
     服务器目前正在在执行BGSAVE命令或BGREWRITEAOF命令，且哈希表的负载因子大于等于5；
</div></li>
<li>
<div>
     哈希表的负载因子小于0.1时，自动执行收缩操作；
</div></li>
</ol>
<div>
   负载因子=哈希表已保存节点数量/哈希表大小
</div>
<div>
   rehash的过程不是一次性、集中式的完成的，而是分多次、渐进式的完成的；使用rehashidx记录rehash进行到了哪一个key，待将h[0]中的key迁移到h[1]上后，rehashidx置-1，rehash过程中新添加的key一律添加到h[1]中；
</div>
<div>
<br />
</div>
<div>
   redis中的字典使用哈希表作为底层实现，每个字典有两个哈希表，一个平时使用，另一个仅在rehash时使用；
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<h3>跳表：</h3>
<div>
   一种有序数据结构，通过在每个节点中维持多个指向其他节点的指针，从而达到快速访问节点的目的；
</div>
<img src="./fig-06.webp" height="530" width="1394" />
<div>
   header：跳表头节点
</div>
<div>
   tail：跳表尾节点
</div>
<div>
   level：跳表层数（每个跳跃表的层高都是1～32之间的随机数）
</div>
<div>
   length：跳表长度，即包含的节点数量
</div>
<div>
   层（L1、L2、L3）；
</div>
<div>
   BW：表示后退指针，指向位于当前节点的前一个节点；
</div>
<div>
   score：该节点的得分；
</div>
<div>
   成员对象（o1、o2、o3）：节点保存的对象；
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<h3>整数集合：</h3>
<div>
   当一个集合只包含整数值元素，且这个集合元素数量不多时，Redis使用整数集合作为集合键的底层实现，可以保存int16、int32、int64类型的元素；(有序无重复)
</div>
<img src="./fig-07.webp" height="376" width="428" />
<div>
   升级：当要将新元素添加到整数集合里时，且新元素的类型比整数集合内所有的元素的类型都要长时，整数集合要进行升级；
</div>
<div>
   升级新加入的元素一定在集合的开头或者末尾，扩容后要进行集合元素的复制；
</div>
<div>
   升级可以提升整数集合的灵活性，可以尽可能的节约内存；
</div>
<div>
   （不支持降级）
</div>
<div>
<br />
</div>
<h3>压缩链表：</h3>
<div>
   是列表键和哈希键的底层实现之一，当一个列表键只包含少量列表项，且每个列表项是小整数或长度比较短的字符串，此时Redis就会使用压缩列表做列表键的底层实现；
   链表中的前后指针对内存消耗比较严重，当链表中元素较少时redis使用压缩链表节省内存。
</div>
<img src="./fig-08.webp" height="564" width="1682" />
<div>
<br />
</div>
<div>
   压缩链表的节点：
</div>
<img src="./fig-09.webp" height="76" width="890" />
<div>
   previous_entry_length：以字节为单位记录前一个节点占了多少字节，起到前置指针的作用，进行反向遍历；（前一节点的长度小于254字节则用1字节长度空间来保存；前一节点的长度大于等于254字节则用5字节长的空间来保存）
</div>
<div>
   encoding：记录节点的content属性保存数据的类型及长度；
</div>
<div>
   content：保存节点的值，可以是字节数组或整数；
</div>
<div>
   连锁更新问题：
   上面说过previous_entry_length可能是是1字节或者5字节，想象一个极端情况，目前链表中所有节点全是253字节大小，在链表头部添加一个长度是256字节的节点，这时链表原来的头部节点会因为previous_entry_length从1字节更新到5字节导致节点的长度增加，从而连锁影响后面所有的节点更新previous_entry_length，这就是连锁更新问题；不过在实际生产环境中这种情况比较少见。
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<h3>对象：</h3>
<div>
   字段：
</div>
<ol>
<li>
<div>
     type：类型；
</div></li>
<li>
<div>
     encoding：编码方式；
</div></li>
<li>
<div>
     ptr：指向实际对象的指针；
</div></li>
<li>
<div>
     refcount：引用计数；
</div></li>
<li>
<div>
     lru：最后使用的时间；（OBJECT IDLETIME指令查看）
</div></li>
</ol>
<img src="./fig-10.webp" height="436" width="578" />
<img src="./fig-11.webp" height="436" width="662" />
<div>
   每种类型的对象都至少使用了两种不同的编码：（OBJECT ENCODING命令查看）
</div>
<img src="./fig-12.webp" height="746" width="1684" />
<div>
<br />
</div>
<h3>字符串对象：</h3>
<div>
   字符串对象的编码可以是int、raw、或embstr；
</div>
<div>
   字符串对象时Redis五种类型的对象中唯一一种会被其他四种类型对象嵌套的对象；
</div>
<div>
<br />
</div>
<table style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:753px;" width="753px">
<colgroup>
<col style="width: 77px;" />
<col style="width: 382px;" />
<col style="width: 294px;" />
</colgroup>
<tbody>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       类型
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       条件
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       备注
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       int
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       字符串对象保存整数值
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       raw
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       字符串对象保存字符串值，字符串值长度大于32字节
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       调用两次内存分配，分别创建redisObject和sdshdr
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       embstr
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       字符串对象保存字符串值，字符串值长度小于等于32字节
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       调用一次内存分配函数，分配一块连续的空间，依次包含redisObject和sdshdr
</div></td>
</tr>
</tbody>
</table>
<img src="./fig-13.webp" height="128" width="1098" />
<div>
<br />
</div>
<div>
   Int和embstr编码的字符串在条件满足的时候可转换成raw；
</div>
<div>
   向一个int编码的字符串APPEND一个字符串值的时候，会转换成raw；
</div>
<div>
   修改embstr编码的字符串时，总会转换成raw，后再进行修改l；
</div>
<div>
<br />
</div>
<img src="./fig-14.webp" height="1632" width="1690" />
<div>
<br />
</div>
<div>
<br />
</div>
<h3>列表对象：</h3>
<div>
   列表对象的编码可以是ziplist或linkedlist；
</div>
<div>
<br />
</div>
<div>
   ziplist编码的列表对象使用压缩列表作为底层实现；
</div>
<div>
   条件：（两个条件的上限值可以通过配置文件修改）
</div>
<ol>
<li>
<div>
     列表对象保存的所有字符串元素的长度都小于64字节；
</div></li>
<li>
<div>
     列表对象保存的元素数量小于512个；
</div></li>
</ol>
<img src="./fig-15.webp" height="374" width="1486" />
<div>
<br />
</div>
<div>
   linkedlist编码的列表使用双端列表作底层实现，每个双端链表节点都保存了一个字符串对象，而每个字符串对象都保存了一个列表元素；
</div>
<img src="./fig-16.webp" height="346" width="1630" />
<div>
<br />
</div>
<div>
   列表命令实现：
</div>
<img src="./fig-17.webp" height="1446" width="1688" />
<div>
<br />
</div>
<h3>哈希对象：</h3>
<div>
   哈希对象的编码可以是ziplist或hashtable；
</div>
<div>
<br />
</div>
<div>
   使用ziplist时，有新的键值对要加入哈希对象时，先将保存键的压缩列表节点推入到压缩列表表尾，再将保存值的节点推入到压缩列表表尾；
</div>
<div>
   条件：
</div>
<ol>
<li>
<div>
     所有键值对的键和值的字符串长度都小于64字节；
</div></li>
<li>
<div>
     保存的键值对个数小于512；
</div></li>
</ol>
<img src="./fig-18.webp" height="402" width="690" />
<img src="./fig-19.webp" height="188" width="1642" />
<div>
<br />
</div>
<div>
   使用hashtable时：
</div>
<img src="./fig-20.webp" height="634" width="1006" />
<div>
<br />
</div>
<div>
   命令实现：
</div>
<img src="./fig-21.webp" height="1114" width="1692" />
<div>
<br />
</div>
<div>
<br />
</div>
<h3>集合对象：</h3>
<div>
   集合对象的编码可以是intset或hashtable；
</div>
<div>
<br />
</div>
<div>
   使用intset时，
</div>
<div>
   条件：
</div>
<ol>
<li>
<div>
     集合对象保存的元素都是整数值；
</div></li>
<li>
<div>
     集合对象保存的元素个数小于512；
</div></li>
</ol>
<img src="./fig-22.webp" height="356" width="1234" />
<div>
<br />
</div>
<div>
   使用hashtable时，
</div>
<img src="./fig-23.webp" height="386" width="916" />
<div>
<br />
</div>
<div>
   命令实现：
</div>
<img src="./fig-24.webp" height="1056" width="1686" />
<div>
<br />
</div>
<h3>有续集合对象：</h3>
<div>
   编码可以是ziplist或skiplist；
</div>
<div>
<br />
</div>
<div>
   使用ziplist时，每个集合元素使用两个紧挨在一起的压缩列表节点保存，第一个存储值，第二个存储得分；
</div>
<div>
   条件：
</div>
<ol>
<li>
<div>
     元素数量小于128；
</div></li>
<li>
<div>
     所有元素成员的长度都小于64字节；
</div></li>
</ol>
<div>
<br />
</div>
<div>
   使用skiplist时，使用zset结构作为底层实现，一个zset结构同时包含一个字典和一个跳跃表；
</div>
<img src="./fig-25.webp" height="428" width="862" />
<img src="./fig-26.webp" height="938" width="1642" />
<div>
   字典结构的键是对象，值是得分；
</div>
<div>
   跳表结构的object保存对象，score保存得分；
</div>
<div>
   字典和跳表的对象和得分都共享指针，不会有重复对象；
</div>
  为什么要同时使用字典和跳表？
  使用字典可以以 O(1) 复杂度查找成员的分值，如ZSCORE指令；
  使用跳表对范围类型的查找更友好，如ZRANGE、ZRANK；
<div>
<br />
</div>
<div>
   命令实现：
</div>
<img src="./fig-27.webp" height="1482" width="1682" />
<div>
<br />
</div>
<div>
   Redis只对包含整数值对字符串对象进行共享，因为对比包含字符串值的字符串对象的时间复杂度较高，会消耗cpu资源；
</div>
<h2>第二部分 单机数据库的实现</h2>
<h3>一、数据库</h3>
<div>
   Redis服务器将所有数据库都保存在服务器状态redis.h/redisServer结构的db数组中，db数组的每个项都是一个redis.h/redisDb结构，每个redisDb结构代表一个数据库；
</div>
<div>
   初始化服务器时会根据dbnum属性决定创建多少个数据库，dbnum属性由database选项决定，默认是16；
</div>
<div>
<br />
</div>
<div>
   默认情况下，Redis客户端的目标数据库是0号数据库，可以通过SELECT指令切换目标数据库；
</div>
<img src="./fig-28.webp" height="560" width="972" />
<div>
<br />
</div>
<div>
<br />
</div>
<div>
   Redis是键值对数据库服务器，其中redisDb的dict字典存储了数据库中所有的键值对，将这个字典称作键空间；
</div>
<img src="./fig-29.webp" height="840" width="1612" />
<div>
<br />
</div>
<div>
   通过EXPIRE和PEXPPIRE命令，可以以秒或毫秒精度为数据库中的某个键设置生存时间；
</div>
<div>
   通过EXPIREAT和PEXPIREAT命令，可以以秒或毫秒精度为数据库中的某个键设置过期时间；
</div>
<img src="./fig-30.webp" height="316" width="454" />
<div>
   这几个命令底层都是转换成PEXPIREAT进行实现；
</div>
<ul>
<li>
<div>
     PERSIST命令可以移除一个键的过期时间；
</div></li>
<li>
<div>
     TTL命令以秒为单位返回键的剩余生存时间，PTTL命令以毫秒为单位返回键的剩余生存时间；
</div></li>
</ul>
<div>
<br />
</div>
<div>
   redisDb结构的expires字典保存了数据库中所有键的过期时间，称这个字典——过期字典；
</div>
<img src="./fig-31.webp" height="1150" width="1516" />
<div>
   dict和expires的键对象也是指向同一个对象（图中是为了表示方便），不会有空间浪费；
</div>
<div>
<br />
</div>
<div>
   过期键删除策略：
</div>
<ul>
<li>
<div>
     定时删除：设置键的过期时间的同时，创建一个定时器，让定时器在键的过期时间来临时，立即执行对键的删除操作；（对内存友好，对cpu不友好）时间事件的实现方式是无需链表，查找事件的时间复杂度是O(N)；
</div></li>
<li>
<div>
     惰性删除：放任过期不管，每次从键空间获取键时，检查是否过期，来决定是否删除；（cpu友好，内存不友好）
</div></li>
<li>
<div>
     定时删除：每隔一段时间，检查数据库，删除过期键，删除过期键的个数和要检查多少个数据库由算法决定；
</div></li>
</ul>
<div>
<br />
</div>
<div>
   RDB持久化，在执行SAVE或BGSAVE命令时，程序会对数据库中的键进行检查，已过期的键不会被保存到新创建的RDB文件。载入RDB文件时，若服务器是主服务器，载入RDB文件时，会对文件中保存的键进行检查，忽略过期的键；若服务器是从服务器，则不会检查，无论是否过期都会载入数据库，但在主从数据同步的时候，从数据库的数据会被清空，因此过期键对载入RDB文件的从服务器也不会产生影响；
</div>
<div>
<br />
</div>
<div>
   AOF持久化，AOF文件不会因为未删除的过期键而产生任何影响，当过期键被惰性删除或定期删除后，程序会向AOF文件追加一条DEL文件，显式记录该键已被删除；
</div>
<div>
   AOF文件重写时，程序会进行检查，已过期的键不会写入AOF文件；
</div>
<div>
   主服务器控制从服务器统一删除过期的键，保证主从一致；
</div>
<div>
<br />
</div>
<h3>二、RDB持久化</h3>
<div>
   保存数据库中的键值对来记录数据库状态的不同；
</div>
<div>
   RDB的载入是在服务器启动时自动执行的，Redis没有专门用于载入RDB文件的命令；
</div>
<div>
<br />
</div>
<div>
   SAVE命令可以生成RDB文件，该命令会阻塞Redis服务器进程，直到RDB文件创建完毕为止；
</div>
<div>
   BGSAVE命令也可以生成RDB文件，会派生出一个子进程，子进程负责创建RDB文件，服务器进程（父进程）继续处理命令请求；
</div>
<div>
<br />
</div>
<img src="./fig-32.webp" height="508" width="670" />
<div>
   优先使用AOF持久护功能；
</div>
<div>
<br />
</div>
<div>
   BGSAVE指令执行期间，服务器拒绝SAVE和BGREWRITEAOF（在BGSAVE执行完毕后执行）；
</div>
<div>
<br />
</div>
<img src="./fig-33.webp" height="470" width="1310" />
<div>
   saveparams：自动保存参数；
</div>
<div>
   dirty：上次保存到现在数据变更次数；
</div>
<div>
   lastsave：上次执行保存操作的时间；
</div>
<div>
   （Redis每隔100ms检查一次save设置的保存条件是否满足）
</div>
<div>
<br />
</div>
<div>
   RDB文件结构：
</div>
<div>
<br />
</div>
<table style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:811px;" width="811px">
<colgroup>
<col style="width: 130px;" />
<col style="width: 130px;" />
<col style="width: 140px;" />
<col style="width: 411px;" />
</colgroup>
<tbody>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       结构
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       大小
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       值
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       用途
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       REDIS
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       5字节
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       ”REDIS“
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       快速检查载入的文件是否是RDB文件
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       db_version
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       4字节
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       字符串表示的整数
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       记录RDB文件的版本号
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       databases
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       包含零个或多个数据库，以及各个数据库中的键值对数据
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       EOF
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       1字节
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       标志RDB正文结束
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       check_sum
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       8字节
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       无符号整数
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       前四部分计算得出的校验和，检查RDB文件是否存坏
</div></td>
</tr>
</tbody>
</table>
<div>
   每个非空数据库在RDB文件中都可以保存为SELECTDB（1字节）、db_number（1、2、5字节，保存数据库号码）、key_value_pairs（保存数据库所有键值对数据）三部分；
</div>
<div>
<br />
</div>
<img src="./fig-34.webp" height="70" width="1664" />
<img src="./fig-35.webp" height="70" width="876" />
<div>
<br />
</div>
<div>
<br />
</div>
<h3>三、AOF持久化</h3>
<div>
   保存Redis服务器所执行的写命令来记录数据库状态；
</div>
<div>
<br />
</div>
<div>
   AOF持久化功能的实现分成命令追加、文件写入、文件同步三个步骤；
</div>
<ul>
<li>
<div>
     命令追加：服务器执行完写命令后，会以协议格式将被执行的写命令添加到服务器状态的aof_buf缓冲区的末尾；
</div></li>
<li>
<div>
     文件写入和同步：Redis的服务器进程是一个事件循环，文件事件负责接收客户端的命令请求，并发送回复，时间事件负责执行需要定时的函数；
</div></li>
</ul>
<img src="./fig-36.webp" height="492" width="1776" />
<div>
   默认everysec；
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<div>
   AOF重写：
</div>
<div>
   实现原理：Redis从数据库中读取现在的值，然后用一条命令去记录键值对，代替之前记录这个键值对的多条命令；
</div>
<div>
   处理列表、哈希表、集合、有序集合时，若一个集合键包含了超过64个元素，会用多条SADD指令记录这个集合，每条指令设置的元素数量是64个；
</div>
<div>
<br />
</div>
<div>
   Redis使用子进程来进行aof重写，重写期间，主进程需要：
</div>
<ol>
<li>
<div>
     执行客户端发来的命令；
</div></li>
<li>
<div>
     将执行后的命令追加到AOF缓冲区；
</div></li>
<li>
<div>
     将执行后的命令追加到AOF重写缓冲区；
</div></li>
</ol>
<img src="./fig-37.webp" height="382" width="1036" />
<div>
   子进程写完向服务器进程发送信号后，服务器进程会将保存在AOF缓冲区的命令追加到AOF文件的末尾；
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<h3>四、事件</h3>
<div>
   文件事件：对套接字操作的抽象，当套接字变成可应答、可读、可写时，相应的文件事件就会出现；
</div>
<img src="./fig-38.webp" height="688" width="908" />
<div>
   当一个套接字准备好执行连接应答、写入、读取、关闭等操作时，就会产生一个文件事件，多个文件事件可能并发的出现，I/O多路复用程序将所有产生事件的套接字放在一个队列里，以有序、同步每次一个套接字的方式向事件分配器传送套接字；
</div>
<img src="./fig-39.webp" height="174" width="1510" />
<img src="./fig-40.webp" height="288" width="844" />
<div>
   一个套接字又可读又可写的时候，服务器先读套接字，后写套接字。
</div>
<div>
<br />
</div>
<ul>
<li>
<div>
     连接应答处理器
</div></li>
</ul>
<img src="./fig-41.webp" height="256" width="926" />
<ul>
<li>
<div>
     命令请求处理器
</div></li>
</ul>
<img src="./fig-42.webp" height="256" width="926" />
<ul>
<li>
<div>
     命令回复处理器
</div></li>
</ul>
<img src="./fig-43.webp" height="256" width="860" />
<ul>
<li>
<div>
     一次完整的客户端与服务器连接事件实例
</div></li>
</ul>
<img src="./fig-44.webp" height="536" width="766" />
<div>
<br />
</div>
<div>
   时间事件：定时事件、周期事件
</div>
<div>
   服务器将所有的时间事件放到一个无序链表中，每当时间事件执行器运行时，遍历链表查找已到达的时间事件，调用相应的事件处理器；（正常模式中使用serverCron一个时间事件、benchmark模式下只使用两个时间事件，因此无序链表并不影响性能）
</div>
<div>
<br />
</div>
<div>
   serverCron函数工作：
</div>
<ul>
<li>
<div>
     更新服务器的各类统计信息，比如时间信息、内存占用、数据库占用情况等；
</div></li>
<li>
<div>
     清理数据库中的过期键值对；
</div></li>
<li>
<div>
     关闭和清理连接失效的客户端；
</div></li>
<li>
<div>
     尝试进行AOF或RDB持久化操作；
</div></li>
<li>
<div>
     若服务器是主服务器，那么对从服务器进行定期同步；
</div></li>
<li>
<div>
     如果处于集群模式，对集群进行定期同步和连接测试；
</div></li>
</ul>
<div>
<br />
</div>
<div>
   事件调度：
</div>
<img src="./fig-45.webp" height="656" width="854" />
<div>
   服务器在处理完文件事件时，若还没有时间事件到达，则继续处理文件事件，随着文件事件的执行，时间到达有时间事件触发，这时开始处理时间事件；（因此时间事件的处理时间通常会比设定的到达时间晚一些）
</div>
<div>
   处理事件的过程时同步、有序、原子的，不会抢占，若某个事件执行事件过长，为了防止饥饿，事件会主动让出执行权，对于耗时的持久化操作会放在子线程或子进程执行；
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<h3>五、客户端</h3>
<div>
   服务器为连接的客户端建立了相应的redisClient结构（客户端状态），保存客户端状态信息，及执行相关功能时需要用到的数据结构；
</div>
<div>
   Redis服务器状态结构的clients属性是一个链表，保存所有与服务器连接的客户端的状态结构：
</div>
<img src="./fig-46.webp" height="264" width="1474" />
<div>
<br />
</div>
<div>
<br />
</div>
<table style="--en-fitwindow:false;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:1577px;" width="1577px">
<colgroup>
<col style="width: 283px;" />
<col style="width: 109px;" />
<col style="width: 92px;" />
<col style="width: 206px;" />
<col style="width: 94px;" />
<col style="width: 793px;" />
</colgroup>
<tbody>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       字段名
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       含义
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       内容
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       功能
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       查看指令
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       备注
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       fd
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       套接字描述符
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       -1或大于-1的数
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       记录客户端正在使用的套接字描述符
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       CLENT list
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       伪客户端（载入AOF文件、执行Lua脚本中包含的Redis命令）的fd是-1，普通客户端的fd是大于-1的整数
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       name
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       名字
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       记录客户端名字
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       CLENT list
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       默认没有名字，需要设置（CLENT setname）
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       flags
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       标志
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       记录客户端的角色及所处的状态
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       sds querybuf
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       输入缓冲区
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       SDS值
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       保存客户端发送的命令请求
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       其大小会根据输入内容动态的扩大或缩小，但不能超过1GB，否则服务器会关闭这个客户端
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       robj **argv
</div>
<div>
       Int argc
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       命令与命令参数
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       数组
</div>
<div>
       int
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       记录命令参数及命令参数的个数
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><img src="./fig-47.webp" height="384" width="1242" /></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       redisCommand *cmd
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       命令执行函数
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       cmd
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><img src="./fig-48.webp" height="546" width="1558" /></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       固定大小：
</div>
<div>
       char buf[REDIS_REPLY_CHUNK_BYTES]
</div>
<div>
       int bufpos
</div>
<div>
<br />
</div>
<div>
       可变大小：
</div>
<div>
       List *reply
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       输出缓冲区
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       执行命令所得的命令回复会被保存到输出缓冲区，每个客户端都有两个输出缓冲区可用，一个大小固定（16kb），一个大小可变（硬性限制/软性限制）
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><img src="./fig-49.webp" height="346" width="950" /><img src="./fig-50.webp" height="218" width="1416" /></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       int authenticated
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       身份验证
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       int
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       记录客户端是否通过了身份验证
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       0-&gt;未通过
</div>
<div>
       1-&gt;通过
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       ctime
</div>
<div>
       lastinteraction
</div>
<div>
       ob
<span style="font-family: unset;">ug_soft_limit_reached_time</span>
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       时间
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<ul>
<li>
<div>
         计算客户端和服务器连接了多少秒；
</div></li>
<li>
<div>
         客户端与服务器最后一次进行互动的时间；
</div></li>
<li>
<div>
         输出缓冲区第一次到达软性限制的时间
</div></li>
</ul>
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
<br />
</div></td>
</tr>
</tbody>
</table>
<div>
   硬性限制：
</div>
<div>
   输出缓冲区超过了硬性限制的大小，立即关闭；
</div>
<div>
   软性限制：
</div>
<div>
   超过软性限制大小，但没超过软性限制，记录到达软性限制的起止时间，若一直超出软性限制，且持续时长超过设定时长则关闭客户端；
</div>
<div>
<br />
</div>
<div>
<span style="font-family: unset;">设置指令：</span>
</div>
<ul>
<li>
<div>
     设置普通客户端：client-buffer-limit normal 0 0 0
</div></li>
<li>
<div>
     设置从服务器客户端：client-buffer-limit slave 256mb 64mb 60
</div></li>
<li>
<div>
     设置将执行发布与订阅客户端:client-buffer-limit pubsub 0 0 0
</div></li>
</ul>
<div>
<br />
</div>
<div>
<br />
</div>
<h3>六、服务器</h3>
<div>
<br />
</div>
<div>
   命令执行步骤：
</div>
<ol>
<li>
<div>
     查找命令实现：根据客户端状态的argv[0]参数，在命令表中查找参数所指定的命令，并将找到的命令保存到客户端状态的cmd属性里；
</div></li>
<li>
<div>
     执行预备操作：校验参数、鉴权、校验服务器状态等；
</div></li>
<li>
<div>
     调用命令等实现函数：前面的操作已经把将要执行命令的实现保存到了客户端状态的cmd里，将命令的参数保存到了客户端状态的argv里，将命令的参数个数保存到了客户端状态的argv里，接下来只需要执行
<span style="font-family: unset;">client-&gt;cmd-&gt;proc(client)即可；</span>
</div></li>
<li>
<div>
     执行后续工作：慢查询日志功能、根据指令耗费时长更新redisCommand的milliseconds属性、AOF持久化、主从复制；
</div></li>
<li>
<div>
     将命令回复发送给客户端：服务器将命令回复保存在客户端的输出状态缓冲区，并为客户端的套接字关联命令回复处理器，当客户端的套接字编程可写状态时，执行命令回复处理器，将保存在缓冲区的命令回复发送给客户端；
</div></li>
</ol>
<div>
<br />
</div>
<div>
   serverCron函数：（每隔100ms执行一次，负责管理服务器的资源）
</div>
<ol>
<li>
<div>
     更新服务器时间缓存；
</div></li>
<li>
<div>
     更新LRU时钟；
</div></li>
<li>
<div>
     更新服务器每秒执行命令次数；
</div></li>
<li>
<div>
     更新服务器内存峰值记录；
</div></li>
<li>
<div>
     处理SIGTERM信号；（关闭服务器，并在关闭前进行RDB持久化操作）
</div></li>
<li>
<div>
     管理客户端资源；
</div></li>
<li>
<div>
     管理数据库资源；
</div></li>
<li>
<div>
     执行被延迟的BGREWRITEOF；
</div></li>
<li>
<div>
     检查持久化操作的运行状态；
</div></li>
<li>
<div>
     将AOF缓冲区中的内容写入AOF文件
</div></li>
<li>
<div>
     关闭输出缓冲区大小超出限制的客户端
</div></li>
<li>
<div>
     增加cronloops（记录serverCron函数执行次数）计数器
</div></li>
</ol>
<div>
<br />
</div>
<div>
   初始化服务器：
</div>
<ul>
<li>
<div>
     初始化服务器状态结构（调用initServerConfig函数）
</div></li>
<ol>
<li>
<div>
      设置服务器的运行ID；
</div></li>
<li>
<div>
      设置服务器的默认运行频率；
</div></li>
<li>
<div>
      设置服务器的默认文件路径；
</div></li>
<li>
<div>
      设置服务器的运行架构；
</div></li>
<li>
<div>
      设置服务器的默认RDB持久化条件和AOF持久化条件；
</div></li>
<li>
<div>
      初始化服务器的LRU时钟；
</div></li>
<li>
<div>
      创建命令表；
</div></li>
</ol>
<li>
<div>
     载入配置选项（redis.conf文件）：默认端口6379，默认数据库数量16
</div></li>
<li>
<div>
     初始化服务器数据结构（调用initServer函数）
</div></li>
<li>
<div>
     还原数据库状态：载入RDB文件或AOF文件，根据文件记录的内容还原服务器的数据库状态
</div></li>
<li>
<div>
     执行事件循环
</div></li>
</ul>
<div>
<br />
</div>
<h2>第三部分 多机数据库的实现</h2>
<h3>一、复制</h3>
<div>
   同步：将从服务器的数据库状态更新至主服务器当前所处的数据库状态；
</div>
<img src="./fig-51.webp" height="258" width="510" />
<div>
   部分重同步：从服务器掉线重连后的同步操作；
</div>
<img src="./fig-52.webp" height="320" width="706" />
<div>
   实现：
</div>
<ol>
<li>
<div>
     主从服务器的复制偏移量：主从服务器分别维护一个复制偏移量，记录主从同步情况；
</div></li>
<li>
<div>
     主服务器的复制积压缓冲区：固定大小（1mb）的先入先出队列，若掉线期间需要同步的指令溢出了缓冲区则需要全量复制，否则可以将缓冲区的数据同步给从服务器，缓冲区的大小设置成（2*短线重连所需时间（s）*主服务器平均每秒产生的写命令数量）合适；
</div></li>
<li>
<div>
     服务器的运行ID：记录是否是主从服务器关系；
</div></li>
</ol>
<div>
   PSYNC指令执行：
</div>
<img src="./fig-53.webp" height="1008" width="1282" />
<div>
<br />
</div>
<div>
   命令传播：主服务器将造成主从服务器不一致的写命令传播至从服务器，使主从服务器再次回到一致状态；
</div>
<div>
<br />
</div>
<div>
   复制的实现：
</div>
<div>
   向从服务器发送SLAVEOF指令，可以让一个从服务器去复制一个主服务器，复制的步骤如下：
</div>
<ol>
<li>
<div>
     设置主服务器的地址和端口；
</div></li>
<li>
<div>
     建立套接字连接；
</div></li>
<li>
<div>
     从服务器向主服务器发送PING命令；
</div></li>
<li>
<div>
     身份验证；
</div></li>
<li>
<div>
     从服务器向主服务器发送监听端口号；
</div></li>
<li>
<div>
     从服务器向主服务器发送PSYNC命令，执行同步操作；
</div></li>
<li>
<div>
     命令传播；
</div></li>
</ol>
<img src="./fig-54.webp" height="1056" width="1106" />
<div>
<br />
</div>
<div>
   心跳检测：
</div>
<div>
   命令传播阶段，从服务器默认以每秒一次的频率，向主服务器发送命令，作用如下：
</div>
<ol>
<li>
<div>
     检测主从服务器的网络连接状态；
</div></li>
<li>
<div>
     辅助实现mini-slaves选项；（防止主服务器在不安全的情况下执行写命令）
</div></li>
<li>
<div>
     检测命令丢失；
</div></li>
</ol>
<div>
<br />
</div>
<div>
<br />
</div>
<h3>二、Sentinel（哨兵）</h3>
<img src="./fig-55.webp" height="660" width="914" />
<div>
   Sentinel服务器启动：
</div>
<ul>
<li>
<div>
     初始化服务器：Sentinel本质上只是一个运行在特殊模式下的Redis服务器
</div></li>
</ul>
<img src="./fig-56.webp" height="1022" width="1778" />
<ul>
<li>
<div>
     使用Sentinel专用代码：将一部分普通Redis服务器使用的代码替换成Sentinel专用代码；
</div></li>
<li>
<div>
     初始化Sentinel状态：初始化sentinelState结构，保存服务器中所有和Sentinel功能有关的状态；
</div></li>
<li>
<div>
     初始化Sentinel状态的master属性，masters字典记录了所有被Sentinel监视的主服务器的相关信息；
</div></li>
<li>
<div>
     创建连向主服务器的网络连接，命令连接、订阅连接
</div></li>
</ul>
<div>
<br />
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<div>
   获取主服务器信息：
</div>
<div>
   Sentinel默认以每10s一次的频率，通过命令连接向监视的主服务器发送INFO命令，并通过分析INFO命令的回复获取主服务器的当前信息，包括主服务器本身信息和从服务器信息
</div>
<img src="./fig-57.webp" height="1014" width="1772" />
<div>
<br />
</div>
<div>
   获取从服务器信息：
</div>
<div>
   Sentinel创建连接到从服务器的命令连接和订阅连接，默认10s一次向从服务器发送INFO指令，得到以下信息：
</div>
<ul>
<li>
<div>
     从服务器的运行ID
</div></li>
<li>
<div>
     从服务器的角色
</div></li>
<li>
<div>
     从服务器的IP地址，一起主服务器的端口号
</div></li>
<li>
<div>
     从服务器的连接状态
</div></li>
<li>
<div>
     从服务器的优先级
</div></li>
<li>
<div>
     从服务器的复制偏移量
</div></li>
</ul>
<img src="./fig-58.webp" height="624" width="938" />
<div>
<br />
</div>
<div>
   向主服务器和从服务器发送信息：
</div>
<div>
   默认Sentinel以2s一次的频率，通过命令连接向所有被监视的主服务器和从服务器的__sentinel__:hello频道发送命令；
</div>
<div>
<br />
</div>
<div>
   接收来自主服务器和从服务器的频道信息
</div>
<div>
   通过订阅连接接收__sentinel__:hello频道的信息；
</div>
<img src="./fig-59.webp" height="334" width="938" />
<div>
<br />
</div>
<div>
   更新sentinels字典
</div>
<div>
   Sentinel为主服务器创建的实例结构中的sentinels字典保存了除Sentinel本身外，所有同样监控这个主服务器的其他Sentinel的资料；
</div>
<img src="./fig-60.webp" height="838" width="1600" />
<div>
   创建连向其他Sentinel的命令连接
</div>
<div>
   当Sentinel通过频道信息发现一个新的Sentinel时，会为新Sentinel在字典中创建实例结构，还会创建一个连向新Sentinel的命令连接，新Sentinel也会创建连向这个Sentinel的命令连接，最终监视同一个主服务器的多个Sentinel将形成互相连接的网络；
</div>
<img src="./fig-61.webp" height="636" width="638" />
<div>
<br />
</div>
<div>
   检测主观下线状态：
</div>
<div>
   默认Sentinel会以1s一次的频率向所有与它创建命令连接的实例发送PING请求，判断实例是否在线；
</div>
<div>
<br />
</div>
<div>
   检查客观下线状态：
</div>
<div>
   Sentinel将一个主服务器判断主观下线后，会询问其他Sentinel，若接受到足够数量的下线判断后，Sentinel会将从服务器判定成客观下线，并对主服务器执行故障转移操作；
</div>
<div>
<br />
</div>
<div>
   选举领头Sentinel
</div>
<div>
   当一个主服务器判定成客观下线后，监视这个下线主服务器的各个Sentinel根据规则选举一个领头Sentinel进行故障迁移；（先到先得）
</div>
<div>
<br />
</div>
<div>
   重新选取主服务器
</div>
<div>
   领头Sentinel将所有从服务器保存到一个列表，筛选：
</div>
<ol>
<li>
<div>
     删除下线或断线的从服务器
</div></li>
<li>
<div>
     删除5s内没回复过领头Sentinel的从服务器
</div></li>
<li>
<div>
     删除所有与以下线主服务器连接断开超过down-after-millisecond*10s的从服务器
</div></li>
<li>
<div>
     根据优先级排序
</div></li>
<li>
<div>
     根据从服务器的复制偏移量排序
</div></li>
<li>
<div>
     选取运行ID最小的从服务器
</div></li>
</ol>
<div>
<br />
</div>
<h3>三、集群</h3>
<div>
   集群是Redis提供的分布式数据库方案，集群通过分片来进行数据共享，并提供复制和故障转移功能。
</div>
<div>
<br />
</div>
<div>
   集群数据结构：
</div>
<div>
   clusterNode记录自己的状态：
</div>
<img src="./fig-62.webp" height="898" width="970" />
<div>
   clusterLink记录连接节点所需的有关信息：
</div>
<img src="./fig-63.webp" height="540" width="934" />
<div>
   clusterState记录在当前节点的视角下，集群目前所处的状态：
</div>
<img src="./fig-64.webp" height="622" width="976" />
<div>
   整体存储情况：
</div>
<img src="./fig-65.webp" height="1642" width="1178" />
<div>
   节点的握手过程：
</div>
<img src="./fig-66.webp" height="256" width="934" />
<div>
<br />
</div>
<div>
   集群的整个数据库被分成16384个槽，每个键都属于这16384槽中的一个，节点使用
</div>
<ol>
<li>
<div>
     clusterNode.slots数组保存该节点处理哪些槽（位图，处理的槽置一）；
</div></li>
<li>
<div>
     slotsnum记录处理槽的个数；
</div></li>
<li>
<div>
     clusterStates.slots数组记录集群中16384个槽的指派信息，每个数组项都是一个指向clusterNode的指针；
</div></li>
</ol>
<img src="./fig-67.webp" height="660" width="1266" />
<div>
<br />
</div>
<p>给节点添加处理槽的指令：CLUSTER ADDSLOTS &lt;slot&gt; [slot … ]</p>
<p><br /></p>
<div>
   槽分配算法：CRC16(key) &amp; 16383
</div>
<div>
<br />
</div>
<div>
[为什么要槽位上限是16384](https://www.cnblogs.com/rjzheng/p/11430592.html)
文章里解释的很清楚，这里只说结论。由于节点间每秒都要发送心跳信息，若槽位上限是65535那么数据包中槽位的大小就要达到8k，浪费带宽。redis的作者认为1000个数据分片即1000个节点足够了，不建议节点数超过1000。因此使用16384作为槽位的上限，这样心跳数据包中的槽位字段2k就足够了。
</div>
<div>
   槽重新分片的流程：
</div>
<img src="./fig-68.webp" height="752" width="698" />
<div>
<br />
</div>
<div>
   ASK错误、MOVED错误：
</div>
<ul>
<li><p>ASK错误：节点正在进行重新分配，一部分的key移动到目标节点，一部分没有。若需要查找的key已经移动到目标节点，则会返回ASK错误指引客户端到负责该key的节点；是一种临时措施，客户端只会在接下来的一次命令请求中将关于槽i的请求发送至ASK所指示的节点；（cluster.migrating_slots_to记录正在迁移至其他节点的槽）</p></li>
<li><p>MOVED错误：指客户端请求的key不由当前节点负责，指引客户端到负责该key的节点；</p></li>
</ul>
<p><br /></p>
<div>
   向节点发送命令：CLUSTER REPLICATE &lt;node_id&gt;，可以让接收命令的节点成为node_id所指定节点的从节点；
</div>
<div>
<br />
</div>
<div>
   集群中的每个节点都会定期向集群中的其他节点发送PING消息，检测对方是否在线；
</div>
<div>
   若半数以上的节点认为该节点下线，则需要从其从节点中重新选取主节点，主节点的选取方式和Sentinel的方式类似，都是基于Raft算法的领头选举，下线节点的从节点向其他主节点请求成为新的主节点，其他主节点向第一个请求到达的从节点投票，若某个从节点所得票数过半，则成为新的主节点；
</div>
<div>
<br />
</div>
<div>
   消息：
</div>
<table style="--en-fitwindow:false;--en-headInfos:[{&quot;style&quot;:{},&quot;text&quot;:&quot;消息类型&quot;,&quot;cellStyle&quot;:{&quot;height&quot;:30},&quot;countType&quot;:&quot;count&quot;},{&quot;style&quot;:{},&quot;text&quot;:&quot;用途&quot;,&quot;cellStyle&quot;:{&quot;height&quot;:30},&quot;countType&quot;:&quot;count&quot;},{&quot;style&quot;:{},&quot;text&quot;:&quot;消息正文&quot;,&quot;cellStyle&quot;:{&quot;height&quot;:30},&quot;countType&quot;:&quot;count&quot;}];--en-showCount:false;--en-type:smarttable;border-left:1px solid #d9d9d9;border-top:1px solid #d9d9d9;border-collapse:collapse;width:683px;" width="683px">
<colgroup>
<col style="width: 190px;" />
<col style="width: 190px;" />
<col style="width: 303px;" />
</colgroup>
<thead>
<tr style="--en-compatible:true">
<td>消息类型</td>
<td>用途</td>
<td>消息正文</td>
</tr>
</thead>
<tbody>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613690;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       MEET消息
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613692;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       当发送者接到客户端发送的CLUSTER MEET请求时，发送者会向接受者发送MEET消息，请求接受者加入到发送者所处的集群中
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613696;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       发送者从自己的已知节点列表中随机选取两个节点，分别保存在两个clusterMsgDataGossip结构中；
</div>
<div>
       Gossip协议；
</div><img src="./fig-69.webp" height="638" width="746" /></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613701;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       PING消息
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613703;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       集群中每个节点每隔1s随机选取5个节点，选取最长时间没有发送过PING消息的节点发送PING消息，检测节点是否在线
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613707;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       同上
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613711;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       PONG消息
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613714;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       接受者收到MEET或PING消息时，回复PONG表示已收到；一个节点也可以通过向集群广播PONG消息，刷线其他节点关于这个节点的的认识
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613718;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       同上
</div></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613722;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       FAIL消息
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613724;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       当一个主节点A判断另一个主节点B进入FAIL状态时，A会广播一条B的FAIL消息，所有收到消息的节点会将B标记成下线
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613729;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><img src="./fig-70.webp" height="166" width="746" /></td>
</tr>
<tr>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613733;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       PUBLISH消息
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613735;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;">
<div>
       当节点收到PUBLISH消息时，节点会执行命令，那个广播该消息，所有收到消息的节点都会执行该消息
</div></td>
<td style="--en-typeInfo:{&quot;type&quot;:&quot;text&quot;,&quot;data&quot;:{}};--en-createTime:1665218613739;--en-createMember:fix me here;border-right:1px solid #d9d9d9;border-bottom:1px solid #d9d9d9;padding:10px;"><img src="./fig-71.webp" height="326" width="650" /></td>
</tr>
</tbody>
</table>
<div>
   消息头：
</div>
<img src="./fig-72.webp" height="1344" width="1180" />
<div>
<br />
</div>
<div>
<br />
</div>
<h2>第四部分 独立功能的实现</h2>
<div>
<br />
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<div>
<br />
</div>
<div>
<br />
</div>

