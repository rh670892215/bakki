---
title: "linux命令记录"
date: 2023-09-18
summary: "常用 Linux 命令备忘：查找大文件、递归搜索、history 显示执行时间与 tcpdump 抓包。"
tags: ["Linux", "工具"]
draft: false
---

## 导语
本文记录一些积累的linux指令作为备忘。
## 记录
### find
查找大文件
```bash
find . -type f -size +80M
```
### grep
递归查找指定目录下包含关键字的文件
```bash
grep -r "fd2=open" /data/home/bankren
```

### history
history默认只显示序号和命令，执行如下指令可以临时显示指令的执行时间：
```bash
export HISTTIMEFORMAT='%F %T'
```

### tcpdump
抓包指令：
```bash
# 使用 tcpdump 工具来捕获指定网络接口上满足特定条件的网络流量，并以详细的方式显示捕获的数据包内容。
tcpdump -i eth1 '(tcp dst port 14799 and dst host 9.220.207.1 )' -Xlnps0 
```
参数含义如下：
- -i eth1 指定要监听的网络接口为 eth1。这表示 tcpdump 将在 eth1 网络接口上进行数据包捕获。
- (tcp dst port 14799 and dst host 9.220.207.1) 是过滤条件，用于指定要捕获的数据包的特定属性。在这个例子中，它指定了两个条件：
  - tcp dst port 14799：表示只捕获目标端口号为 14799 的 TCP 数据包。
  - dst host 9.220.207.1：表示只捕获目标主机为 9.220.207.1 的数据包。
- -Xlnps0 是一些选项参数，用于指定输出格式和其他设置：
  - -X：以十六进制和ASCII码的形式显示数据包的内容。
  - -l：启用行缓冲模式，即实时显示捕获的数据包，而不是缓冲一段时间后再显示。
  - -n：禁用主机名解析，以IP地址的形式显示主机。
  - -p：禁止将网络接口设置为混杂模式，只捕获发送给本机的数据包。
  - -s0：设置捕获数据包的最大长度为无限制。

综上：这个指令的作用是在 eth1 网络接口上捕获目标端口号为 14799，目标主机为 9.220.207.1 的 TCP 数据包，并以详细的十六进制和ASCII码形式实时显示捕获的数据包内容。
