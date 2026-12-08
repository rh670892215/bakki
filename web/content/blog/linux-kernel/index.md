---
title: linux内核
date: 2023-07-11
summary: 从 CPU、IO、内存、网络四个方向梳理 Linux 内核机制——调度器、IO 调度、内存分配、流量控制与 cgroup 资源隔离，附常用排查命令与实验。
tags:
  - Linux
  - 操作系统
draft: false
---

## CPU
### 系统指令
#### top
```shell
top - 21:30:37 up 597 days,  6:38,  0 users,  load average: 68.76, 57.83, 57.39
Tasks:  10 total,   1 running,   9 sleeping,   0 stopped,   0 zombie
%Cpu(s): 41.7 us,  8.3 sy,  0.1 ni, 44.8 id,  0.0 wa,  0.0 hi,  5.1 si,  0.0 st
KiB Mem : 19707564+total,  4198476 free, 84425392 used, 10845178+buff/cache
KiB Swap:        0 total,        0 free,        0 used. 89777152 avail Mem 

    PID USER      PR  NI    VIRT    RES    SHR S  %CPU %MEM     TIME+ COMMAND                                                            
    303 mqq       20   0 1382892 234556  19256 S  13.0  0.1   9009:54 operation_trace                                                    
  77433 mqq       20   0 1018064  57600  27708 S   1.7  0.0  30:40.80 coa                                                                
      1 mqq       20   0  706864   5648   2516 S   0.0  0.0   7:55.48 entry                                                              
     14 mqq       20   0  115276   2616   2268 S   0.0  0.0   0:00.00 sh                                                                 
     37 mqq       20   0  706196   3256   1708 S   0.0  0.0  12:41.55 beein_watchdog                                                     
    304 mqq       20   0  107904   1812   1708 S   0.0  0.0   0:00.00 tee                                                                
  77432 mqq       20   0   11656   2812   2536 S   0.0  0.0   0:00.00 sh                                                                 
2106560 mqq       20   0  115412   3532   3044 S   0.0  0.0   0:00.03 bash                                                               
2168159 mqq       20   0  157564   4280   3724 R   0.0  0.0   0:00.02 top                                                                
2739459 mqq       20   0  115412   3404   2916 S   0.0  0.0   0:00.02 bash
```
top指令可以称得上是最常用的性能调试指令了，下面对每部分的参数进行讨论。
统计信息区前五行是系统的整体信息。
第一行：
```
21:30:37                                当前时间
up 597 days,  6:38,                     系统已运行时间
0 users,                                当前登陆用户数
load average: 68.76, 57.83, 57.39       系统负载，即任务队列中R状态的进程个数。三个数值分别为 1分钟、5分钟、15分钟前到现在的平均值。三个值越来越高，说明系统负载在下降
```
第二行：
```
Tasks:  10 total,   1 running,   9 sleeping,   0 stopped,   0 zombie
total：     进程总数
running：   正在运行的进程数
sleeping：  休眠中的进程数
stopped：   停止的进程数
zombie：    僵尸进程数
```
第三行：
```
%Cpu(s): 41.7 us,  8.3 sy,  0.1 ni, 44.8 id,  0.0 wa,  0.0 hi,  5.1 si,  0.0 st
us：用户态占用CPU百分比
sy：内核态占用CPU百分比
ni：nice进程（低优先级进程）占用CPU百分比
id：空闲CPU百分比
wa：等待IO的CPU百分比
hi：硬中断CPU占用百分比
si：软中断CPU占用百分比
st：虚拟机CPU占用百分比
```
第四行：
```
KiB Mem : 19707564+total,  4198476 free, 84425392 used, 10845178+buff/cache
Mem:
total:      物理内存总量
free:       空闲内存总量
used:       使用的物理内存总量
buff/cache: 操作系统对于文件系统的缓存
```

```
这里的buff/cache有必要讨论一下，在linux2.6之前，buf是写缓冲，而cache是读缓存，是分开存储的。在linux2.6之后，文件的读缓冲和写缓存合并到一起了，cache指的是page cache，缓存文件的实际数据，而buf指的是buffer cache，用来将page标记为不同的缓冲区，并记录是哪一个缓冲区被修改了。这样，内核在后续执行脏数据的回写（writeback）时，就不用将整个page写回，而只需要写回修改的部分即可，也就是说buffer cache记录问价的元信息，如目录项缓存、inode缓存。
```

第五行：
```
KiB Swap:        0 total,        0 free,        0 used. 89777152 avail Mem
Swap: 
total：         交换区总量
used：          使用的交换区总量
free：          空闲交换区总量
avail Mem：
```
进程信息：
```
PID：                 进程的标识符。
USER：                运行进程的用户名。
PR（优先级）：          进程的优先级。
NI（Nice值）：         进程的优先级调整值。
VIRT（虚拟内存）：      进程使用的虚拟内存大小。
RES（常驻内存）：       进程实际使用的物理内存大小。
SHR（共享内存）：       进程共享的内存大小。
S：                   进程状态。
%CPU：                进程占用 CPU 的使用率。
%MEM：                进程占用内存的使用率。
TIME+：               进程的累计 CPU 时间。
```

这里介绍一下进程的各种状态，可通过如下指令进行查看：
```shell
man ps
/STAT
```
![进程状态](./fig-01.webp)
- R：执行
- S：可中断的休眠状态
- D：不可中断的休眠状态
- T：暂停状态  （Ctrl+z或kill -19）
- Z：僵尸状态zombie（僵尸进程太多可能导致pid号用尽，没法开新进程）
- X：不可见状态

D状态是一种特殊的状态，当进程在执行内存检查或回收的时候、IO时，就会置成D状态，防止被打断，丢失数据。
————————————————————————————————————————————
- L：有线程的进程
- <：高优先级
- NI：低优先级
- S：session的leader（有子进程的进程）

```
孤儿进程：
子进程未退出，但是父进程退出了，子进程就会变成孤儿进程，这时子进程会由1号进程接管，1号进程作为孤儿进程的父进程，这也是解决僵尸进程的一种办法，kill掉僵尸进程的父进程，使其由1号进程接管，大多数情况下1号进程可以回收这些僵尸进程。
```
```shell
# 查看可以向进程发送的信号
kill -l
```
![kill](./fig-02.webp)

#### sar

```shell
sar -P [cpu编号] [每隔几s采样一次]
```

```shell
[/usr/local/trpc/log]$ sar -P 0 1
Linux 5.4.119-1-tlinux4-0007 (9-138-158-64)     07/12/2023      _x86_64_        (90 CPU)

10:46:27 PM     CPU     %user     %nice   %system   %iowait    %steal     %idle
10:46:28 PM       0     25.25      0.00     13.13      3.03      0.00     58.59
10:46:29 PM       0     28.72      0.00      9.57      0.00      0.00     61.70
10:46:30 PM       0     43.43      0.00      9.09      0.00      0.00     47.47
```

#### mpstat
```shell
mpstat [-P] [每隔几s采样一次]
```
```shell
[/usr/local/trpc/log]$ mpstat 1
Linux 5.4.119-1-tlinux4-0007 (9-138-158-64)     07/12/2023      _x86_64_        (90 CPU)

10:48:37 PM  CPU    %usr   %nice    %sys %iowait    %irq   %soft  %steal  %guest  %gnice   %idle
10:48:38 PM  all   30.92    0.09    6.90    0.08    0.00    4.26    0.00    0.00    0.00   57.75
10:48:39 PM  all   26.39    0.00    8.70    0.00    0.00    4.13    0.00    0.00    0.00   60.78
10:48:40 PM  all   33.28    0.00    6.91    0.01    0.00    4.34    0.00    0.00    0.00   55.46
10:48:41 PM  all   30.26    0.00    6.84    0.08    0.00    4.19    0.00    0.00    0.00   58.63
10:48:42 PM  all   30.79    0.00    9.33    0.00    0.00    4.14    0.00    0.00    0.00   55.74
10:48:43 PM  all   30.22    0.00    6.20    0.01    0.00    4.23    0.00    0.00    0.00   59.34
10:48:44 PM  all   27.21    0.00    6.28    0.00    0.00    4.29    0.00    0.00    0.00   62.21
```

irq：硬中断
soft：软中断

以网卡接收数据包为例，cpu把一次网卡数据接收分成中断的上半部和下半部，其中上半部是硬中断`irq`，只负责数据的接收，具体的协议解包等操作放在中断的下半部进行处理，其中软中断是中断下半部的一种实现方式。


#### perf


#### pidstat


#### cat /proc/cpuinfo
查看CPU硬件配置信息，
bogomips：CPU每秒钟可以跑多少百万的CPU指令(整数运算单元)，相对比较客观的对CPU运算能力的评估。


### NUMA
NUMA技术
```shell
numactl -H

numastat
```

### 中断
中断：CPU的异步机制，一般由CPU外围的硬件来实现中断，如键盘、网卡，中断发送给中断控制器，中断控制器再向CPU发信号。
查看系统中支持哪些中断设备：
```shell
cat /proc/interrupt
```
![中断设备](./fig-03.webp)
可以看到两张网卡分别被cpu0、cpu1响应了中断。
```shell
cd /proc/irq
```
![中断设备文件描述符](./fig-04.webp)
根据中断设备的编号，可以看到中断设备的详细配置信息。
```shell
cat /proc/irq/[num]/smp_affinity
```
上述目录下的文件可以看到当前设备的cpu亲缘性，可以通过echo执行自定义CPU亲缘性，一般用于追求极致性能。
![中断设备cpu亲缘性](./fig-05.webp)

```shell
vmstat 1
```
in：中断次数
cs：上下文切换次数
![vmstat](./fig-06.webp)

时钟信号中断频率：
```shell
cat /boot/config-5.4.119-1-tlinux4-0008 | grep HZ
```
![硬件始时钟中断](./fig-07.webp)
如图可以看出，系统中当前的始终中断频率是每秒钟250次。通过调整这个值可以调整服务器更倾向于高响应速度和高吞吐量，比如上图中的系统，就被配置成了高吞吐量，时钟中断频率较低，减少上下文切换的次数。（时间片轮转，时间片较大）


### 调度器
**O1调度器**
进程可分成如下两类：
- IO消耗型进程
- CPU消耗型进程

而`O1调度器`倾向于IO消耗型，cpu消耗型的时间片缩短，放大IO消耗型的时间片，可以设置NI（静态优先级）范围-20~19。如下图：
```shell
man nice
```
![nice](./fig-08.webp)
NI（静态优先级），nice值，值越大优先级越低，可以通过`renice`对其进行调整，同时设置好NI之后内核会根据实际情况调整PR（动态优先级）
新版本（Linux2.几之后）优先级分成0-139，之前的-20-19对应100-139,0-99是实时进程优先级（同样值越大优先级越低），使用`chrt`可以建该进程设置成实时进程优先级；（实时进程很快），切换成实时进程不再使用O1调度算法，使用RR、FIFO
![chrt](./fig-09.webp)
对于老版本的服务器，`top`命令中展示的`PR`值可能会动态调整，最多在`-5 ~ +5`之间浮动，如：IO消耗性进程PR值-5，CPU消耗性进程PR值+5。但是对于新版本的服务器就不会动态调整了，因为不再使用O1调度器了。


**CFS调度器**
完全公平调度保证该进程在预期时间内一定能被执行，
`/proc/sys/kernel/sched_latency_ns`文件下存储了这个预期时间,具体的时间片是这个时间除以所有R状态的进程个数；
同时`/proc/sys/kernel/sched_min_granularity_ns`文件下存储了最小时间片（进程得到的最小执行时间）
当第一步计算的每个进程的执行时间小于第二个时间时，将第二个时间当做时间片；
![cfs](./fig-10.webp)
单位：ns

底层使用红黑树，key为进程占用cpu时间，占用cpu时间少的进程会被添加到左子树，也就越先优先调度，执行之后其执行时间增加，再加回红黑树；对于IO型进程，经常会主动让出cpu等待IO，其占用cpu的时间就较短，所以其被优先调度的几率就越高，也就天然形成IO消耗型进程优先级更高，这也就导致了上面说过的内核不再动态调整进程优先级了，因为在调度算法层面解决了使IO消耗型进程优先级较高的问题。

