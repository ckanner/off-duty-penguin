# 电梯里的字

两份字体只供 [制片脚本](../../tools/lift-art.mjs) 排字。浏览器在构建时把片名、对白、工牌和餐券排成透明图集。小站包和离线页都只装图集，不带字体文件。图集迟到时先用设备字体显示。

| 文件 | 来源和授权 | 为本话所做的处理 |
| --- | --- | --- |
| [ticket.woff2](ticket.woff2) | [ZCOOL KuaiLe](https://github.com/google/fonts/tree/main/ofl/zcoolkuaile) · [SIL OFL 1.1](../fonts/heading-OFL.txt) | 标题用字，改名 PenguinLiftTitle |
| [cast.woff2](cast.woff2) | [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) · [SIL OFL 1.1](../fonts/body-OFL.txt) | 取字重 830，保留对白、控件和道具用字，改名 PenguinLiftCast |

原始 Git blob 分别为 `3cf6cd927ee910d46875de173efdaac4330e84ac` 与 `fb0637bafbcd804fe32152370a1225990745b4bc`。与[续作分镜](../homebound/art.md)用同一套原字库。改稿时按 [剧本](../../lift/story.js) 和制片脚本中的固定道具文字重新检查字形覆盖。子集用 fontTools 生成，保持版权和许可记录，去除 hinting，修改家族名和 PostScript 名后压为 WOFF2。
