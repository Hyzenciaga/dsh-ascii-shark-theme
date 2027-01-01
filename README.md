<h1 align="center">ASCII Shark</h1>
<p align="center">给 DeepSeek Harness 的对话窗口添一片字符海。</p>
<p align="center">
  <a href="README.md"><img alt="简体中文" src="https://img.shields.io/badge/简体中文-267B86?style=for-the-badge"></a>
  <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-394B58?style=for-the-badge"></a>
</p>
<p align="center">
  <a href="https://github.com/Hyzenciaga/dsh-ascii-shark-theme/archive/refs/heads/main.zip">下载插件</a> · <a href="LICENSE">MIT</a> · <a href="https://github.com/Hyzenciaga/dsh-ascii-shark-theme/issues">反馈问题</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/lagoon.png">
  <img src="docs/mist.png" alt="字符海洋：经典鲨、虎鲸和锤头鲨游过鱼群" width="100%">
</picture>

<p align="center"><sub>引擎实帧 · <a href="docs/mist.png">雾海灰／浅色</a> · <a href="docs/lagoon.png">浅湾青／深色</a></sub></p>

发出第一条消息后，鲨鱼也可以留在对话里。鱼群遇到追逐会转向、散开，再慢慢聚拢。想专心阅读时，可以降低游速、定格画面，或让海洋只在新建会话时出现。

这是一个独立的社区插件。动画由 Canvas 实时绘制，无需下载视频、字体或图片。

## 安装

1. [下载 ZIP](https://github.com/Hyzenciaga/dsh-ascii-shark-theme/archive/refs/heads/main.zip)，解压到准备长期保留的位置。
2. 在 DSH 的 **插件 → 添加插件** 中选择本地目录，指向包含 `package.json`、`cordis.patch.yml` 和 `lib/client.js` 的文件夹。已包含构建产物，无需运行 npm。
3. 确认插件已启用，打开左侧栏的 **ASCII Shark**。如果列表被折叠，查看「更多」。

首次安装默认只在侧边栏显示入口。升级会保留已保存的选择。在 **插件 → ASCII Shark → 设置 → 入口展示位置** 中，可切换「仅侧边栏」「仅设置」或「两边显示」。本地安装可能链接到原目录，请勿在启用期间移动或删除它。

## 调一片适合自己的海

设置页的实时预览和实际背景使用同一套引擎。先选配色和鱼种，再调节动效。

| 想要的效果 | 怎么调 |
| --- | --- |
| 安静阅读 | 选择「会话区」和「雾海灰」，降低不透明度或游速。想让已有会话保持纯净，就选「仅新建会话」。 |
| 让鱼游过侧栏 | 选择「整个窗口」。海洋在界面下方，侧栏、气泡和输入卡片各自遮挡经过的鱼。 |
| 搭配不同鱼种 | 在九张图鉴中多选，设置 1–5 只。按选中顺序循环，或开启「随机」从已选种类中抽取。 |
| 只看主鱼 | 将鱼群密度调到 0；主鱼大小和尾迹可以单独调整。 |
| 截取静帧 | 开启「定格」。关闭皮肤可恢复 DSH 原有外观，保留偏好；要重新开始，可恢复默认外观。 |

雾海灰、浅湾青、深海蓝、琥珀金均跟随 DSH 明暗主题。系统开启「减弱动效」时显示静帧，页面隐藏时暂停动画。偏好保存在当前浏览器的 `localStorage`（`local.tide.v1`），插件不上传会话或设置。

## 九种鱼，自己搭配

![由插件图鉴渲染器绘制的九种鱼](docs/species.png)

试试依次选中「虎鲸」和「长尾鲨」，数量调到 3。出场顺序就是虎鲸、长尾鲨、虎鲸。打开随机后，仍然只会从这两种里抽取。

## 兼容性与开发

面向 DSH `0.4.0-rc.2` 的 Web 客户端（含桌面版内嵌界面）。部分透光效果依赖 DSH 的布局标记，升级后若出现遮挡，可先切回「仅新建会话」。报告问题时请附上 DSH 版本、操作系统、主题和显示范围，截图请遮盖私人信息。

使用 Node.js 22+ 和 npm，在项目根目录运行：

```sh
npm ci
npm run check
npm run build
npm test
```

修改源码后请一并提交重新生成的 `lib/client.js`。测试比较同宽高比下 1440 × 810 和 3840 × 2160 的模拟与字符网格；计时不含浏览器绘制和合成，不代表实际帧率。

## 来源与授权

- [stackedlol/ascii-sharks](https://github.com/stackedlol/ascii-sharks) · drewdi：鱼群、捕食、脊柱运动与字符光栅化。
- [OGHong/dsh-theme](https://github.com/OGHong/dsh-theme) · OG Hong：DSH 移植、虎鲸造型、主题与生命周期。

本项目在此基础上增加持续会话背景、分层透光、固定 124 列网格、实时预览和多选图鉴。采用 [MIT 许可](LICENSE)，再分发时请保留版权与许可全文。上游历史说明见 [NOTICE](NOTICE.md)。