每个cpu内部都有一个这样的红黑树，通过计算整个红黑树的一个标准值，将标准值赋给这个key值；（否则可能会导致一个父进程通过不断开启新的子进程来达到一直占用cpu的目的）


### 资源隔离
首先来讨论一下cgroup，路径`/sys/fs/cgroup`下面可以设置资源隔离。
**配置进程的cpu亲缘性**
在`/sys/fs/cgroup/cpuset`路径下新建文件夹表示就是新建了一个用户组，系统会自动在文件夹中生成各种文件，通过配置文件的内容，可以对用户组进行配置。如：
![cgroup](./fig-11.webp)
配置`cpuset.cpus`文件表示该用户组的进程运行在哪个cpu上，如：
```bash
echo "1,2" > cpuset.cpus
```

`cpuset.mems`文件，指定改用户组的进程在哪个numa节点上运行，一般与`cpuset.cpus`文件搭配使用，如果`cpuset.mems`文件不配置，cpuset.cpus文件的配置不生效
```bash
echo "1,2" > cpuset.cpus
```

指定cpu运行指定进程：
```bash
cgexec -g cpuset:bankren ./prime &> /dev/null &
```
代码地址：[]()
执行结果：
![cgroup_res](./fig-12.webp)
可以看到只有配置的1,2号的cpu存在占用。


**配置进程占用cpu的上限（配额）**
`cat cpu.cfs_period_us`：cpu在1s内被分成多少份；
`cat cpu.cfs_quota_us`：进程执行多长时间就必须要让出cpu
注意上面的参数是设置的单个cpu，要想实现设置进程占整个系统cpu的份额，需要`cpu.cfs_quota_us`再乘上全部的cpu数量；
见如下的测试，实现进程只占用50%的cpu，测试的机器有8个cpu：
```bash
cd /sys/fs/cgroup/cpu
mkdir bank
echo 400000 > cpu.cfs_quota_us
cgexec -g cpu:bank ./prime &> /dev/null &
```
参数`400000`的确定方式：
```bash
[root@VM-236-124-centos /sys/fs/cgroup/cpu/bank]# cat cpu.cfs_period_us
100000
[root@VM-236-124-centos /sys/fs/cgroup/cpu/bank]# cat cpu.cfs_quota_us
-1
```
100000 * 0.5 * 8 = 400000

![50percent_cpu](./fig-13.webp)

**配置进程的cpu占用比例**
设置两个进程占用cpu的比率是2:1。
设置`cpu.shares`文件的值，默认是1024，设置如下：
```bash
[root@VM-236-124-centos /sys/fs/cgroup/cpu/bank]# echo 2048 > cpu.shares
[root@VM-236-124-centos /sys/fs/cgroup/cpu/bank]# cat cpu.shares
2048
```
```bash
cgexec -g cpu:bank ./prime &> /dev/null &
cgexec -g cpu:sam ./prime &> /dev/null &
```
![cpu_shares](./fig-14.webp)

tip：
```bash
cat /sys/fs/cgroup/cpu/bank/tasks 
```
查看`cgroup`是`bank`下有哪些进程在执行。


查看进程的相关信息，下面路径下的文件存储了进程相关的各种信息：
```bash
cd /proc/[pid]
```

## IO
![linux_io](./fig-15.webp)
### 系统指令
#### iotop
TID 线程id
PRIO IO优先级
 
ionice 调整IO优先级 
idel 
best-effort：最佳效果
rt 		：实时

#### iostat
```bash
iostat -x 1 
```
![iostat](./fig-16.webp)

关注iowait指IO等待消耗的cpu，越小越好
- `avgrq-sz` IO请求平均大小, 比较大的情况下, 顺序读写比较多
- `avgqu-sz` IO请求队列长度, 如果比较大, 表示当前IO请求比较多
- `await` IO等待时间
- `%util` 评估IO负载

一般看`%util`的值，如果比较高，说明IO负载较高，但是如果使用了raid或ssd，这个值可能不准，因为ssd的底层原理和raid类似，都是连接多块小硬盘，组合成一块大的硬盘，在读写时多块小硬盘同时读写，但是这时`%util`统计的是一块硬盘的值，因此，如果`%util`的值到了100%，也不一定是IO负载拉满了。

