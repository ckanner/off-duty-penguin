# 第一季 · 字幕与合成

[导演稿](../../docs/season.md)　[母稿](lines.mjs)　[题字图集](plates/premiere.png)　[动作与道具字](plates/tickets.png)　[原画记录](art.md)

## 版式

延续第一集的双色字和轻微倾斜。标题下只有一句话。场内工牌、单据和字幕各自落在不透明的底色上。长按和划走不触发故事。字幕全部从字图中裁取。手机无需联网取字体。

- 标题采用 [ZCOOL KuaiLe](https://github.com/google/fonts/tree/main/ofl/zcoolkuaile)，原始字库 Git blob 为 `3cf6cd927ee910d46875de173efdaac4330e84ac`。取 82 个标题用字，子集重命名为 PenguinStar，保留[协议](../fonts/heading-OFL.txt)。
- 正文采用 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)，原始可变字体 Git blob 为 `fb0637bafbcd804fe32152370a1225990745b4bc`。取 850 字重和 258 个字符，重命名为 PenguinStage，保留[协议](../fonts/body-OFL.txt)。
- 片尾信与按钮共用 tickets 图集。清掉原型中没有演出的字条，沿用既有七张图的加载顺序。信件按实际署名选择。信中提示与实拍镜头一并检查。
- 两个子集只在本地制图使用。图集记录包含中文母稿、字库、排版工具、坐标和两张 PNG 的 SHA-256。27 个标题块统一按 640 × 186 排版，按钮与工牌按实际宽度保留透明边缘。

## 修改后重做

在仓库根目录准备 fontTools、Chromium、Node 依赖和上述两份原始字体，然后执行以下命令。

```sh
python3 tools/season-font.py "$NOTO_SANS_SC" "$ZCOOL_KUAILE"
CHROMIUM="$CHROME_PATH" node tools/season-type.mjs
node tools/season-art.mjs
node --test test/plates.test.mjs
```

最后人工对照全景与近景，确认无缺字、叠字、误裁或色边。不同平台重新量化调色板时可能有微小差异。正式打包和离线试玩都复制审过的相同字图、背景与角色切片，输入或产物发生变化会中止并要求重新检查。首集的五张图仍独立导出。
