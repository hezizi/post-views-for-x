# 隐私权限表

在开发者后台「隐私权」页填写。

## 单一用途说明

```text
在 X（x.com / twitter.com）网页版的帖子底部显示该帖子的浏览量。
```

```text
Shows each post's view count at the bottom of posts on the X (x.com / twitter.com) website.
```

## 权限理由

扩展没有申请 `permissions`，后台只会要求说明网站访问权限（内容脚本运行的网址）。

```text
扩展只在 X 的页面上运行内容脚本，读取页面里已有的帖子浏览量并显示在帖子底部。不访问其他网站，不发送任何请求。
```

```text
The content script runs only on X pages. It reads view counts already present on the page and displays them at the bottom of posts. It accesses no other site and sends no requests.
```

## 远程代码

选「否，我不使用远程代码」。所有代码都打包在扩展内。

## 数据使用

所有数据类型都**不勾选**。浏览量只在浏览器本地读取和显示，不会离开设备，也不保存。

三项声明全部勾选：

- 不会出于已获批准的用途之外的用途向第三方出售或传输用户数据
- 不会为与商品的单一用途无关的目的而使用或转移用户数据
- 不会为确定信用度或用于贷款而使用或转移用户数据

## 隐私政策网址

扩展不收集用户数据，可以不填。若想填写，把 [privacy-policy.md](./privacy-policy.md) 发布到一个公开网址（例如 GitHub 仓库里的该文件页面），再填入该网址。
