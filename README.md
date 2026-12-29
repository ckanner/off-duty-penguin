# 接住我，别接活

**第一季《谁回了「收到」》**　[互动分镜台](design/season/index.html) · [七集导演稿](docs/season.md) · [28 个镜头](docs/season-boards.jpg) · [进度](docs/progress.md)

**目前可玩的第一集《沙发只有一张》**

一只刚下班的企鹅和公文包冻在一起。沙发滑到企鹅下面时点一下。接偏了，包睡沙发，自己睡地毯。

**先玩一局**　已有离线版就双击 `out/play.html`。从源码开始，用 Node.js 24 运行 `npm ci --ignore-scripts` 和 `npm run play`。桌面用鼠标左键，手机用一根手指。

1. 看沙发滑到左边企鹅正下方，在冰块上轻点一下，马上松手。沙发停在哪儿，决定它能接住谁。
2. 约一秒半后，点「重来」再试。想看下一幕就点右边的「接被子」。
3. 这一回等沙发移到右边被子下再点，避开左侧的语音。「再玩一局」会回到第一幕。

**找齐五个结局**　第一幕试试让沙发偏左、刚过中线一点、明显偏右。第二幕分别试左和右。不用拖动沙发，点不同位置也不会改变方向。

**三条衔接**　第一幕的三个结果分别带出一条语音前情。第二幕都能接住被子或语音。`npm run study` 生成仅第二幕入口文案不同的两份离线对照。发行版显示「接被子」。

**本机验收**　[短剧版](docs/comedy-build.md)已完成本机同包复核。官方模拟器 284 次点按，两档各走完六条路线。另用鼠标和触屏在独立版实时操作。见[交付进度](docs/progress.md)。首次从公开仓库检出请先看[本地验收与打包](docs/verification.md)，仓库不包含官方 SDK、登录状态或已核 ZIP。新版尚未上传、在手机端验收或投稿。

可点击的八张分镜稿可直接打开 `design/index.html`。小站项目入口位于 [game](game)。

**一局有结局，第二幕自己选。** 看完第一幕可以重来，也可以接被子。工作调了个方向，这次是老板的 59 秒语音。

- [首集导演稿与拟音](docs/directing.md) · [五组表演稿](docs/beats.jpg) · [35 张动作定帧](docs/acting-contact.jpg)
- [短剧版加载、动作和声音实测](docs/comedy-build.md) · [测量方法](docs/measurement.md)
- [上一版的本机验收](docs/accepted-build.md) · [三条前情对照图](docs/storyboards.jpg)
- [首集方案与四轮稿取舍](docs/episode.md)
- [美术与交互规格](docs/design.md) · [设计稿源文件](design/index.html)
- [排期、验收与进度](docs/progress.md)
- [离线验收与小站装配](docs/verification.md) · [GitHub CI 和试玩包](https://github.com/ckanner/off-duty-penguin/actions/workflows/ci.yml)
- [发行清单与封面](docs/launch.md) · [首玩观察和运营](docs/operations.md)
- [里程碑](https://github.com/ckanner/off-duty-penguin/milestones) · [任务](https://github.com/ckanner/off-duty-penguin/issues) · [代码评审](https://github.com/ckanner/off-duty-penguin/pulls?q=is%3Apr)

面向抖音小站竖屏推荐流。账号授权、同包真机、平台投稿和真实玩家观察单独记录。仓库内不保存账号、预览二维码或用户标识。

![两幕的首屏、开冰和五个结果](docs/artboards.png)
