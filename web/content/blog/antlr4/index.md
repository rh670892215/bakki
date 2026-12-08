---
title: "antlr4学习"
date: 2023-08-04
summary: "ANTLR 4 在 macOS 上的安装与环境变量配置。"
tags: ["ANTLR", "工具"]
draft: false
---

mac安装antlr4
```bash
cd /usr/local/lib
curl -O https://www.antlr.org/download/antlr-4.9-complete.jar
```
安装前确认已安装jdk；

配置环境变量
```bash
export CLASSPATH=".:/usr/local/lib/antlr-4.9-complete.jar:$CLASSPATH"
alias antlr4='java -Xmx500M -cp "/usr/local/lib/antlr-4.9-complete.jar:$CLASSPATH" org.antlr.v4.Tool'
alias grun='java -Xmx500M -cp "/usr/local/lib/antlr-4.9-complete.jar:$CLASSPATH" org.antlr.v4.gui.TestRig'
```

注意按上面的方式配置完后，关闭终端后可能会失效，可按照如下方式配置永久生效。
首先查看正在使用的`shell`：
```bash
echo $SHELL
```
我这里是`zsh`。

```bash
vim ~/.zshrc
```
编辑`~/.zshrc`文件，在文件末尾附加上面配置环境变量的指令。
编辑后重新加载文件后就永久生效了～
```bash
source  ~/.zshrc
```