`await`的评估可以参看这篇[文章](https://cseweb.ucsd.edu//classes/wi01/cse102/sol2.pdf)

#### strace
```bash
strace -tt -p [pid]
```
查看指定进程的系统调用。


#### lsof
```bash
# lsof -p 查看指定进程的IO情况,下面指令中的 $$ 表示查看当前bash的进程
# 第一个 $ 是取变量的值,第二个 $ 是指当前的bash
lsof -p $$
```
执行结果：
```bash
[root@VM-236-124-centos /data/home]# lsof -p $$
COMMAND   PID USER   FD   TYPE             DEVICE  SIZE/OFF       NODE NAME
bash    23095 root  cwd    DIR             253,17      4096    6029314 /data/home/bankren
bash    23095 root  rtd    DIR              253,1      4096          2 /
bash    23095 root  txt    REG              253,1    922792     526169 /usr/bin/bash
bash    23095 root  mem    REG              253,1 106176928     416765 /usr/lib/locale/locale-archive
bash    23095 root  mem    REG              253,1   2156344     412728 /usr/lib64/libc-2.17.so
bash    23095 root  mem    REG              253,1     19248     416908 /usr/lib64/libdl-2.17.so
bash    23095 root  mem    REG              253,1    174576     413623 /usr/lib64/libtinfo.so.5.9
bash    23095 root  mem    REG              253,1     15480     413373 /usr/lib64/libonion_security.so.1.0.19
bash    23095 root  mem    REG              253,1     16697     403808 /usr/lib64/libonion_block_security.so.1.0.7
bash    23095 root  mem    REG              253,1    163312     412076 /usr/lib64/ld-2.17.so
bash    23095 root  mem    REG              253,1    217032     542309 /var/db/nscd/passwd
bash    23095 root  mem    REG              253,1     26970     413427 /usr/lib64/gconv/gconv-modules.cache
bash    23095 root    0u   CHR              136,0       0t0          3 /dev/pts/0
bash    23095 root    1u   CHR              136,0       0t0          3 /dev/pts/0
bash    23095 root    2u   CHR              136,0       0t0          3 /dev/pts/0
bash    23095 root    3u  unix 0xffff8883c8225580       0t0 1009536501 socket
bash    23095 root  255u   CHR              136,0       0t0          3 /dev/pts/0
```
- COMMAND：进程的名称。
- PID：进程的进程ID。
- USER：进程的用户名称。
- FD：文件描述符，表示文件的打开方式。常见的值包括：
	- cwd：当前工作目录。
	- txt：进程的可执行文件。
	- mem：进程的内存映像。
	- REG：普通文件。
	- DIR：目录。
	- PIPE：命名管道。
	- unix：UNIX域套接字。
	- IPv4：IPv4套接字。
	- IPv6：IPv6套接字。
- TYPE：文件类型，表示文件的具体类型。常见的值包括：
	- REG：普通文件。
	- DIR：目录。
	- CHR：字符设备。
	- BLK：块设备。
	- FIFO：命名管道。
	- SOCK：套接字。
- DEVICE：设备号，表示文件所在的设备。
- SIZE/OFF：文件大小或偏移量。
- NODE：文件的节点号。
- NAME：文件的路径和名称。


#### stat
```bash
stat [file_path]
```

#### open
```bash
man 2 open
```

直接调用open不加参数就是一般IO, 都会经过page cache来访问磁盘
- `O_SYNC` 同步等待内存写道磁盘再返回
- `O_DERECT` 直接IO, 不经过page cache
- `O_ASYNC` 异步读取, 信号驱动，如果使用需要注册信号处理函数，实现异步
- `O_DSYNC` 只同步文件数据（内容）, 不同步元数据（属性信息）
- `O_NOATIME` 不记录文件访问时间
对于O_NOATIME，当读取文件时为了记录文件的访问时间，其实也是有写操作的，可以通过`stat [file_path]`进行查看，如果读操作十分频繁可以通过这个选项来提高性能，不进行隐藏的写操作。不记录文件访问时间。

write-through & sync IO    : write-through = sync IO
write-back 写回, 内核把内存数据写到硬盘


#### sync
`sync`全局同步，触发全局的buf/cache中文件的写回;
`fsync <fd>` 只针对某个文件同步，写回;
`fdatasync` 只同步数据内容，写回;
文件的存储分成两部分，1. 文件实际数据；2. 文件元信息，如属性信息等。对于`fdatasync`就是只同步第一部分的文件实际数据，而不同步属性信息；



#### mount
`mount`命令可以用于查看当前系统中已经挂载的文件系统列表。如果不指定任何参数，mount命令会列出当前系统中已经挂载的所有文件系统。

上面针对某个文件或者某些文件的设置，都可以通过`mount`指令设置在整个磁盘上所有文件的读写特性，如：
- `noatime` 挂载的时候设置不写atime 
- `ro` 只读 
- `Sync` 同步挂载



### linux IO体系结构
```bash
cat /proc/filesystems 
```
查看支持的文件系统。
#### ext4文件系统
```bash
dumpe2fs /dev/vba1
```
查看文件系统指定分区等属性，其中`/dev/vba1`是文件系统分区，可以通过`mount`指令查看。
dumpe2fs执行结果：
![dumpe2fs](./fig-17.webp)

这些信息存在分区的第一个块里, superblock, 其他的group也能会存储superblock的backup但不是每个group中都有。
分区分为很多个block group, 原因如下：
1. 同一个文件尽量存在相同的block里面，提高局部性，减少磁盘寻址时间；
2. 方便动态扩充；
3. 减少了磁盘碎片的产生；

其中`jurnal`是日志信息，记录操作过程, 提高文件系统的检测速度, 只扫描日志文件即可，不必将全部的`inode`和`block`全部扫描一遍，并不保证文件不丢失, 只保证inode与data一致。

文件系统的结构如下：
![文件系统结构](./fig-18.webp)


```bash
# 查看系统中inode的使用情况
df -i
# 查看系统中block的使用情况
df
```
执行结果：
```bash
[root@VM-236-124-centos /data/home]# df -i
Filesystem       Inodes  IUsed    IFree IUse% Mounted on
devtmpfs        2011316   1460  2009856    1% /dev
tmpfs           2015628      3  2015625    1% /dev/shm
tmpfs           2015628   1298  2014330    1% /run
tmpfs           2015628     17  2015611    1% /sys/fs/cgroup
/dev/vda1       6553600 181394  6372206    3% /
/dev/vdb1      13107200   4618 13102582    1% /data
[root@VM-236-124-centos /data/home]# df
Filesystem     1K-blocks    Used Available Use% Mounted on
devtmpfs         8045264       0   8045264   0% /dev
tmpfs            8062512   10244   8052268   1% /dev/shm
tmpfs            8062512  280104   7782408   4% /run
tmpfs            8062512       0   8062512   0% /sys/fs/cgroup
/dev/vda1      103081200 8533824  90253172   9% /
/dev/vdb1      206291944  292420 195497432   1% /data
```

inode和block的结构如下：
![ext4的inode结构](./fig-19.webp)
我们来看下linux内核的[源码](https://elixir.bootlin.com/linux/v5.4.119/source/fs/ext4/ext4.h)，（5.4.119版本）
```c
struct ext4_inode {
	__le16	i_mode;		/* File mode */
	__le16	i_uid;		/* Low 16 bits of Owner Uid */
	__le32	i_size_lo;	/* Size in bytes */
	__le32	i_atime;	/* Access time */
	__le32	i_ctime;	/* Inode Change time */
	__le32	i_mtime;	/* Modification time */
	__le32	i_dtime;	/* Deletion Time */
	__le16	i_gid;		/* Low 16 bits of Group Id */
	__le16	i_links_count;	/* Links count */
	__le32	i_blocks_lo;	/* Blocks count */
	__le32	i_flags;	/* File flags */
	union {
		struct {
			__le32  l_i_version;
		} linux1;
		struct {
			__u32  h_i_translator;
		} hurd1;
		struct {
			__u32  m_i_reserved1;
		} masix1;
	} osd1;				/* OS dependent 1 */
	__le32	i_block[EXT4_N_BLOCKS];/* Pointers to blocks */
    ....
```
开始的几个字段存储了inode的元信息，我们来看`__le32	i_block[EXT4_N_BLOCKS];`，对于`EXT4_N_BLOCKS的`定义如下：
```c
/*
 * Constants relative to the data blocks
 */
#define	EXT4_NDIR_BLOCKS		12
#define	EXT4_IND_BLOCK			EXT4_NDIR_BLOCKS
#define	EXT4_DIND_BLOCK			(EXT4_IND_BLOCK + 1)
#define	EXT4_TIND_BLOCK			(EXT4_DIND_BLOCK + 1)
#define	EXT4_N_BLOCKS			(EXT4_TIND_BLOCK + 1)
```
EXT4_N_BLOCKS = 15，其中前12个是直接指针，直接指向block块，第13是一级指针，第14是二级指针，第15是三级指针，以一级指针为例，就是这个指针指向的块（4kb）被全部划分成了指针（4字节），每个指针简介指向一个block，由block存储实际的数据。

一个指针是4字节：
- 一级：1k * 4k	                =>    4M
- 二级：1k * 1k * 4k	        =>    4G
- 三级：1 k* 1k * 1k * 4k	    =>    4T


```bash
# 修改文件的操作权限,通过 + 实现添加不配置
chattr
- a:文件只能追加
- i:文件不可修改、不可删除

# 查看文件的操作权限
lsattr
```

#### xfs文件系统


### linux IO调度
查看系统挂载的全部磁盘：
```bash
# 系统挂载的全部磁盘
cd /sys/class/block
[root@VM-236-124-centos /sys/class/block]# ls
loop0  loop3  loop6  nbd1   nbd12  nbd15  nbd4  nbd7  ram0   ram11  ram14  ram3  ram6  ram9  vda1
loop1  loop4  loop7  nbd10  nbd13  nbd2   nbd5  nbd8  ram1   ram12  ram15  ram4  ram7  sr0   vdb
loop2  loop5  nbd0   nbd11  nbd14  nbd3   nbd6  nbd9  ram10  ram13  ram2   ram5  ram8  vda   vdb1
```

选取一个磁盘后，进入目录`queue`:
```bash
[root@VM-236-124-centos /sys/class/block/vda/queue]# ls
add_random            fua                 max_discard_segments    nbd_ignore_blksize_set  rotational          write_same_max_bytes
chunk_sectors         hw_sector_size      max_hw_sectors_kb       nomerges                rq_affinity         write_zeroes_max_bytes
dax                   io_poll             max_integrity_segments  nr_requests             scheduler           zoned
discard_granularity   io_poll_delay       max_sectors_kb          nr_zones                wbt_class_conf
discard_max_bytes     iosched             max_segments            optimal_io_size         wbt_class_lat_usec
discard_max_hw_bytes  iostats             max_segment_size        physical_block_size     wbt_lat_usec
discard_zeroes_data   logical_block_size  minimum_io_size         read_ahead_kb           write_cache
````
查看支持的调度策略，即目前使用的策略：
```bash
[root@VM-236-124-centos /sys/class/block/vda/queue]# cat scheduler
[mq-deadline] kyber bfq none
```
修改调度策略的参数，这个路径下的文件会根据调度策略的不同自动更新：
```bash
[root@VM-236-124-centos /sys/class/block/vda/queue]# cd iosched
[root@VM-236-124-centos /sys/class/block/vda/queue/iosched]# ls
fifo_batch  front_merges  read_expire  write_expire  writes_starved
```


下面来讨论一下几种IO调度策略：（下面的调度策略都是对于机械硬盘来说的，对于SSD有无调度策略对性能几乎没有影响）
#### CFQ
![cfq](./fig-20.webp)
完全公平队列，公平是针对进程来说的，也就是让进程公平的占用IO资源。
IO资源有两个单位：
- 数据读写带宽，单位时间内的数据读写数据量。
- 数据读写的IOPS，单位时间内的读写次数。

由于顺序读写和随机读写的性能差异，使用上面两个单位去评测进程对IO资源的占用都不是很准确，所以对进程占用IO的时间进行调度才是相对比较公平的，也就是说CFQ给进程尽量分配相同大小的块设备时间片。
进程IO优先级：
- RT：实时（Real Time）
- BE：最佳效果（Best Try）
- IDLE：闲置（idle）

###### 原理
首先`cfq`通过`cfq_group`，实现cgroup的资源隔离，cfq使用红黑树来维护多个cfg_group，使用每个group的的IO占用时间作为key，来维护红黑树，对于每个group的资源限制，通过控制不同group的IO占用时间key的增长速率来实现，`举个例子：A占用IO资源33%，B占用IO资源66%，则此时A再红黑树中key的增长速率就是B的两倍，即若A、B都占用了1s的IO时间，则在红黑树中A得key记2，B记1，这样就实现了资源的控制`。

每个`cfq_group`下都有7个`service tree`，其源码结构如下：
```c
struct cfq_rb_root service_trees[2][3];
struct cfq_rb_root service_tree_idle;
```
对于`service_trees`，是一个二维数组，维护了`RT`、`BE`两个优先级队列，其中每个维度内又针对`SYNC`、`SYNC_NOIDLE`、`ASYNC`三种不同类型的请求，维护了三颗红黑树。
对于`service_tree_idle`，是用来给`IDLE`类型的请求进行排队用的红黑树。
- `SYNC`：同步请求类型，表示IO请求需要等待设备完成之后才能返回
- `SYNC_NOIDLE`：同步非空闲请求类型，表示IO请求需要等待设备完成之后才能返回，并且不允许设备在空闲时进行IO操作
- `ASYNC`：异步请求类型，表示IO请求可以立即返回，而不需要等待设备完成
- `IDLE`：空闲请求类型，表示IO请求只有在设备处于空闲状态时才会执行

入队策略：
- 如果请求是同步顺序请求，就入队SYNC队列；
- 如果请求是同步随机请求，则入队SYNC_NOIDLE队列，以判断下一个请求是否是顺序请求；
- 所有的异步写操作请求将入队ASYNC的service tree，并且针对这个队列没有空转等待机制；

对于三种优先级类型的service tree，根据类型的优先级做选择进行调度，其中`RT > BE > IDEL`，也就是说RT里有，就会一直处理RT，RT没了再处理BE。每个service tree都是一个元素是`cfq_queue`的红黑树，每个`cfq_queue`对应一个进程的全部IO操作，其key是这个队列`cfq_queue`的IO服务时间，通过红黑树找到IO服务时间占用最短的队列进行服务，以此来保证“公平”。

选取好待服务的`cfq_queue`队列后，接下来处理这个队列中的IO请求。cfq会将队列中的每一个请求分别加入fifo和安访问扇区作为key的红黑树，默认从红黑树中取请求进行处理，当请求的延时时间达到deadline时，就从红黑树中取等待时间最长的进行处理，以保证请求不被饿死。

###### 参数调整

|参数名|功能|备注|
|--|--|--|
|back_seek_max|磁头可以向后寻址的最大范围，默认值为16M||
|back_seek_penalty|向后寻址的惩罚系数。这个值是跟向前寻址进行比较的||
|fifo_expire_async|设置异步请求的超时时间||
|fifo_expire_sync|设置同步请求的超时时间||
|slice_idle|等待时间,让cfq在切换cfq_queue或service tree的时候等待一段时间，目的是提高机械硬盘的吞吐量||
|group_idle|当cfq要切换cfq_group的时候的等待一段时间||
|low_latency|开启或关闭cfq的低延时（low latency）模式的开关||
|target_latency|low_latency的值为开启状态时，cfq将根据这个值重新计算每个进程分配的IO时间片长度||
|quantum|当一个cfq_queue队列被调度处理时，它可以被分配的处理总时间是通过这个值来作为一个计算参数指定的公式：time_slice = slice_sync + (slice_sync/5 * (4 - prio))|对同步请求有效|
|slice_async|同上|对异步请求有效|
|slice_async_rq|在一个slice的时间范围内，一个队列最多可以处理的异步请求个数||

#### DEADLINE
在保证IO最大吞吐量（尽量采用顺序IO）的情况下，尽量使请求在一个期限内不会被饿死。

##### 原理
`deadline`调度器实现了两种队列，一种对请求按照扇区进行排序，使用红黑树进行组织，`sort_list`；一种对请求按照访问时间进行排序，使用链表进行组织，`fifo_list`。
实际上`deadline`内部对读写进行分离，原因是读操作比较轻量，`deadline`会优先处理读请求，因此`deadline`有四个队列：
1. 按照扇区访问顺序排序的读队列；
2. 按照扇区访问顺序排序的写队列；
3. 按照访问时间排序的读队列；
4. 按照访问时间排序的写队列；

实际调度的流程如下所示：
![deadline流程](./fig-21.webp)

##### 参数调整
|参数名|功能|备注|
|--|--|--|
|read_expire|读请求超时实际|单位：ms|
|write_expire|写请求超时时间|单位：ms|
|fifo_batch|处理sort_list的时候，一批请求的处理数量|增大这个值可以增大吞吐量，但会导致处理饥饿请求的时间变长，反之亦然|
|writes_starved|处理读写请求优先级的参数|在出队第一步时使用，判断当读队列不为空时，写队列的饥饿程度是否足够高，使deadline放弃读请求的处理而处理写请求，检查存在写请求时参数starved加1，当starved >= writes_starved的时候，deadline才会去处理写请求|
|front_merges|新请求入队列时，若与当前扇区很接近则可以进行合并，合并时可以向前、向后合并|默认支持向前合并，设置成0是关闭|

#### BFQ

#### kyber


### 资源隔离
设置IO资源隔离的路径：
```bash
cd /sys/fs/cgroup/blkio
mkdir bankren
cd bankren
```
配置文件：
```bash
[root@VM-236-124-centos /sys/fs/cgroup/blkio/bankren]# ls
blkio.bfq.ioprio_class                blkio.latency                              blkio.throttle.stat
blkio.bfq.io_service_bytes            blkio.reset_stats                          blkio.throttle.write_bps_device
blkio.bfq.io_service_bytes_recursive  blkio.throttle.buffered_write_bps          blkio.throttle.write_iops_device
blkio.bfq.io_serviced                 blkio.throttle.io_service_bytes            cgroup.clone_children
blkio.bfq.io_serviced_recursive       blkio.throttle.io_service_bytes_recursive  cgroup.priority
blkio.bfq.weight                      blkio.throttle.io_serviced                 cgroup.procs
blkio.bfq.weight_device               blkio.throttle.io_serviced_recursive       io.pressure
blkio.cost.stat                       blkio.throttle.read_bps_device             notify_on_release
blkio.cost.weight                     blkio.throttle.read_iops_device            tasks
blkio.diskstats                       blkio.throttle.readwrite_bps_device
blkio.diskstats_recursive             blkio.throttle.readwrite_iops_device
[root@VM-236-124-centos /sys/fs/cgroup/blkio/bankren]# 
```

- blkio.throttle.read_bps_device：用于限制块设备IO读取速率的字节数/秒。
- blkio.throttle.read_iops_device：用于限制块设备IO读取速率的IOPS（每秒IO操作数）。
- blkio.throttle.write_bps_device：用于限制块设备IO写入速率的字节数/秒。
- blkio.throttle.write_iops_device：用于限制块设备IO写入速率的IOPS（每秒IO操作数）。



#### 实验：
```bash
[root@VM-236-124-centos ~]# dd if=/dev/zero of=/home/testfile bs=1M count=1024
1024+0 records in
1024+0 records out
1073741824 bytes (1.1 GB) copied, 0.523492 s, 2.1 GB/s
```
先来看一下，不做限制的写入，写入1GB的数据到文件，可以看到写入数据很快，这也证明了系统缓存的存在，是先把文件写入内存，然后再由内核异步写入磁盘。
下面来配置`cgroup`组；
首先查看一下设备编号：
```bash
# 查看系统中的block
df
```
```bash
# 查看对应block的设备号
ls -l [block]
# 主设备号：使用那个驱动
# 从设备号：使用这个驱动下的第几个设备
```
```bash
[root@VM-236-124-centos /sys/fs/cgroup/blkio/bankren]# df
Filesystem     1K-blocks    Used Available Use% Mounted on
devtmpfs         8045264       0   8045264   0% /dev
tmpfs            8062512   10244   8052268   1% /dev/shm
tmpfs            8062512  271912   7790600   4% /run
tmpfs            8062512       0   8062512   0% /sys/fs/cgroup
/dev/vda1      103081200 9582476  89204520  10% /
/dev/vdb1      206291944  292420 195497432   1% /data
[root@VM-236-124-centos /sys/fs/cgroup/blkio/bankren]# ls -l /dev/vda1
brw-rw---- 1 root disk 253, 1 Sep  6  2022 /dev/vda1
```
```bash
[root@VM-236-124-centos /sys/fs/cgroup/blkio/bankren]# echo $[10*1024*1024]
10485760
```


快速计算：
```bash
echo $[1+1]
```

```bash
# 清除文件系统缓存（全局回收）
echo 3 > /proc/sys/vm/drop_caches

1:回收page cache
2:回收buffer cache
3:全局回收，回收page cache和buffer cache
```

## 内存
### 系统指令
#### top
见CPU中的top命令解析。
#### free
```bash
[root@VM-236-124-centos /dev/shm]# free
              total        used        free      shared  buff/cache   available
Mem:       16125028      543192    12972972      284908     2608864    15117052
Swap:             0           0           0
```
`available`:系统可用的内存空间。
`buff/cache`:对于这个指标的含义在cpu篇的top指令中已做介绍，这里不再赘述。
`shared`:

#### sar
```bash
sar -r 1
```
执行结果：
```bash
[root@VM-236-124-centos /dev/shm]# sar -r 1
Linux 5.4.119-1-tlinux4-0008 (VM-236-124-centos)        07/18/2023      _x86_64_        (8 CPU)

08:00:34 PM kbmemfree kbmemused  %memused kbbuffers  kbcached  kbcommit   %commit  kbactive   kbinact   kbdirty
08:00:35 PM  12980908   3144120     19.50    294144   2021972   2224680     13.80   1109636   1488612        48
08:00:36 PM  12981004   3144024     19.50    294148   2021976   2224680     13.80   1109500   1488616       140
08:00:37 PM  12981004   3144024     19.50    294156   2021968   2224680     13.80   1109500   1488616       140
08:00:38 PM  12981004   3144024     19.50    294156   2021976   2224680     13.80   1109508   1488616       156
08:00:39 PM  12980988   3144040     19.50    294156   2021976   2224680     13.80   1109508   1488616       156
08:00:40 PM  12980208   3144820     19.50    294156   2021976   2233952     13.85   1109812   1488616       156
08:00:41 PM  12980216   3144812     19.50    294160   2021976   2233952     13.85   1109668   1488616       156
08:00:42 PM  12980428   3144600     19.50    294160   2021976   2233952     13.85   1109512   1488616        68
08:00:43 PM  12980428   3144600     19.50    294160   2021976   2233952     13.85   1109512   1488616        68
08:00:44 PM  12980428   3144600     19.50    294160   2021976   2233952     13.85   1109512   1488616        52
08:00:45 PM  12980656   3144372     19.50    294160   2021980   2225956     13.80   1109744   1488620        56
^C

08:00:45 PM  12980656   3144372     19.50    294164   2021980   2225956     13.80   1109744   1488620       116
Average:     12980661   3144367     19.50    294157   2021976   2228756     13.82   1109596   1488616       109
```
|名字|含义|备注|
|--|--|--|
|kbmemfree|空闲内存||
|kbmemused|已使用内存||
|%memused|已使用内存百分比||
|kbbuffers|buffer cache大小||
|kbcached|page cache大小||
|kbcommit|系统承诺给进程的内存||
|%commit|系统承诺给进程的内存百分比|由于是承诺的数字不是展示占用的，所以可能超过100%|
|kbactive|活跃内存||
|kbinact|非活跃内存||
|kbdirty|脏内存||


```bash
sar -B 1
```

```bash
[root@VM-236-124-centos /dev/shm]# sar -B 1
Linux 5.4.119-1-tlinux4-0008 (VM-236-124-centos)        07/18/2023      _x86_64_        (8 CPU)

08:29:40 PM  pgpgin/s pgpgout/s   fault/s  majflt/s  pgfree/s pgscank/s pgscand/s pgsteal/s    %vmeff
08:29:41 PM      0.00      0.00     32.00      0.00   1454.00      0.00      0.00      0.00      0.00
08:29:42 PM      0.00      8.00   1574.00      0.00   1279.00      0.00      0.00      0.00      0.00
08:29:43 PM      0.00      4.00     18.00      0.00     24.00      0.00      0.00      0.00      0.00
08:29:44 PM      0.00      0.00   1624.00      0.00   2371.00      0.00      0.00      0.00      0.00
08:29:45 PM      0.00     92.00     29.00      0.00     29.00      0.00      0.00      0.00      0.00
^C
08:29:46 PM      0.00      0.00     62.96      0.00     37.04      0.00      0.00      0.00      0.00
Average:         0.00     18.77    597.65      0.00    934.48      0.00      0.00      0.00      0.00
```
具体各个指标的含义可以通过`man`指令来看。
这里来讨论一下`fault`，`fault = minor fault + major fault`
- `minor fault`:虚地址没映射到物理内存数（在频繁申请内存时可能会出现）。
比如int a;没有初始化赋值，在使用a的时候就会出现minor fault
- `major fault`:进程在访问数据时，内存上已经没有了，必须到硬盘上找。（类似于缺页中断）
90%的情况，该指标高都出现在swap之后。

针对进程查看上面的两个指标：
```bash
ps -p [pid] -o min_flt,maj_flt
```

`pgscank`:kswapd守护进程每秒扫描的页面数量，查看哪些内存可以回收，扫描不活跃的内存交换出去，这个指标比较高代表内存吃紧，需要开始考虑交换了。
`pgscand`:每秒直接扫描的页面数量。在Linux内核中，有一个名为"page scanner"的守护进程，用于扫描内存中的页面，以释放内存资源。"pgscand/s"指标表示这个守护进程每秒直接扫描的页面数量，即不包括通过kswapd等其他守护进程间接扫描的页面，也就是说这里扫描的是page cache。

来看下linux的内存回收的过程。linux在以下两种情况时会触发内存回收：
1. 为了对任何时刻突发到来的内存申请提供支持，内核有一个周期性的内存回收机制（kswapd守护进程）；
2. 有大于空闲内存的申请到来时，会强制进行内存回收；

在回收时，内核会扫描匿名页中inactive链表和active链表、文件页的inactive链表和active链表，也就分别对应了后续的swap操作和page cache回收操作。（如下面的结构体所示）
```c
#define LRU_BASE 0
#define LRU_ACTIVE 1
#define LRU_FILE 2

enum lru_list {
        LRU_INACTIVE_ANON = LRU_BASE,
        LRU_ACTIVE_ANON = LRU_BASE + LRU_ACTIVE,
        LRU_INACTIVE_FILE = LRU_BASE + LRU_FILE,
        LRU_ACTIVE_FILE = LRU_BASE + LRU_FILE + LRU_ACTIVE,
        LRU_UNEVICTABLE,
        NR_LRU_LISTS
};
```
其具体的扫描过程是，首先扫描每个zone上的cgroup组。然后再以cgroup的内存为单元进行page链表的扫描。内核会先扫描anon的active链表，将不频繁的放进inactive链表中，然后扫描inactive链表，将里面活跃的移回active中。进行swap的时候，先对inactive的页进行换出。如果是file的文件映射page页，则判断其是否为脏数据，如果是脏数据就写回，不是脏数据可以直接释放。
```
这里zone的含义是指内存的分区管理。Linux将内存分成多个区，主要有直接访问区(DMA)、一般区(Normal)和高端内存区(HighMemory)
```

那么kswapd守护进程在何时进行内存回收呢？
内核中有min、low、high的三个水位标记，可通过如下指令查看：
```bash
cat /proc/zoneinfo
```
![zoneinfo](./fig-22.webp)
当系统剩余内存低于watermark[low]的时候，内核的kswapd开始起作用，进行内存回收。直到剩余内存达到watermark[high]的时候停止。如果内存消耗导致剩余内存达到了或超过了watermark[min]时，就会触发直接回收（direct reclaim）
`/proc/sys/vm/min_free_kbytes`文件中的值是系统中watermark[min]的值（内核可能针对内存情况对实际watermark[min]的值进行调整），内核通过内存的情况计算出low、high的值。

```
linux在内存吃紧的时候有两种策略对内存进行回收：
1. swap操作
2. 回收page cache
其中swap操作主要回收匿名页。没有文件背景的页面，即匿名页（anonymous page），如堆，栈，数据段等，不是以文件形式存在，因此无法和磁盘文件交换，但可以通过硬盘上划分额外的swap交换分区或使用交换文件进行交换。
这两个操作是同步进行的，也就对应了上面的kswapd守护进程和page scanner守护进程，对于优先进行swap交换还是优先回收page cache可以通过下面的文件进行配置：

cat  /proc/sys/vm/swappiness
60

值越大代表swap交换得到内存的几率越大。
整个权重值是100， 100-文件中的值 是从page cache中回收内存的权重，也就是说文件中的值代表swap的权重。
注意就算这个值调整成0也并不意味着不进行swap操作，当回收page cache不足以满足内存需求的时候，同样会swap。
```
可以通过下面的指令查看系统中正在使用的交换空间：
```bash
swapon -s
```
```
但是cache真的能被全部回收吗？(后续可以补充一个实验)
答案是不是的，
- tmpfs中存储的文件会占用cache空间，除非文件删除否则这个cache不会被自动释放。
- 使用shmget方式申请的共享内存会占用cache空间，除非共享内存被ipcrm或者使用shmctl去IPC_RMID，否则相关的cache空间都不会被自动释放。
- 使用mmap方法申请的MAP_SHARED标志的内存会占用cache空间，除非进程将这段内存munmap，否则相关的cache空间都不会被自动释放。

实际上shmget、mmap的共享内存，在内核层都是通过tmpfs实现的，tmpfs实现的存储用的都是cache。
```

#### ps


#### vmstat
```bash
[root@VM-236-124-centos /dev/shm]# vmstat 1
procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 0  0      0 12967136 296484 2317676    0    0     0     8    0    0  0  0 100  0  0
 0  0      0 12967412 296484 2317728    0    0     0     0 1936 3216  1  0 99  0  0
 0  0      0 12967412 296484 2317728    0    0     0     0 1863 3217  0  0 100  0  0
 0  0      0 12967412 296488 2317728    0    0     0    64 1889 3223  0  0 100  0  0
 0  0      0 12967444 296488 2317728    0    0     0   136 1984 3228  1  0 99  0  0
 1  0      0 12967420 296488 2317728    0    0     0     4 2070 3314  1  0 99  0  0
 0  0      0 12967688 296488 2317728    0    0     0     0 1907 3247  0  0 100  0  0
```
这里`cs`是指上下文切换次数，如中断或进程切换会导致上下文切换。


#### cat /proc/meminfo 
查看系统的内存占用情况。

### 内存布局
32位操作系统内存布局：
![32位操作系统内存布局](./fig-23.webp)


64位操作系统内存布局：
![64位操作系统内存布局](./fig-24.webp)

### 内存申请


申请内存方式：
int a;
malloc() -> brk（堆）
     >128kb -> mmap
mmap内存映射：可以映射文件到内存，之后读取文件可以直接访问内存，很快

### 物理内存管理
三级页表，待完善

### 内存分配系统
#### buddy系统
给用户进程分配内存使用。
```bash
[root@VM-236-124-centos ~]# cat /proc/buddyinfo 
Node 0, zone      DMA      0      0      0      1      1      1      1      1      0      1      3 
Node 0, zone    DMA32   1853   2058   1861   1616   1202    962    657    425    257    223    324 
Node 0, zone   Normal    218    336   2091  14406  15425   9723   6814   4604   2123    512     38
```
- DMA：物理地址小于等于16MB的内存区域。
- DMA32：物理地址大于16MB小于等于4GB的内存区域。
- Normal：物理地址大于4GB的内存区域。

每个区域有11个参数，分别表示有2的n次方个页面可以被分配：
按一页一个内存块分配，有多少个连续内存块可以分配       `4k * 1`  
按两页一个内存块分配，有多少个连续内存块可以分配       `4k * 2`
按四页一个内存块分配，有多少个连续内存块可以分配	   `4k * 4`
....
![buddy](./fig-25.webp)

#### slab系统
给内核态分配内存使用。
```bash
cat /proc/slabinfo
```
如：kmalloc-8 链表 内核要使用8k内存时，在这个链表申请一个节点
查看内核的内存占用情况：
```bash
slabtop
```
如果free的used很高，但是ps里占用都很低。就要考虑可能是内核用的，ps看不到。这时看slabtop。


内存回收：
```bash
cd /proc/sys/vm
```
- `dirty_ratio`:单个进程中的脏数据比率阈值，单个进程中的脏数据比率占到全部内存的40%，则出发全局回写。
- `dirty_background_ratio`:内存中的脏数据比率阈值，内存中的脏数据比率占到全部内存的10%，则出发全局回写。
- `dirty_expire_centisecs`:超时时间，单位1/100s，脏数据在内存中超过30s就触发写回。
- `dirty_writeback_centisecs`:内核检测内存中脏数据的时间间隔，每5s检查一次内存中有无脏数据需要写回。

swap机制：
当前内存中不活跃的部分换出到硬盘。

```bash
# 查看swap空间
swapon -s

# 关闭swap空间
swapoff [filename]

# 开启swap空间
swapon [filename]
```

OOM：out of memory
内核在内存空间不够时，若对buffer/cache进行回收、进行swap操作内存还是不够时，会触发OOM killer。
内核会对每个进程进行评分，选取评分最高的进程进行killer，评分可通过如下指令查看：
```bash
cat /proc/[pid]/oom_score
```

查看摸某个进程的内存地址空间占用：
```bash
pmap [pid]
```

## 网络
### 系统命令

#### netstat
```bash
netstat -antp
netstat -anup
```

```bash
# 查看网络相关操作的计数器
netstat -s
```
注意`ListenOverflows`，这个计数器表示服务端listen，客户端来连接，但是服务端没有及时aceept，可以通过这个计数器来查看服务器的状态，如果这个值比较高，可能是：
1. 服务器cpu占用较高；
2. 业务进程处理较慢；

```bash
# 查看路由表
netstat -nr
```
注意上面的指令查的路由表是不全的，可以通过如下指令查看一共有多少路由表：
```bash
[root@VM-236-124-centos ~]# cat /etc/iproute2/rt_tables 
#
# reserved values
#
255     local
254     main
253     default
0       unspec
#
# local
#
#1      inr.ruhep
```
可以再根据路由表的名字或编号来查询路由表的内容：
```bash
ip route show table local
```

这么多张路由表哪个先查，哪个后查呢，可以查看路由规则：
```bash
[root@VM-236-124-centos ~]# ip rule show
0:      from all lookup local 
32766:  from all lookup main 
32767:  from all lookup default 
```
编号越小的表查询的优先级越高。

#### ss
```bash
[root@VM-236-124-centos ~]# ss -antp
State       Recv-Q Send-Q                       Local Address:Port                                      Peer Address:Port              
LISTEN      0      100                              127.0.0.1:42222                                                *:*                   users:(("TsysAgent",pid=8299,fd=4))
LISTEN      0      128                                      *:36000                                                *:*                   users:(("sshd",pid=12541,fd=3))
LISTEN      0      4096                                     *:48369                                                *:*                   users:(("TsysProxy",pid=18394,fd=5))
ESTAB       0      0                            9.134.236.124:55148                                      9.151.52.38:9988                users:(("secu-tcs-agent",pid=31920,fd=9))
ESTAB       0      0                            9.134.236.124:60578                                      9.134.205.9:9922                users:(("agent",pid=8823,fd=3))
ESTAB       0      256                          9.134.236.124:36000                                      10.78.28.29:52716               users:(("sshd",pid=14865,fd=3),("sshd",pid=14855,fd=3))
LISTEN      0      4096                                  [::]:8011                                              [::]:*                   users:(("rrnet_reciever",pid=17986,fd=3))
LISTEN      0      4096                                  [::]:8013                                              [::]:*                   users:(("rrnet_reciever",pid=1686,fd=3))
LISTEN      0      4096                                  [::]:9011                                              [::]:*                   users:(("rrnet_reciever",pid=17986,fd=7))
LISTEN      0      4096                                  [::]:9013                                              [::]:*                   users:(("rrnet_reciever",pid=1686,fd=7))
```
`ss`指令兼容`netstat`指令的参数，建议使用ss指令。
上面的输出，若处于`LISTEN`状态的`Send-Q`不是零，则这个值表示这个`socket`的`backup`（全连接队列数）是多大。


```bash
# 查看详细信息
ss -i

# 查看定时器
ss -o

# 查看连接占用的内存
ss -m
```

```bash
# 查看每个端口对应的名字
vim /etc/services
```

#### ifconfig
可以通过
```bash
ifconfig
```
查看网卡的相关信息。
```bash
# 查看网卡配置
ethtool -k eth1
```

#### sar

```bash
# 查看网卡的状态
sar -n DEV 1
```
关注前四个参数，每秒网卡接收包数、发送包数、接收字节数、发送字节数



```bash
# 查看网卡的错误状态
sar -n EDEV 1
```

#### tcpdump
抓包指令



### traffic control 流量控制
在讨论下面的tcp前，先来讨论下linux内核对网卡队列的控制。
```bash
# 查看正在使用的队列规则及配置
tc qd show
```
```bash
[root@VM-236-124-centos ~]# tc qd show
qdisc noqueue 0: dev lo root refcnt 2 
qdisc mq 0: dev eth1 root 
qdisc pfifo_fast 0: dev eth1 parent :2 bands 3 priomap  1 2 2 2 1 2 0 0 1 1 1 1 1 1 1 1
qdisc pfifo_fast 0: dev eth1 parent :1 bands 3 priomap  1 2 2 2 1 2 0 0 1 1 1 1 1 1 1 1
qdisc noqueue 0: dev docker0 root refcnt 2 
```
目前系统中对外的网卡是`eth1`，使用的队列规则是`pfifo_fast`。

#### fifo & pfifo_fast队列
`pfifo_fast`的原理比较简单，内核维护了三个优先级队列，每个数据包根据自己的情况选择一个队列，每个队列内都是使用FIFO进行调度，队列间根据优先级，先处理优先级高的队列。
![pfifo_fast](./fig-26.webp)
可以看`priomap`参数，其中有16位，这对应了IP报文中的TOS字段，TOS字段8位中的4位分别是用来标识最小延时、最大吞吐量、最大可靠性和最小消费四种数据包类型的，这4位有16种组合方式，也就对应了`priomap`的16位，每一位的数字对应这种数据包入哪个队列。（对于FIFO的算法原理这里不做赘述）

这种队列规则会引入`bufferbloat`问题，试想如下场景：
前端一次性传来10000个请求，这些请求进入队列后，服务器的处理速度跟不上请求的速度，这就会导致在队列后半部分中的请求超时，而超时后可能再进行重试，同时前端还在源源不断的发送请求，这就会导致服务器负载很高，但是却不能正常的返回请求，因为处理的都是超时请求。因此，linux内核引入了AQM(主动队列管理)机制，来避免`bufferbloat`。

#### RED
`RED`算法通过监控队列长度来探测是否有拥塞，一旦发现开始拥塞，就会以某种概率从队列中开始丢弃请求。
其中有几个关键参数：
- min：最小队列长度；
- max：最大队列长度；
- probability：可能性，百分数；

其工作原理如下：
RED对目前的队列状态计算平均队列长度
1. 队列长度小于min时，队列无压力，正常处理；
2. 队列长度小于max时，队列开始有压力，根据`P = probability * (平均队列长度 － min)/(max － min)`根据可能性P对数据包进行丢弃；
3. 队列长度大于max时，新入队的数据包也会被丢弃；

配置方式:
```bash
tc qd add dev eth1 root red limit 200000 min 20000 max 40000 avpkt 1000 burst 1000 ecn adaptive bandwidth 5Mbit
```
对其中的参数进行解析：
- `limit`:此队列的字节数硬限制，一般limit的长度不小于max + burst
- `min`:最小队列长度；
- `max`:最大队列长度；
- `avpkt`:平均包长度，根据这个参数计算平均队列长度，一般建议设置成1000；
- `burst`:可以容纳的爆发流量，这个值设置的越高，那么平均队列长度的计算敏感度就约小，变化速度将会变慢，反之变快；
- `ecn`:当RED检测到拥塞都是通过标记数据包的ecn字段来通知数据源端减少数据发送量，并且在实际队列长度达到limit限制之前丢不会丢弃数据包；
- `adaptive`:开启智能probability参数选择，当平均队列长度超过(max-min)/2时，RED会动态的根据情况让probability的值在1%到50%之间变化；
- `bandwidth`:用于在网络空闲的时候计算平均队列长度的参数，应配置成网络的实际带宽大小；


#### CoDel & fq_codel队列
##### CoDel算法
与RED算法不同，CoDel是通过数据包在队列中的驻留时间来进行控制。
首先来介绍两个参数：
- `target time`：数据包驻留在队列中的目标时间，即目前队列中有5个数据包，处理一个需要1ms，那么新进入队列的数据包的驻留时间就是5ms；
- `interval time`：服务要求的最长响应时间；

CoDel算法的原理如下：
当新数据包出队时，先判断对头的请求驻留时间是否大于`target time`，若不大于直接出队，若大于`target time`的请求维持了`interval time`这么长时间，则开始丢包，丢包的时间通过如下公式计算：
```
t（第一次取now，以后取上次的值） + interval / sqrt(count)）
```
- 其中count是丢包数量；

配置方式如下：
```bash
tc qdisc add dev eth1 root codel limit 100 target 4ms interval 30ms ecn
```
- `limit`:队列长度上限，若超过这个长度，数据包将直接被丢弃；

##### fq_codel队列
`fq_codel队列`会为每个需要使用网络的flow建立一个队列（默认1024个），队列间通过DRR算法进行调度。
```
flow:根据源地址、源端口、目的地址、目的端口、协议类型的五元组，将一个远端的连接划分成唯一的flow
```
介绍其调度过程前，先来讨论一个概念`deficit`，`deficit`的单位是字节数，可以理解为是一个关于该flow是否可以发送的阈值判断，除非有大于0的`deficit`，否则这个flow缓存的数据不能够发送。
其调度过程如下：
假设现在有A、B、C三个flow，`deficit`的初始值是300；
1. 开始A在队头，发送一次需要400字节，则此时的`deficit`变成-100；
2. 接下来B、C发送一次需要200字节，则此时的`deficit`变成100；
3. 接下来又来调度A，但此时`deficit`小于0，则不进行发送，`deficit`增加300，变成200；
4. 调度B、C，发送数据，`deficit`变成-100；
5. 调度A，现在可以发送数据了，`deficit`变成-200；
.....


#### SFQ随机公平队列
SFQ使用将每个会话散列到有限的FIFO队列中，然后使用轮询的方式调度队列，以实现公平调度，同时会定时更改使用的散列算法来保证公平。

参数配置：
- `perturb`:多少秒后重新配置一次散列算法。如果取消设置，散列算法将永远不会重新配置（不建议这样做）。10 秒应该是一个合适的值。
- `quantum`:一个流至少要传输多少字节后才切换到下一个队列。却省设置为一个最大包的长度(MTU 的大小)。不要设置这个数值低于 MTU！
- `redflowlimit`:用来限制在RED模式下的SFQ的每个队列的字节数上限。
- `depth`:限制每一个队列的深度（长度），默认值127，只能减少，单位包个数


一般将SFQ随机公平队列和RED搭配使用，使用RED来调度单个队列中的请求，来避免bufferbloat，队列间使用SFQ随机公平队列进行调度，来保证公平，SFQ随机公平队列和RED的对应关系更像是前面介绍的CoDel算法和fq_codel队列。
![sfq](./fig-27.webp)

#### TBF队列
使用TBF队列可以实现限流，其使用令牌桶进行限流。
![tbf](./fig-28.webp)

按照固定速率，向token队列中写入虚拟数据，当数据包到来时，若token队列中有元素，则删除一个元素同时处理一个数据包，对于数据包的到来和虚拟数据的产生速率有以下三种对应关系：
1. 数据包到来的速率等于虚拟数据的产生速率，则无延时，直接对数据进行处理；
2. 数据包到来的速率小于虚拟数据的产生速率，token队列中的元素会进行累积，可以应对短暂的流量突增；
3. 数据包到来的速率大于虚拟数据的产生速率，数据包会在队列中等待，等待令牌到来时才能继续处理，若数据包队列满了还有数据到来，会导致丢包；


#### HTB队列
在有如下需求时，使用HTB的层级化方式进行配置很适用：
- 有一个固定总带宽，想将其分割成几个部分，分别用作不同目的
- 每个部分的带宽是有保证的（guaranteed bandwidth）
- 还可以指定每个部分向其他部分借带宽

其配置过程需要使用到两个概念：
- `class`：对数据包进行分类；
- `filter`：使用过滤器将数据包放入设定好的类内；

![htb](./fig-29.webp)

其配置过程如下：
```bash
tc qd del dev eth1 root
tc qd add dev eth1 root handle 1: htb default 20
tc cl add dev eth1 parent 1: classid 1:1 htb rate 3000mbit burst 20k
tc cl add dev eth1 parent 1:1 classid 1:10 htb rate 1000mbit burst 20k
tc cl add dev eth1 parent 1:1 classid 1:10 htb rate 3000mbit burst 20k
# tc qd add dev eth1 parent 1:10 handle 10: netem delay 200ms loss random 1
tc qd add dev eth1 parent 1:10 handle 10: netem delay 10ms
# tc qd add dev eth1 parent 1:10 handle 10: fq_codel
tc qd add dev eth1 parent 1:20 handle 20: fq_codel
# tc qd add dev eth1 parent 1:20 handle 20: netem delay 5ms
tc fi add dev eth1 protocol ip parent 1:0 prio 1 u32 match ip sport 80 0Xffff flowid 1:10
```
可以通过如上的指令来模拟一些网络延迟的场景。

### tcp
在之前的文章中已经讨论了关于tcp的一些基础概念[《网络编程的一些思考》](http://localhost:4000/2023/06/06/%E7%BD%91%E7%BB%9C%E7%BC%96%E7%A8%8B%E7%9A%84%E4%B8%80%E4%BA%9B%E6%80%9D%E8%80%83/#more)，我们再来串一下思路。
先来看[TCP](https://zh.wikipedia.org/wiki/%E4%BC%A0%E8%BE%93%E6%8E%A7%E5%88%B6%E5%8D%8F%E8%AE%AE)的定义，一种面向连接的、可靠的、基于字节流的传输层通信协议。
- 面向连接：在一个连接中传输的数据是有关系状态的，比如需要确定传输的对端正处在等待发送或接收的状态上。
- 可靠：数据在传输过程中不会被损坏或者丢失，保证数据可以正确到达。

**面向连接的实现**
通过建立连接、传输数据、断开连接来维护一个长期的数据传输机制。
这时就需要`seq`来实现数据包的按序接收，通过`syn`、`ack`、`fin`、`rst`来实现特殊包的标记。
**可靠性的实现**
通过基于`ack`的停止等待协议来保证数据包的可靠，但是由于引入了停止等待协议，可能会引起带宽的利用不充分。因此，tcp又引入了滑动窗口和窗口确认机制。
**滑动窗口**
发送方：
- 窗口左边界：已发送且收到确认ack的偏移量；
- 窗口右边界：已发送但未收到确认ack的偏移量；

接收方：（给发送方回复ack时，ack中会有接收方的窗口大小，方便发送方调整窗口大小）
- 窗口左边界：已接收并确认的偏移量；
- 窗口右边界：接收后会保存的窗口大小；

引入滑动窗口后带宽得到了充分的利用，但是由于网络环境的波动，可能会导致数据包的堵塞，因此，引入了拥塞控制。
**拥塞控制**
拥塞控制本质上就是通过调整滑动窗口的大小来实现的。在接受端引入一个新的变量叫做cwnd：拥塞窗口，来反应当前网络的传输能力，而之前的接收窗口可以表示为awnd。此时发送端实际可用的窗口为cwnd和awnd的较小者。


下面我们从tcp建立连接到断开连接，按照时间顺序讨论一下各个环节。
#### 建立连接
连接：在一个连接中传输的数据是有关系状态的，比如需要确定传输的对端正处在等待发送或接收的状态上。需要维护传输数据的关系，比如数据流的顺序。典型的例子就是打电话。

无连接：不用关心对端是否在线。每一个数据段的发送都是独立的一个数据个体，数据和数据之间没有关系，无需维护其之间的关系。典型的例子就是发短信。
![tcp三次握手](./fig-30.webp)
##### 三次握手的作用
三次握手的作用如下：
1. 确认对方是否可以正常提供服务；
2. 协商传输数据的起始编号

首先来看一个抓包数据：
```bash
[root@VM-236-124-centos /data/home/bankren]# tcpdump -i eth1 -nn port 8888
20:50:58.424187 IP 10.78.28.27.53907 > 9.134.236.124.8888: Flags [S], seq 1417591877, win 65535, options [mss 1250,nop,wscale 6,nop,nop,TS val 873400179 ecr 0,sackOK,eol], length 0
20:50:58.424227 IP 9.134.236.124.8888 > 10.78.28.27.53907: Flags [S.], seq 1665603211, ack 1417591878, win 65160, options [mss 1460,sackOK,TS val 4144792010 ecr 873400179,nop,wscale 7], length 0
20:50:58.468466 IP 10.78.28.27.53907 > 9.134.236.124.8888: Flags [.], ack 1, win 2050, options [nop,nop,TS val 873400224 ecr 4144792010]
```
这是一次完整的三次握手，其中：
- Flags [S]：该数据包是SYN；
- seq 1417591877：seq序列号1417591877；
- win 65535：接收窗口大小65535；
- mss 1250：mss，最大报文长度1250；
- wscale 6：窗口缩放因子 6，表示发送方可以发送多少数据而不需要等待确认；
- S val 873400179 ecr 0：时间戳；

这里有一个经典的问题，如果服务端A，在收到客户端B发来的syn之后，并且回复了syn+ack之后，收到了从另一个客户端C发来的ack包，请问此时服务端A会跟C建立后续的ESTABLISHED连接吗？

答案是不会的，当接收到tcp数据包时，内核会先在established中进行查找，若查找到则进行数据接收，若没查到则去listener中进行查询，源码如下：
```c
static inline struct sock *__inet_lookup(struct net *net,
					 struct inet_hashinfo *hashinfo,
					 struct sk_buff *skb, int doff,
					 const __be32 saddr, const __be16 sport,
					 const __be32 daddr, const __be16 dport,
					 const int dif, const int sdif,
					 bool *refcounted)
{
	u16 hnum = ntohs(dport);
	struct sock *sk;

	sk = __inet_lookup_established(net, hashinfo, saddr, sport,
				       daddr, hnum, dif, sdif);
	*refcounted = true;
	if (sk)
		return sk;
	*refcounted = false;
	return __inet_lookup_listener(net, hashinfo, skb, doff, saddr,
				      sport, daddr, hnum, dif, sdif);
}
```
再来看下listener中的查找过程，可以看到是通过源地址、源端口、目的地址、目的端口来进行查找的，源码如下：
```c
struct sock *__inet_lookup_listener(struct net *net,
				    struct inet_hashinfo *hashinfo,
				    struct sk_buff *skb, int doff,
				    const __be32 saddr, __be16 sport,
				    const __be32 daddr, const unsigned short hnum,
				    const int dif, const int sdif)
{
	struct inet_listen_hashbucket *ilb2;
	struct sock *result = NULL;
	unsigned int hash2;

	hash2 = ipv4_portaddr_hash(net, daddr, hnum);
	ilb2 = inet_lhash2_bucket(hashinfo, hash2);

	result = inet_lhash2_lookup(net, ilb2, skb, doff,
				    saddr, sport, daddr, hnum,
				    dif, sdif);
	if (result)
		goto done;

	/* Lookup lhash2 with INADDR_ANY */
	hash2 = ipv4_portaddr_hash(net, htonl(INADDR_ANY), hnum);
	ilb2 = inet_lhash2_bucket(hashinfo, hash2);

	result = inet_lhash2_lookup(net, ilb2, skb, doff,
				    saddr, sport, htonl(INADDR_ANY), hnum,
				    dif, sdif);
done:
	if (IS_ERR(result))
		return NULL;
	return result;
}
```
服务端在SYN RECVED的状态下，要在缓存中纪录客户端syn包中的内容，以便在收包的过程中进行查找，也就是说服务端通过源地址、源端口、目的地址、目的端口的四元组来缓存客户端的半连接信息，这个缓存是有上限的，可以通过如下文件查看：
```bash
cat /proc/sys/net/ipv4/tcp_max_syn_backlog
```
当这个半连接队列剩余长度小于最大长度的1/4后，就不再处理新的请求了，这也就是stnflood攻击的原理，可以通过synccookie来解决这个问题。

##### syncookie
`syncookie`默认是打开的，可以通过如下指令进行配置：
```bash
cat /proc/sys/net/ipv4/tcp_syncookies
```
- 0:关闭syncookie
- 1:默认值，代表打开syncookie功能，此时在tcp_max_syn_backlog上限被耗尽之后，新建的连接才会使用syncookie；
- 2:忽略tcp_max_syn_backlog半连接队列，直接使用syncookie

syncflood攻击的原理是耗尽服务端的半连接队列，那把第一次握手得到的信息放到回包里，让客户端在第三次握手的时候再把这个信息带回来，然后我们拿到第三次握手的四元组信息和其中记录的信息做验证就可以解决这个问题了。
具体的做法是服务端将四元组信息和当前时间计算hash值，发送给客户端，客户端在第三次握手的时候将数据包带回来，然后服务端根据包中的四元组信息和带回来的hash信息进行对比，来判读是否是客户端的第三次握手。

##### listen backlog
之前介绍`socket`时，有个第二个参数限制如果服务端处在LISTEN状态，并且有客户端建立连接，但是如果服务端没有及时accept新建连接的话，那么这种还未accpet的请求队列是多大。
官方解释如下：
```bash
man 2 listen
```
```
The backlog argument defines the maximum length to which the queue of pending connections for sockfd may grow.  If  a  connec‐tion  request  arrives  when  the queue is full, the client may receive an error with an indication of ECONNREFUSED or, if the underlying protocol supports retransmission, the request may be ignored so that a later reattempt at connection succeeds.
```
这个值在内核中的上限配置如下：
```bash
# 内核中的上限
cat /proc/sys/net/core/somaxconn 
```
下面我们来做个实验，研究一下`backlog`的影响，使用我们之前的[server](https://github.com/rh670892215/net_work/blob/main/tcp/hello_server.c)程序，在listen和accept之间加入：
```c
pause();
```
阻塞住accept，客户端使用`telnet`进行连接。
首次连接可以看到可以正常的接受三次握手：
![listenblock1](./fig-31.webp)
接着多建立几个连接：
![listenblock2](./fig-32.webp)
可以看到前6个连接都可以正常握手，那再增加连接会如何呢？
![listenblock3](./fig-33.webp)
通过抓包可以看到，这时客户端发送第一次握手，但是服务端已经拒绝服务了，可以看到客户端重试了5次，最后返回失败。
虽然我们可以通过`/proc/sys/net/core/somaxconn`来增加这个队列的上限，但是一般不建议调大这个值，如果因为这个值导致系统的性能出现瓶颈，应该扩容，而不是调大这个值，在这种情况下，有时甚至我们应该调小这个队列，并把客户端的syn重试次数减少，以便能够让客户端更快速的失败，防止连接积累过多导致雪崩。

```
注意这里维护的“队列”，并不是前面说的半连接队列，这个通过抓包的数据可以看出来（前面列举的抓包例子就是这里建立连接的过程），可以看到这里已经成功完成了三次握手。而accept是将已经建立连接的socket转换成fd方便后续的数据读取和写入。
```

可以通过如下的指令查看系统中的established队列：
```bash
# 目前系统打开fd的情况；已经打开数、正在打开数、上限
[root@VM-236-124-centos /var/www/html]# cat /proc/sys/fs/file-nr 
2144    0       1608792
# 整个系统中打开的fd上限
[root@VM-236-124-centos /var/www/html]# cat /proc/sys/fs/file-max
1608792
```

#### 数据传输
##### 慢启动
前面我们介绍过tcp的拥塞控制，而慢启动时tcp的一种拥塞控制算法，慢启动算法的目的是在TCP连接建立时逐渐增加发送窗口的大小，以便在网络拥塞时避免过多的数据包丢失。同时，慢启动也会给系统的性能产生影响，下面我们来看一个例子：

首先准备下服务端的服务器和数据：
```bash
[root@VM-236-124-centos /var/www/html]# pwd
/var/www/html
[root@VM-236-124-centos /var/www/html]# ls
output
# 这里准备500k的数据，传输测试使用
dd if=/dev/zero of=output bs=1M count=10
```
启动服务器：
```bash
[root@VM-236-124-centos /var/www/html]# service httpd start
Redirecting to /bin/systemctl start httpd.service
[root@VM-236-124-centos /var/www/html]# ss -antp
State       Recv-Q Send-Q                       Local Address:Port                                      Peer Address:Port              
LISTEN      0      100                              127.0.0.1:42222                                                *:*                   users:(("TsysAgent",pid=8299,fd=4))
LISTEN      0      128                                      *:36000                                                *:*                   users:(("sshd",pid=12541,fd=3))
LISTEN      0      4096                                     *:48369                                                *:*                   users:(("TsysProxy",pid=18394,fd=5))
ESTAB       0      0                            9.134.236.124:55148                                      9.151.52.38:9988                users:(("secu-tcs-agent",pid=31920,fd=9))
ESTAB       0      0                            9.134.236.124:60578                                      9.134.205.9:9922                users:(("agent",pid=8823,fd=3))
ESTAB       0      256                          9.134.236.124:36000                                      10.78.28.27:58449               users:(("sshd",pid=27014,fd=3),("sshd",pid=26975,fd=3))
LISTEN      0      4096                                  [::]:8011                                              [::]:*                   users:(("rrnet_reciever",pid=17986,fd=3))
LISTEN      0      4096                                  [::]:8013                                              [::]:*                   users:(("rrnet_reciever",pid=1686,fd=3))
LISTEN      0      511                                   [::]:80                                                [::]:*                   users:(("httpd",pid=15186,fd=4),("httpd",pid=2987,fd=4),("httpd",pid=2675,fd=4),("httpd",pid=2674,fd=4),("httpd",pid=2673,fd=4),
("httpd",pid=2672,fd=4),("httpd",pid=2671,fd=4),("httpd",pid=1453,fd=4),("httpd",pid=1402,fd=4))
LISTEN      0      4096                                  [::]:9011                                              [::]:*                   users:(("rrnet_reciever",pid=17986,fd=7))
LISTEN      0      4096                                  [::]:9013                                              [::]:*                   users:(("rrnet_reciever",pid=1686,fd=7))
```
可以看到服务端有一个80端口的监听。
先来看一下两台机器之间的网络延时：
```bash
➜  ~ ping 9.134.236.124
PING 9.134.236.124 (9.134.236.124): 56 data bytes
64 bytes from 9.134.236.124: icmp_seq=0 ttl=64 time=47.127 ms
64 bytes from 9.134.236.124: icmp_seq=1 ttl=64 time=44.375 ms
64 bytes from 9.134.236.124: icmp_seq=2 ttl=64 time=53.520 ms
64 bytes from 9.134.236.124: icmp_seq=3 ttl=64 time=43.210 ms
64 bytes from 9.134.236.124: icmp_seq=4 ttl=64 time=43.969 ms
^C
--- 9.134.236.124 ping statistics ---
5 packets transmitted, 5 packets received, 0.0% packet loss
round-trip min/avg/max/stddev = 43.210/46.440/53.520/3.779 ms
```
正常情况下，下载这个10MB文件需要1.5s至2s的时间：
```bash
➜  tets_output wget http://9.134.236.124:80/output
--2023-07-25 17:44:46--  http://9.134.236.124/output
正在连接 9.134.236.124:80... 已连接。
已发出 HTTP 请求，正在等待回应... 200 OK
长度：10485760 (10M)
正在保存至: “output.22”

output.22           100%[===================>]  10.00M  6.47MB/s  用时 1.5s    

2023-07-25 17:44:47 (6.47 MB/s) - 已保存 “output.22” [10485760/10485760])

➜  tets_output wget http://9.134.236.124:80/output
--2023-07-25 17:44:49--  http://9.134.236.124/output
正在连接 9.134.236.124:80... 已连接。
已发出 HTTP 请求，正在等待回应... 200 OK
长度：10485760 (10M)
正在保存至: “output.23”

output.23           100%[===================>]  10.00M  5.58MB/s  用时 1.8s    

2023-07-25 17:44:51 (5.58 MB/s) - 已保存 “output.23” [10485760/10485760])
```
接下来在服务端添加一个200ms的延时：
```bash
tc qd add dev eth1 root netem delay 200ms
```
```bash
➜  tets_output wget http://9.134.236.124:80/output
--2023-07-25 17:45:37--  http://9.134.236.124/output
正在连接 9.134.236.124:80... 已连接。
已发出 HTTP 请求，正在等待回应... 200 OK
长度：10485760 (10M)
正在保存至: “output.25”

