# 验收与打包

适用范围是竖屏信息流里的完整第一季。下文把可离线复现的结果、官方环境和真实玩家分开记录。具体代码随 [PR](https://github.com/ckanner/off-duty-penguin/pulls?q=is%3Apr) 追踪。每个候选以 ZIP 的 SHA-256 确认身份。

**[第一季验收与启动实测](season-build.md)**　首集两幕之后点「追下集」。整季在纯 Feed 中走完。只有旧草稿在安卓打开过，整季包尚未在手机上实测或投稿。

## 全季复核

- [分镜台](../design/season/index.html)用独立脚本操作。先走完整夜班再试捷径，选择回到正确的集，幕间不会跳过玩家决定。
- [剧情](../game/serial.js)遍历 384 条完整路线与 96 条短路线。组合计数只表示决策历史。画面按实际收尾分成六种，有七封信。测试另查伪造历史、越过开信动画、选择中断、连播与存档。
- [实玩](../tools/season-play.mjs)在 390 × 761、360 × 780 使用触摸与受控的帧时钟。用 `PORTRAIT_EDGES=1 node tools/season-play.mjs` 加跑 320 × 568 与 430 × 932。读取画布像素核对 27 个标题、道具、操作、来信和两种密度下隐藏合影中猫脸的可见性。每次打开来信，单独检查署名和时间的墨色像素与空间占比。重载版独立复查存档。实时走戏用鼠标与触摸，按画面等待，分别留记录。
- [整季包](../tools/official.mjs)沿用首集六组计划，追加 11 组从冰面开始的路线，每组分别走两种像素密度。每个脚本最多 12 步。只执行官方 CLI 指定的触摸脚本。有声版包内共 12 张图、19 条拟音和 1 段循环配乐。独立文件运行 `node tools/score-play.mjs`，分别检查允许自动播放和需要点按的路径、音乐恢复、首声与循环。独立详情只测冷启动。完整原始包、账号、日志与本机地址不进 GitHub。
- [首集独立验收存档](comedy-build.md)记录整季制作前的数字。历史版本的 284 次操作、11 条音效和单个重玩按钮只对应那一版。

## 首集回归与历史基线

| 范围 | 方式与结果 | 限制 |
|---|---|---|
| 设计 | 点击八个分镜，检查前进、重来、换边、五个结果。可打开 [交互稿](../design/index.html) | 固定演示 |
| 时机和输入 | 首幕 3800、加演 3100 个逐毫秒样本，压线两端、过早抬手、按住、划动、多指、取消、重开、切后台计时。六个故意改错的规则均令对应测试失败 | 只验证写出的规则 |
| 几何 | 宽 280–500、长宽比约 1.60–2.45 的 73,378 个竖屏整数宽高组合，检查边界、可见性和最小热区。另测非对称遮挡、窗口变动及极窄冲突 | 无宿主时按参考范围推算。冲突会留告警并暂停点按，须在目标端复查 |
| 实际浏览器 | Chromium 实时触屏从开场到重玩。独立文件也经 WebKit 和 Firefox 检查。先前发现过 Firefox 在本地文件媒体加载阶段延迟 load、桌面缩放画布溢出和 360×640 误判冲突，均已修复并重试 | 浏览器内核无法证明抖音真机表现 |
| 可见结果 | Chromium 的本地文件用受控帧钟、真实浏览器 tap 事件，分别在 360×780 DPR 1 和 390×845 DPR 2 覆盖五个结局、重试、三条前情、六条连续路线和重玩。按实际画布的字形与按钮颜色断言。额外合成无效指针序列测试取消和多指 | 合成事件只用于浏览器反例。未改变游戏内部状态 |
| 资源 | 五张图与 11 个音效。逐项核对尺寸、图集边界、路径、单声道 44.1 kHz 80 kbps，浏览器解码 11 个文件。两次离线生成的拟音散列一致 | 文件解码和真人听感分别验收 |
| 参考工具 | 本机 1.3.1 配套的 `check-canvas2d.py` 在最终 ZIP 跑 `web-policy-v1` 与 `android-detail-41.5.0-sample`，两者都为零错误零告警 | 这里只是可识别 API 的扫描，不能证明 Android 真机运行 |

## 追加复核

- 无宿主参考比例扫描不能代表每个框架遮挡组合。另取八个窗口，分别改变四种顶距、四种右侧避让宽度和五种底部占用，共 640 组。初版有 45 组可能让结局角色下缘进入按钮区。修复后，镜头仅在必要时微移或缩小，沙发判定与热区不变。以 320×568、顶部 28、右侧 44、底部 210 为例，按扩大后的包围盒计算，角色下界 311.78，按钮起点 316.22。640 组复验通过。数据来自合成布局检查，仍需真实容器快照。
- 首次只测标题和控件，漏画物件仍可能通过。现在用已审分镜对照两种 DPR 的 30 处主体区域，覆盖脸、包、冰、沙发、被子和语音。单独在隔离副本跳过公文包绘制，原断言仍成功，新增对照在两套首屏、双接和工作独占共六处识别异常。下落中间帧存在相位差，保留截图供目检。
- 从公开仓库重新检出后核对设计、浏览器和生成文件。跨系统压缩与渲染可有差异，不能用两个浏览器文件看起来相同替代官方 ZIP 指纹匹配。录像由浏览器画布按受控帧钟采集，不代表手机帧率。

以下为 320×568 合成布局截取，顶部预留 110、底部 210、右侧 84。上排基线，下排修复后。从左到右分别是包独占、盖被子、收到语音。可以直接检查倒地的企鹅与重来按钮的间隔。此图没有宿主叠层。

![三种短屏定格调整前后](compact-comparison.png)

## 重跑离线版

播放器先执行全部素材的导出。道具图的颜色量化在两种机器上曾有差异。[离线导出处理](../tools/standalone-art.mjs)只在原画与导出设置都符合本次记录时使用[定稿图](../design/exports/props.png)。更新这两项中的任一项，离线预览即使用新生成的文件。重新定稿时，先按小站实测图核对效果，再在同一 PR 里替换定稿图和 `propsEdition` 的三条 SHA-256。不要通过修改指纹来跳过有差异的画面。平台装配仍使用原有媒体导出流程。

Node 24、npm 和 Python 3.9 或更高版本。建议使用 Chrome 系列浏览器跑回归。若电脑已有兼容的 Chrome，设置 `CHROMIUM` 为可执行文件路径即可。否则先安装 Playwright 自带浏览器。

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm test
node tools/design-check.mjs
node tools/season-design.mjs
node tools/board-hold.mjs
node tools/film-wait.mjs
npm run journeys
node tools/smoke.mjs
node tools/study.mjs
node tools/takes.mjs
node tools/season-play.mjs
node tools/season-resume.mjs
node tools/season-live.mjs tap
node tools/season-live.mjs mouse
```

整季审片在本地执行 `npm run theater`，或在 `out/season` 已完成实玩时依次运行 `node tools/season-reel.mjs` 和 `node tools/screening.mjs`。在 `out/acceptance/index.html` 看三段实录、逐集图解与周一来信。工具会对照游戏 HTML、截图和导出的电影，不混用不同文件。录像生成需要带 libx264、AAC 的 ffmpeg。用可解码 H.264 / AAC 的 Chrome 运行 `CHROMIUM="$CHROME_PATH" node tools/check-screening.mjs`，检查五种视口、三条原片、分段播放、分集、信件和本机截图入口。GitHub Verify 有两项并行工作。主线检查分镜、测试、开场、整季和重载，附上离线试玩、片尾、来信与续看画面。另一项独立构建试玩，检查短屏与长屏、首次追剧以及三条剪辑，均通过后才合并。CI 不合成视频。用 `STILLS=1` 在 `out/shot-check` 单独抽取镜头并核对声音事件，避免覆盖审片实录。浏览器受控时钟决定画面时间，片中的声音按本次实际播放请求与本机拟音重新合成。原片支持在新标签页打开。加载数字需同一份本地采样。

想把离线整季带到另一台电脑，在 `npm run theater` 后执行 `npm run kit`。将 `out/接住我别接活-第一季审片.zip` 完整解压到新目录，再打开最外层的 `index.html`。要做不剧透的首次观察，只打开包内的 `out/play.html`。审片包从新的临时目录单独构建，含三条电影、正片、七集图解、信件、封面、首集原画台和可操作分镜。它不读取旧的审片目录，不带官方 ZIP、模拟器链接或账号记录。在解压根目录运行 `CHROMIUM="$CHROME_PATH" node "$PROJECT/tools/check-screening.mjs" --kit` 可检查入口跳转、离线链接、播放器、每封信和所有章节。PROJECT 指向本机源码根目录。

首集实时走完六条路线，另用 `node tools/walk.mjs tap` 和 `node tools/walk.mjs mouse`。连续重开与定格后停画检查使用 `node tools/replay-loop.mjs`。重新剪片需先安装 ffmpeg，再执行 `node tools/rehearsal.mjs`。启动分段对照和首声另见[测量说明](measurement.md)。

`out/play.html` 是可直接双击的独立游戏。`out/paths/` 的截图由运行时生成。Playwright 只操作独立版或本地资料页面。小站包的操作由官方 CLI 执行。GitHub Actions 检查相同路径，[运行记录](https://github.com/ckanner/off-duty-penguin/actions/workflows/ci.yml)中成功任务随附离线版、16 张首集流程截图、一张 35 帧的动作拼图、双档剧情数据、六张片尾、七封信和十张续看截图，当前保留 14 天。GitHub 的[下载说明](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)适用于有读取权限的登录用户。

## 抖音小站

参考[官方创作指引](https://creator.douyin.com/doubridge/portal/guide)、[安装文档](https://creator.douyin.com/doubridge/interact_bridge_cli/install.md)、[SDK 文档](https://creator.douyin.com/doubridge/sdk?tab=sdk)。本机核对 CLI 与配套技能 1.3.1，CLI 报告 SDK 3.0.0。命令行授权需本人在官方页面确认，网页登录不能替代。

```sh
douyin-interact-bridge-cli version --json
douyin-interact-bridge-cli upgrade --check --json
douyin-interact-bridge-cli auth status --require-access --json
```

如未授权，运行 `douyin-interact-bridge-cli login --json`，浏览器确认后运行 `douyin-interact-bridge-cli auth wait --json`，再检查资格。仅在退出码为 0 且 `access_granted` 为真时继续。不要把授权链接和本地状态粘贴进公开 issue。

### 查看已验收的版本

在验收工作站运行 `npm run preview -- --check`，只读比对 `out/reviewed` 的 ZIP、官方记录与截图。运行 `npm run preview` 会核对后再打开本机模拟器。可传入指定的私有取证目录，例如 `npm run preview -- --check "$CANDIDATE"`。桌面浏览器打开 CLI 给出的地址。关闭地址栏标签页后，只要 CLI 会话运行中就能再次打开。此地址仅供当前电脑使用，不可作为真机二维码。

### 从源码制作另一份本地包

先完成 npm 依赖安装、CLI 授权和技能安装。另需 Python 3 运行官方脚本和 ZIP 核对。使用干净的 Git 检出，执行 `npm run candidate`。若官方技能不在默认目录，可设置 `DOUYIN_INTERACT_BRIDGE_SKILL_DIR`。该命令只生成本机候选和证据，不能代替创作者确认或发布。

1. 读取权限与版本，创建临时官方 Canvas 模板。通过白名单装配源码和媒体，SDK、类型、坐标助手取自该模板。模板副本留在私有目录。工具升级后重新核对入口、分场景、配置和坐标签名。
2. 执行移动端检查，保存预检产物，再正式打包。[归档检查](../tools/archive.py)对照 ZIP 全部条目，逐个校验程序与素材字节。目录预检只允许官方元数据中的构建时间变化。CLI 1.3.1 复查已编译 ZIP 时会生成临时产物，在元数据中把 h5 与 h5-canvas 记为 minigame 与 h5，并重写构建时间。逐组留存并只核准这三项具体变化，其他差异报错。两类预估都可能受重新压缩影响。正式 ZIP 必须和打包报告、实际目录项、复查结果和记录的散列相符。记录提交、SDK、ZIP SHA-256、主包压缩字节与最大文件。相同代码也可能因为打包时间不同而得到不同的 ZIP。
3. 对这份 ZIP 做两种 Canvas 检查。用官方 `verify-canvas2d-report.py capture` 分别执行[常规](../qa/feed.json)、[接错](../qa/markers/opposite.json)、[临界时机](../qa/markers/timing.json)与[三组连续操作](../qa/README.md)，合计六组首集 CLI 触摸计划，再执行[整季十一组](../qa/season)。另测 `--scene detail` 独立启动。竖屏纯 Feed 没有详情按钮，往返状态是 `not_covered`。
4. 逐份核对 CLI 的来源散列、错误、警告、显式 Ready 次数、启动图、日志和真实触摸来源。按实际截图检查标题、结局短句、前情与结算按钮。每档独立判定，不跨档补结果。代码见[报告读取器](../tools/acceptance.mjs)、[画面检查](../tools/outcomes.mjs)和[用例说明](../qa/README.md)。
5. 如有失败，保留原始目录，按实际诊断处理。时机类玩法会受系统负载影响，未观测到的结局列为未覆盖。所有采样有效且只缺路线时，可按[同包补测说明](../qa/README.md)补证。整套命令未完成时会非零退出。保留输出中的实际目录，单独执行 `npm run preview -- --check "$CANDIDATE"` 判断结果。只有这条复核命令返回 3 并列出具体缺项才可补路线。若是 CLI 指出自检环境不可用，应先检查浏览器支持。只改文档也核对候选输入不变。手动复核主体、背景、遮挡、位置与参考图的差异，把玩法清单、对照说明和同一 ZIP 交给官方脚本的 `verify` 子命令核验。
6. 从命令输出获取 `out/official/<提交前缀>-<随机后缀>/` 的实际路径。通过后用 `npm run preview -- "$CANDIDATE"` 明确选择该目录。本机核验目录、官方 SDK、模拟器 URL、完整截图和账号日志均不进仓库。

**验收边界**　模拟器和抖音真机的能力尚未完全对齐，预览结果仅供参考，实际效果以真机为准。真机、投稿、审核、玩家观察分别记录，详见[发行清单](launch.md)。
