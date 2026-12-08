---
title: "git相关"
date: 2023-08-09
summary: "日常开发常用的 Git 命令备忘：配置、日志、回退、合并与撤销提交。"
tags: ["Git", "工具"]
draft: false
---

本文记录日常开发中遇到的一些git指令作为备忘；

### 配置相关
查看配置：
```bash
# 查看全部配置
git config -l

# 查看用户名
git config user.name

# 查看用户邮箱
git config user.email
```
修改配置：
```bash
git config --global user.name "username"

git config --global user.email "email"

```

### 日常使用
查看 git 日志
```bash
git log
```
回退到指定位置的 commit，使用交互式的方式进行 commit 合并
```bash
git rebase -i 「commit id」
```
撤销commit
```bash
git reset --soft HEAD^
# 回滚
git reset --hard HEAD^ # 回退到上个版本

git reset --hard HEAD~3 # 回退到前3次提交之前，以此类推，回退到n次提交之前

git reset --hard commit_id # 退到/进到，指定commit的哈希码（这次提交之前或之后的提交都会回滚）
```
回滚后提交可能会失败，必须强制提交
```bash
# 强推到远程：(可能需要解决对应分支的保护状态)
git push origin HEAD --force
```