output.25           100%[===================>]  10.00M  2.91MB/s  用时 3.4s    

2023-07-25 17:45:41 (2.91 MB/s) - 已保存 “output.25” [10485760/10485760])

➜  tets_output wget http://9.134.236.124:80/output
--2023-07-25 17:45:49--  http://9.134.236.124/output
正在连接 9.134.236.124:80... 已连接。
已发出 HTTP 请求，正在等待回应... 200 OK
长度：10485760 (10M)
正在保存至: “output.26”

output.26           100%[===================>]  10.00M  2.71MB/s  用时 3.7s    

2023-07-25 17:45:53 (2.71 MB/s) - 已保存 “output.26” [10485760/10485760])
```
可以看到，增加200ms延时后，下载时间增加了1倍，不仅仅是单纯的增加了200ms的延时。
我们来抓包查看一下数据传输的过程：
```bash
18:06:32.905293 IP 10.99.131.29.40764 > 9.134.236.124.80: Flags [S], seq 2630578275, win 64240, options [mss 1424,sackOK,TS val 1518953416 ecr 0,nop,wscale 7], length 0
18:06:32.905313 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [S.], seq 3361084710, ack 2630578276, win 65160, options [mss 1460,sackOK,TS val 1729617360 ecr 1518953416,nop,wscale 7], length 0
18:06:32.958079 IP 10.99.131.29.40764 > 9.134.236.124.80: Flags [.], ack 1, win 502, options [nop,nop,TS val 1518953469 ecr 1729617360], length 0
# 三次握手结束，建立连接
18:06:32.959831 IP 10.99.131.29.40764 > 9.134.236.124.80: Flags [P.], seq 1:981, ack 1, win 502, options [nop,nop,TS val 1518953471 ecr 1729617360], length 980: HTTP: GET /output HTTP/1.1
18:06:32.959850 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], ack 981, win 502, options [nop,nop,TS val 1729617414 ecr 1518953471], length 0
18:06:32.960038 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 1:1413, ack 981, win 502, options [nop,nop,TS val 1729617414 ecr 1518953471], length 1412: HTTP: HTTP/1.1 200 OK
18:06:32.960043 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 1413:2825, ack 981, win 502, options [nop,nop,TS val 1729617414 ecr 1518953471], length 1412: HTTP
18:06:32.960058 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 2825:4237, ack 981, win 502, options [nop,nop,TS val 1729617414 ecr 1518953471], length 1412: HTTP
18:06:32.960064 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 4237:5649, ack 981, win 502, options [nop,nop,TS val 1729617414 ecr 1518953471], length 1412: HTTP
18:06:32.960119 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 5649:7061, ack 981, win 502, options [nop,nop,TS val 1729617415 ecr 1518953471], length 1412: HTTP
18:06:32.960123 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 7061:8473, ack 981, win 502, options [nop,nop,TS val 1729617415 ecr 1518953471], length 1412: HTTP
18:06:32.960144 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 8473:9885, ack 981, win 502, options [nop,nop,TS val 1729617415 ecr 1518953471], length 1412: HTTP
18:06:32.960151 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 9885:11297, ack 981, win 502, options [nop,nop,TS val 1729617415 ecr 1518953471], length 1412: HTTP
18:06:32.960155 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 11297:12709, ack 981, win 502, options [nop,nop,TS val 1729617415 ecr 1518953471], length 1412: HTTP
18:06:32.960162 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 12709:14121, ack 981, win 502, options [nop,nop,TS val 1729617415 ecr 1518953471], length 1412: HTTP
18:06:33.012699 IP 10.99.131.29.40764 > 9.134.236.124.80: Flags [.], ack 1413, win 501, options [nop,nop,TS val 1518953524 ecr 1729617414], length 0
# 等待ack，已传输数据：12708
18:06:33.012710 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 14121:15533, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012714 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 15533:16945, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012737 IP 10.99.131.29.40764 > 9.134.236.124.80: Flags [.], ack 2825, win 494, options [nop,nop,TS val 1518953524 ecr 1729617414], length 0
# 等待ack，已传输数据：15532
18:06:33.012741 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 16945:18357, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012749 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 18357:19769, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012858 IP 10.99.131.29.40764 > 9.134.236.124.80: Flags [.], ack 5649, win 494, options [nop,nop,TS val 1518953524 ecr 1729617414], length 0
# 等待ack，已传输数据：16944
18:06:33.012869 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 19769:21181, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012873 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 21181:22593, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012880 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 22593:24005, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012892 IP 10.99.131.29.40764 > 9.134.236.124.80: Flags [.], ack 14121, win 440, options [nop,nop,TS val 1518953524 ecr 1729617415], length 0
# 等待ack，已传输数据：18356
18:06:33.012902 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [P.], seq 24005:25417, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012919 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 25417:26829, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012922 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 26829:28241, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012936 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 28241:29653, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012946 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 29653:31065, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012954 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 31065:32477, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012968 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 32477:33039, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 562: HTTP
18:06:33.012973 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 33039:34451, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012980 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 34451:35863, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.012995 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 35863:37135, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1272: HTTP
18:06:33.012999 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 37135:38547, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.013010 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 38547:39959, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
18:06:33.013019 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], seq 39959:41371, ack 981, win 502, options [nop,nop,TS val 1729617467 ecr 1518953524], length 1412: HTTP
# 等待ack，已传输数据：27250
......
```
可以看到tcp慢启动的过程，每次连续发送数据的长度是以2的指数倍数增长的，而每次等待ack的时候就会因为网络延时而等待一段时间，也正是这个慢启动的过程导致了文件的实际传输时间远远大于我们之前设置的网络延时时间。
对于这个窗口的大小是两方进行协商确定的，双方会根据自己服务器的状态来通告自己的接受窗口长度给对方，这个值叫做rwnd。但是对于一个刚刚开始的TCP来说，可能还来不及跟对方协商窗口长度就需要发送数据，所以TCP会选择以一个比较小的发送窗口来开始数据传输，并且根据数据的发送和确认状态来动态增长这个窗口，这个一开始确定的窗口长度叫做cwnd。
那么这个cwnd的初始值是多少呢？
```c
__u32 tcp_init_cwnd(const struct tcp_sock *tp, const struct dst_entry *dst)
{
	__u32 cwnd = (dst ? dst_metric(dst, RTAX_INITCWND) : 0);

	if (!cwnd)
		cwnd = TCP_INIT_CWND;
	return min_t(__u32, cwnd, tp->snd_cwnd_clamp);
}
```
```c
/* TCP initial congestion window as per rfc6928 */
#define TCP_INIT_CWND		10
```
通过上面的源码可以看到初始大小是10，这也叫对应了抓包中的数据，一次性传输了10个数据包的数据。

可以通过调大两端的起始cwnd窗口大小来避免这个问题，窗口的大小存储在下面这个文件中：
```bash
cat /proc/sys/net/ipv4/tcp_init_cwnd
```
可以接着思考一下这个问题，当数据包很小，一个数据包即可传输完毕，小于1412字节，那么不会有上述的问题，同时若数据包很大几百M或几G的文件传输，同样慢启动的过程不会成为性能瓶颈，此时的瓶颈同样是网络延时，只有当数据包不大不小的时候才会有这种问题。

同样，慢启动的问题也会影响tcp的长连接。Linux默认对于一个空闲的tcp连接会重置其窗口长度。就是说，如果你的tcp连接曾经传过数据，窗口已经自适应到比较大了，这时如果连接空闲下来，不传数据，那么后续再传数据就会重新进行slowstart的过程。其开关如下：
```bash
# tcp长连接慢启动开关，若打开，tcp连接在200ms内若没有数据首发就判定成是空闲的，下一次再进行收发数据则重新开始慢启动
cat /proc/sys/net/ipv4/tcp_slow_start_after_idle
# 默认是1，默认打开
```
##### 缓存
首先来讨论一下什么是socket的缓存。
发送端的缓存通常称为`发送缓存（Send Buffer）`，用于存储待发送的数据。当应用程序向TCP发送数据时，TCP会将这些数据存储在发送缓存中，并逐个将数据发送出去。如果发送缓存已满，则TCP会阻塞应用程序，直到有足够的空间来存储新的数据。
接收端的缓存通常称为`接收缓存（Receive Buffer）`，用于存储接收到的数据。当TCP接收到数据时，会将这些数据存储在接收缓存中，并通知应用程序有新的数据到达。如果接收缓存已满，则TCP会丢弃一部分数据，以确保接收缓存不会溢出。
再来看下发送缓存和滑动窗口的关系：
![发送缓存](./fig-34.webp)
接收缓存和滑动窗口的关系：
![接收缓存](./fig-35.webp)
```bash
[root@VM-236-124-centos /var/www/html]# cat /proc/sys/net/ipv4/tcp_mem 
187995  250661  375990
[root@VM-236-124-centos /var/www/html]# cat /proc/sys/net/ipv4/tcp_rmem 
4096    131072  6291456
[root@VM-236-124-centos /var/www/html]# cat /proc/sys/net/ipv4/tcp_wmem 
4096    16384   4194304
```
文件中的三个值分别是：
- min：tcp socket buffer的最小长度；
- default：默认长度；
- max：最大长度；

在一个tcp链接中，对应的buffer长度将在min和max之间变化。导致变化的主要因素是当前内存压力。如果使用setsockopt设置了对应buffer长度的话，这个值将被忽略。相当于关闭了tcp buffer的动态调整，使用 setsockopt 设置对应buffer长度的时候，实际生效的值将是设置值的2倍。

在延时比较大的网络环境中，缓存对传输性能会产生影响。当网络延时大时，发送方发送的数据得不到及时的ack，而接受端的读缓存会收到发送端剩余写缓存的影响，由于长时间收不到ack，发送端的写缓存会缩小，这也就导致接收端的缓存同步减小，从而带宽得不到充分的利用。
那么我们要解决的问题是如何充分利用网络带宽，其实就是在等待对方返回ack前，尽可能错的发送数据，使用数据将等待网络延时这段时间填满，中间不会出现等待ack而发送端不发送数据的情况。
这样发送端的写缓存大小可以配置成`带宽 * 延时`的值，如带宽1000Mbit/s，rtt（往返延时）时间400ms，那么缓存应该调整成大约50Mbyte左右。
但是这种调整方式仅仅是适用于延时大但丢包不明显的情况，当丢包比较频繁时，性能的瓶颈就不再只受缓存的影响了，同时也受到丢包后的快速恢复和慢启动过程，这时就需要调整拥塞控制算法来调整系统的性能。
```bash
# 查看内核支持哪些拥塞避免算法
cat /proc/sys/net/ipv4/tcp_available_congestion_control
# 查看使用哪种拥塞避免算法
cat /proc/sys/net/ipv4/tcp_congestion_control
```
我们可以使用bbr拥塞避免算法，其原理是： 不再试探窗口大小，而是直接进行计算，`管道容量=带宽 * RTT`, 动态根据带宽与延时计算窗口, 在大延时网络性能更好。

#### 断开连接
tcp4次挥手
![tcp四次挥手](./fig-36.webp)
有一个经典的问题，tcp一定要四次挥手吗？先来看下面的抓包数据：
```bash
18:06:38.829883 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [F.], seq 10486031, ack 981, win 502, options [nop,nop,TS val 1729623284 ecr 1518954677], length 0
18:06:38.882206 IP 10.99.131.29.40764 > 9.134.236.124.80: Flags [F.], seq 981, ack 10486032, win 23086, options [nop,nop,TS val 1518959393 ecr 1729623284], length 0
18:06:38.882219 IP 9.134.236.124.80 > 10.99.131.29.40764: Flags [.], ack 982, win 502, options [nop,nop,TS val 1729623337 ecr 1518959393], length 0
```
可以看到这里只进行了三次挥手，中间两步的ack和FIN被合并成了一步，linux内核有延迟发送ack的机制，在接收关闭信号并确认没有数据要发往对方时，会将ack和FIN合并进行发送，具体的合并时机和机制需要进一步的进行研究。
[传送门](https://blog.csdn.net/dog250/article/details/52664508)
这里只说结论，内核有一个机制可以自动识别当前是否是pingpong场景（完全交互场景），从而依据这个判断来自动开启或关闭delay ack。
也就是说，当内核检测到两方正在进行数据交互，会将ack和数据发送合并成一个数据包，一并发给对方。如果tcp接受端在收到数据的ATO内检测到自身也发送了数据，那么就会讲pingpong设置成1，后续就可以走delay ack的逻辑了。反之若tcp接受端发现超过ATO都没有发送数据，就会将pingpong设置成0。ATO默认时间是40ms，会动态调整。
此外，不仅是在上述场景的时候才需要delay ack，有时就算pingpong是0，已经判定成非交互模式，同样需要启用delay ack。
当接受端内存吃紧的时候，会希望发送端慢一点发送数据，这种情况下需要启用delay ack。
linux内核为delay ack维护了一个计数器QUICK，pingpong=0时，当QUICK持有配额（不等于0）时，该即时ack才会发送出去，否则该ack会delay。
QUICK计数器的增加情况如下：
1. 连接初始化时，第一次接收数据，为照顾慢启动，将QUICK配额增加到最多16个段；
2. 当自动上一次接收到数据到现在又接收到数据间隔较久时，将QUICK配额增加到最多16个段；
3. 当接受端窗口缩减时，将QUICK的配额清零；
4. 当接受端窗口小于接受端缓存一半时，将QUICK的配额清零；

下面对各个阶段的状态分别进行讨论。
##### FIN_WAIT1
主动关闭连接的一方在发送FIN后会进入FIN_WAIT1状态，一般情况下，这个状态会维持一个rtt左右，但是若对方出现bug或恶意攻击未及时回传ack，可能会导致这个状态维持比较久的时间。这时，重启应用程序并不能解决问题，因为此时应用程序已经认为tcp已经关闭连接，后续的处理过程是内核行为，不关联应用程序。而内核维护这种tcp连接需要消耗内存，因此如果这种状态的连接多了会产生针对内存的Dos攻击。

可以通过下面的文件查看内核中维护FIN_WAIT1状态的上限，这个值一般是内核根据内存动态调整的，一般不需要修改。
```bash
# 查看内核中维护FIN_WAIT1状态的上限
cat /proc/sys/net/ipv4/tcp_max_orphans
```
FIN_WAIT1的等待时长与FIN的重试次数有关，内核中可以通过下面的文件进行配置：
```bash
cat /proc/sys/net/ipv4/tcp_orphan_retries
```
默认值是0，若使用默认值，内核会重试8次，间隔时间会以`TCP_RTO_MIN`为单位以2的指数增长，`TCP_RTO_MIN`在内核中被设置成200ms。
```c
#define TCP_RTO_MIN	((unsigned)(HZ/5))
```
每次重试间隔如下：
第一次重试：200 X 2^0 = 200ms
第二次重试：200 X 2^1 = 400ms
第三次重试：200 X 2^2 = 800ms
第四次重试：200 X 2^3 = 1600ms
...

##### FIN_WAIT2
主动关闭方在接受到FIN的ack后会进入FIN_WAIT2状态，等待对方发送的FIN，接收到FIN并恢复ack后进入TIME_WAIT状态。在FIN_WAIT2状态下不会发送数据，但是会接收数据，FIN_WAIT2状态也有超时限制，通过如下文件查看，默认是60s：
```bash
cat /proc/sys/net/ipv4/tcp_fin_timeout
```
进一步研究：[传送门](https://blog.csdn.net/dog250/article/details/81256550)
这里只说结论，FIN_WAIT2状态超时后，主动关闭方不会给对方传递任何消息，不会发送reset，也不会进入TIME_WAIT状态，连接直接消失。

##### TIME_WAIT
这个状态的目的是为了保证对方可以收到最后的ack，可以接受fin重传ack。
一般这个状态的时间是2MSL（一个数据分片在网络中能够生存的最长时间），谁先close谁就会先进入TIME_WAIT状态。
```c
#define TCP_TIMEWAIT_LEN (60*HZ) /* how long to wait to destroy TIME-WAIT
                                  * state, about 60 seconds     */
