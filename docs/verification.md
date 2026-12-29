# 验收与打包

适用范围是竖屏信息流里的本集。下文把可离线复现的结果、官方环境和真实玩家分开记录。具体代码随 [PR](https://github.com/ckanner/off-duty-penguin/pulls?q=is%3Apr) 追踪。每个候选以 ZIP 的 SHA-256 确认身份。

## 可复核的本地结果

| 范围 | 方式与结果 | 限制 |
|---|---|---|
| 设计 | 点击八个分镜，检查前进、重来、换边、五个结果。可打开 [交互稿](../design/index.html) | 固定演示 |
| 时机和输入 | 首幕 3800、加演 3100 个逐毫秒样本，压线两端、过早抬手、按住、划动、多指、取消、重开、切后台计时。六个故意改错的规则均令对应测试失败 | 只验证写出的规则 |
| 几何 | 宽 280–500、长宽比约 1.60–2.45 的 73,378 个竖屏整数宽高组合，检查边界、可见性和最小热区。另测非对称遮挡、窗口变动及极窄冲突 | 无宿主时按参考范围推算。冲突会留告警并暂停点按，须在目标端复查 |
| 实际浏览器 | Chromium 实时触屏从开场到重玩。独立文件也经 WebKit 和 Firefox 检查。先前发现过 Firefox 在本地文件媒体加载阶段延迟 load、桌面缩放画布溢出和 360×640 误判冲突，均已修复并重试 | 浏览器内核无法证明抖音真机表现 |
| 可见结果 | Chromium 的本地文件用受控帧钟、真实浏览器 tap 事件，分别在 360×780 DPR 1 和 390×845 DPR 2 覆盖五个结局、重试、两条加演、重玩。按实际画布的字形与按钮颜色断言。额外合成无效指针序列测试取消和多指 | 合成事件只用于浏览器反例。未改变游戏内部状态 |
| 资源 | 五张图与七个音效。逐项核对尺寸、图集边界、路径、单声道 44.1 kHz 80 kbps，浏览器解码七个文件。两次离线生成的拟音散列一致 | 文件解码和真人听感分别验收 |
| 参考工具 | 本机 1.3.1 配套的 `check-canvas2d.py` 在源目录跑 `web-policy-v1` 与 `android-detail-41.5.0-sample`，均为零错误，各有动态音频路径和 SDK 文件待装配两项提醒 | 这里只是可识别 API 的扫描，正式产物须重查 |

## 追加复核

- 无宿主参考比例扫描不能代表每个框架遮挡组合。另取八个窗口，分别改变四种顶距、四种右侧避让宽度和五种底部占用，共 640 组。初版有 45 组可能让结局角色下缘进入按钮区。修复后，镜头仅在必要时微移或缩小，沙发判定与热区不变。以 320×568、顶部 28、右侧 44、底部 210 为例，按扩大后的包围盒计算，角色下界 311.78，按钮起点 316.22。640 组复验通过。数据来自合成布局检查，仍需真实容器快照。
- 首次只测标题和控件，漏画物件仍可能通过。现在用已审分镜对照两种 DPR 的 30 处主体区域，覆盖脸、包、冰、沙发、被子和语音。单独在隔离副本跳过公文包绘制，原断言仍成功，新增对照在两套首屏、双接和工作独占共六处识别异常。下落中间帧存在相位差，保留截图供目检。
- 从公开仓库重新检出后核对设计、浏览器和生成文件。跨系统压缩与渲染可有差异，不能用两个浏览器文件看起来相同替代官方 ZIP 指纹匹配。录像由浏览器画布按受控帧钟采集，不代表手机帧率。

以下为 320×568 合成布局截取，顶部预留 110、底部 210、右侧 84。上排基线，下排修复后。从左到右分别是包独占、盖被子、收到语音。可以直接检查倒地的企鹅与重来按钮的间隔。此图没有宿主叠层。

![三种短屏定格调整前后](compact-comparison.png)

## 重跑离线版

Node 24、npm。建议使用 Chrome 系列浏览器跑回归。若电脑已有兼容的 Chrome，设置 `CHROMIUM` 为可执行文件路径即可。否则先安装 Playwright 自带浏览器。

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm test
node tools/design-check.mjs
npm run journeys
node tools/smoke.mjs
```

`out/play.html` 是可直接双击的独立游戏。`out/paths/` 的截图由运行时生成。测试代码仅观察浏览器版本，从未指向小站预览。GitHub Actions 检查相同路径，[运行记录](https://github.com/ckanner/off-duty-penguin/actions/workflows/ci.yml)中成功任务随附离线版与 16 张截图，当前保留 14 天。GitHub 的[下载说明](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts)适用于有读取权限的登录用户。

## 抖音小站

参考[官方创作指引](https://creator.douyin.com/doubridge/portal/guide)、[安装文档](https://creator.douyin.com/doubridge/interact_bridge_cli/install.md)、[SDK 文档](https://creator.douyin.com/doubridge/sdk?tab=sdk)。本机核对 CLI 与配套技能 1.3.1，CLI 报告 SDK 3.0.0。命令行授权需本人在官方页面确认，网页登录不能替代。

```sh
douyin-interact-bridge-cli version --json
douyin-interact-bridge-cli upgrade --check --json
douyin-interact-bridge-cli auth status --require-access --json
```

如未授权，运行 `douyin-interact-bridge-cli login --json`，浏览器确认后运行 `douyin-interact-bridge-cli auth wait --json`，再检查资格。仅在退出码为 0 且 `access_granted` 为真时继续。不要把授权链接和本地状态粘贴进公开 issue。

在干净检出中，安装项目依赖并运行 `npm run candidate`。若官方技能不在默认目录，可设置 `DOUYIN_INTERACT_BRIDGE_SKILL_DIR`。这条命令不会上传或投稿。

1. 先核验资格。未授权时命令按原退出码停止，本轮实测为 4，原因为「还没登录」。该失败路径没有产生任何假 ZIP。
2. 调用官方 canvas 模板，在新的私有目录中按白名单组装业务源码和媒体。SDK、类型和坐标助手使用模板的对应文件。模板副本留作对照，更新 CLI 时重新看入口、分场景约定、配置字段和坐标签名。任何变化都先修正再检验。
3. 对工程执行 `check`、`pack`，保存源码版本、SDK 指纹、ZIP 与操作脚本散列。检查报告里主包压缩体积、最大文件和分包，不能把美术体积当作 ZIP。
4. 调用官方 `verify-canvas2d-report.py capture` 固定同一 ZIP，执行静态检查和 [六步纯 Feed 用例](../qa/feed.json)。另验宿主直接挂载的详情冷启动。官方纯 Feed 模式不主动跳转，不把 `round_trip: not_covered` 记作走过详情。
5. 检查每条命令退出码、顶层 `ok`、日志、`selftest-report.json`、双方 DPR 及步骤。须有真实触摸派发、预期结果、黑屏检查通过、无未解决异常。读取 `first_playable_frame_ms` 和 `scene_7001_count`，每次启动只显式通知一次。确认按钮在实际快照中可点，检查截图与[美术稿](design.md)一致，实机再看字体、渐变和静音。
6. 用例坐标和变色区域按当前设计起草，首次须结合**官方**截图定位。若区域变化早于按钮出现，需要从同视口真实结果裁出稳定字形用 `expect.appear` 确认。逐次实际记录到达的结局。尚未到达的失败、重试、换边等路径留为未覆盖。禁止单凭变色、过程退出成功或本地结果判定整体验收。
7. 通过后可用 `douyin-interact-bridge-cli preview "$ZIP" --no-open` 打开同包常驻预览。临时自检地址不能当试玩链接。候选目录 `out/official/<提交前缀>-<随机后缀>/` 和报告只保留在本地。

本轮官方模板、转换检查、打包、平台触摸预览均待授权后执行。双端真机、首玩观察、发布和后台数据均未签收。请在后续 PR 用真实版本和结论更新这一段。
