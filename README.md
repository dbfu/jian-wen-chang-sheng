# 仙魔问道

[开始修行](https://dbfu.github.io/jian-wen-chang-sheng/)

在剑修、法修、体修和魔修中选择一派，搭配功法与心法，闯过十重秘境。四档难度各自保存进度。

- 电脑上用 WASD 或方向键移动，空格瞬步，E 释放绝技，数字键 1、2、3 选牌。
- 手机上拖动屏幕移动，点击右下角按钮施法。
- 进度、战绩和设置保存在当前浏览器的本地存储中。清除站点数据会删除存档。

## 本地运行

使用 Node.js 22.12 或更高版本的 Node.js 22，在项目目录运行以下命令。

```sh
npm ci
npm run dev
```

打开 Vite 输出的地址。同一局域网的手机可访问终端中标为 Network 的地址。

## 测试与发布

```sh
npm test
npm run build
npm run preview
```

Vite 将静态网页生成到 `dist/`。推送到 `main` 后，[GitHub Actions](.github/workflows/pages.yml) 会运行测试并构建游戏，测试和构建均通过后才将 `dist/` 发布到 GitHub Pages。

## 许可

Copyright © 2026 dbfu

游戏源代码按 [GNU GPL v3.0](LICENSE)（`GPL-3.0-only`）发布，不提供任何担保。

- 美术素材（包括 WebP 和 SVG 文件）不在上述代码许可范围内，保留原有权利。
- 游戏字体及加载页使用的字体子集沿用 SIL Open Font License 1.1，详见 [马善政](public/fonts/ma-shan-zheng.txt) 和 [Noto Serif SC](public/fonts/noto-serif-sc.txt) 的许可文件。