```
linux内核中这个状态的时间设置成60s。如果服务器上的TIME_WAIT状态过多会耗尽端口号、消耗内存、消耗cpu。端口号的上限是65525.
可以通过如下几种方式解决这个问题：
1. 重用端口；
2. 限制TIME_WAIT状态的最大连接数；
3. 直接发送reset断开连接；


```bash
# 重用TIME_WITE状态的端口
# 0:关闭重用； 1:开启重用； 2:仅在loopback(回环地址)上重用
[root@VM-236-124-centos /var/www/html]# cat /proc/sys/net/ipv4/tcp_tw_reuse 
1
# 系统中维护TIME_WITE状态的最大连接个数，不建议设的太大
[root@VM-236-124-centos /var/www/html]# cat /proc/sys/net/ipv4/tcp_max_tw_buckets 
524288
```
也可以通过`setsockopt`函数，对tcp的socket开启`SO_LINGER`选项，那么close这个连接的时候将会从标准的四次握手转成直接发送rst断开连接，越过所有状态。
##### CLOSE_WAIT
被关闭方在接收到FIN后会回复ack，之后会进入CLOSE_WAIT状态，直到确认没有数据需要发送，并发送FIN前都会维持这个状态。
若在业务中发现出现大量的CLOSE_WAIT状态，可能是应用层的代码有bug，tcp通知应用层对方已经关闭，但应用层确没反应，也就是说被动关闭方没有正确处理socket事件。
##### LAST_ACK
被关闭方在发出要与对方关闭连接的FIN后，会进入LAST_ACK状态，等待对方发送的ack。
这个状态的超时时间也是有重试次数与间隔时间决定：
```bash
cat /proc/sys/net/ipv4/tcp_orphan_retries
```
默认值是0，若使用默认值，内核会重试8次，间隔时间会以`TCP_RTO_MIN`为单位以2的指数增长，`TCP_RTO_MIN`在内核中被设置成200ms。

```
当你厌恶你身边的人，表达厌恶最好的方式不是和他们争吵，而是自己勤快点儿，加把劲离开他们，那样，他们就永远从你的生活中消失，和死了差不多。
------罗翔
```