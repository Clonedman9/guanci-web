# 观词 · 网页版（单文件 HTML 即开即用）

《观词》离线中文概括维度词典的纯前端网页版，收录 722 个词条、32 个主题、86 组常见问法、12 个多角度情境和 64 条编写参考。

## 在线使用（GitHub Pages）

- 在线访问：<https://clonedman9.github.io/guanci-web/>

## 本地即开即用

根目录的 [`index.html`](./index.html) 已把词库、样式、脚本、图标、配图与字体全部内联为单个 HTML 文件：

1. 直接下载或克隆本仓库中的 `index.html`；
2. 双击用任意现代浏览器打开即可使用，**无需安装依赖、无需本地服务器、完全离线运行**；
3. 收藏、错题与练习进度保存在当前浏览器的 `localStorage` 中，不向任何外部服务器发送请求。

## 二次修改与重新构建

如需修改词库（`content/*.json`）或界面（`src/*`），只需 Node.js 18+（零第三方构建依赖）：

```bash
node build.js
node --test tests/core.test.js tests/data.test.js
```

标题字体子集采用 Noto Serif CJK SC，许可见 [`OFL.txt`](./OFL.txt)。
