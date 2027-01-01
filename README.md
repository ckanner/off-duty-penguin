# 接住我，别接活

**第一季《谁回了「收到」》**　[看分镜](docs/season-boards.jpg) · [七集导演稿](docs/season.md) · [制作进度](docs/progress.md) · [本机验收](docs/season-build.md)

每周五晚上七点，小困准时下班。周六早上七点，他也准时开会。

这周，白总发来一条 59 秒的语音。今晚谁回「收到」，明早谁主讲。小困管住了自己的翅膀，没管住猫。

## 第 02 话 · 我的包转正了

[第二条独立作品的试玩与制作说明](docs/lift.md) · [官方包和启动时间](docs/lift-acceptance.md) · 在仓库中运行 `npm run lift`，打开 `out/lift/play.html`。先给公文包发牌，再选「照章拎」「信它一次」「扣上包」。看看十八楼睡着的是谁。

[五幕导演稿](docs/lift-directing.md) · [看四次退件](docs/lift-returns.jpg) · [两趟电梯的模拟器截图](docs/lift-five-acts.jpg)

一张工牌，两层楼，四种退回加班单的方法。两张餐券里，有一张的主人还没露面。

## 续作设计 · 下班请带好随身物品

在电梯里给包发工牌，看看谁把谁拎下班。[第 2 至 6 话剧本](docs/homebound.md) · [试播、活动和发行建议](docs/homebound-release.md)。首作的七集在同一条作品中。续作按独立作品编号，第 03 至 06 话保留设计稿。

[![五话封面](docs/homebound-boards.jpg)](design/homebound/README.md)

[打开续作分镜的说明](design/homebound/README.md)。本机双击 `design/homebound/index.html`，或解压 Verify 的 `homebound-design` 附件后打开 `homebound.html`。点公文包，再选「照章拎」。分镜用于审片，首作的正式玩法见下文。

## 先演一遍

有试玩文件，直接用浏览器打开 `play.html`。从 GitHub 获取时，在 [Verify](https://github.com/ckanner/off-duty-penguin/actions/workflows/ci.yml) 里选主分支最近一次成功运行，下载 `off-duty-local` 开头的附件，解压后打开。已登录 GitHub 的账号在附件保留期内可以下载。

从源码试玩，装好 Node.js 24 后，在仓库根目录运行以下两条命令，再双击 `out/play.html`。普通离线试玩不需要抖音账号。

```sh
npm ci --ignore-scripts
npm run play
```

1. 等沙发滑到左边企鹅下方，轻点冰块，马上松手。接歪了也能继续。点右边的「接被子」，这次等沙发到右边再点。点「追下集」。
2. 看清奶茶在哪边，等坐垫对齐点一下。留意谁戴上了主持牌。第一次建议选「查爪印」，夜里还有两场戏。「睡到早会」可以从第二集直达第五集。
3. 两个按钮就选一个。碰到闹钟或印章，等它挪到目标上方再点。想省掉翻页，从第二集起可以打开「连播」。关键选择始终由你操作。
4. 天台合影里点「拆信」。只想换个片尾，选「改结局」从第六集重盖。想改更早的事，按信里的提示回到对应一集。点「从头追」从冰面开始。
5. 走到第二集后中途关掉，下次打开时可在冰面点「续看」。继续之前也能从头玩。离线存档只在同一浏览器能读到原文件存储时可用，详见[续看规则](docs/bookmark.md)。

鼠标左键或一根手指都行。时机决定落点，不用拖沙发。每集有自己的结果。七集合在一条竖屏里，最后有六种收尾、七封[周一来信](docs/letters.md)。[轻拨弦和房间的钟声](docs/score.md)伴随七集。19 条短拟音做动作反馈，响起时音乐会轻下来。浏览器若拦截自动播放，点破冰后起乐。静音时看表情和字幕就能玩。

想先看片，打开本机的 `out/acceptance/index.html`。从源码生成需要 Chromium 和 FFmpeg，运行 `npm run theater`。再执行 `npm run kit` 可导出整季离线审片包。完整解压后打开最外层的 `index.html`，三段样片、试玩和两套分镜都可以离线看。若浏览器播不出样片，点「另存原片」，也可以从 `out/reels` 用系统播放器打开 MP4。首次试玩建议直接从冰面开始。

![第一季分镜](docs/season-boards.jpg)

## 看设计与验收

- 本地直接打开 [互动分镜台](design/season/index.html)。另有[原画记录](design/season/art.md)、[中文排版](design/season/lettering.md)和[连播设计](docs/playback.md)。
- [全季验收与实机边界](docs/season-build.md) · [离线回归和小站打包](docs/verification.md) · [测量方法](docs/measurement.md)
- [发行清单与封面](docs/launch.md) · [首玩观察与追剧意愿](docs/operations.md) · [里程碑](https://github.com/ckanner/off-duty-penguin/milestones) · [代码评审](https://github.com/ckanner/off-duty-penguin/pulls?q=is%3Apr)
- [首集取舍](docs/episode.md) · [首集分镜](design/index.html) · [首集导演稿](docs/directing.md) · [首集验收存档](docs/comedy-build.md)

面向抖音小站竖屏推荐流，全部互动在 Feed 内完成。公开仓库只放原创作品、代码和可复核资料。官方 SDK、验收 ZIP、账号和预览链接保留在本机。首作的开场台词版已公开，保留七集、配乐和操作音效。上期扶持已登记一次，投放待核。见[开场分镜](docs/opening.md)和[交付进度](docs/progress.md)。
