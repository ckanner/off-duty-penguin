# 回家篇的场景、动作和道具

[分镜试演说明](README.md)　·　[导演稿](../../docs/homebound.md)　·　[封面并排看](../../docs/homebound-boards.jpg)

六张初版原画均用内置 ImageGen 制作。角色用本项目的模型图做参考。所有字、动词、工牌文字、票孔、光斑与红线结在 [stage.js](stage.js) 中单独绘制，便于微调。上色、打光方向和背景材质以第一季为参照。原画保留备选物件，分镜只取部分裁片。下方逐张附原始提示词，包含设计要求，实际产物以链接内的图为准。

| 原画 | 功能和来源 |
| --- | --- |
| [三个片场](art/sets.png) | 电梯、食堂、列车。上部留字，底部留动作 |
| [舞台和门口](art/doors.png) | 年会幕布、关着的门 |
| [九件道具](art/props.png) | 工牌、鱼饼、饭盒、公文、镜框、票、围巾、钥匙和橘子 |
| [小困和包](art/duos.png) | 拎、走、靠、抱。延续[小困](../raw/characters.png)、[公文包](../exports/props.png) |
| [表演补位](art/acting.png) | 低头、让座、翘尾、领结眼镜。参考[小困](../raw/characters.png)、[周五](../season/plates/friday.png)、[白总](../season/plates/bai.png) |
| [回家](art/return.png) | 以[门口](art/doors.png)为参考重绘开门和室内。文件留在室外，空包坐到沙发上 |

另用首作中的四张角色道具图（链接同表）和 [foley](../../foley) 里已有的 12 个动作拟音。声音用于评审节奏，电梯报站、列车和钥匙的终混暂未制作。当前不含旁白或配乐。

## 字体

标题取自 [ZCOOL KuaiLe](https://github.com/google/fonts/tree/main/ofl/zcoolkuaile)（原始字体 Git blob `3cf6cd927ee910d46875de173efdaac4330e84ac`），正文取自 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)（`fb0637bafbcd804fe32152370a1225990745b4bc`）的 830 字重。按本页用字生成 WOFF2 子集，改名为 PenguinHomeTitle 和 PenguinHomeCast。版权和 SIL OFL 1.1 见[标题协议](../fonts/heading-OFL.txt)及[正文协议](../fonts/body-OFL.txt)。输出单页时也带上两份协议。更改台词后检查字形覆盖。

## 原画提示词

### [sets.png](art/sets.png)

```text
Create ONE high resolution landscape 3:2 stylized-concept BACKGROUND PLATE, an exact triptych of THREE DIFFERENT EQUAL-WIDTH separate edge-to-edge tall vertical environments. It is a single texture atlas. Each column is exactly one third of the width from top to bottom, no margin, no gutter, no dividing line, no frames, no borders. Each will be viewed as a portrait stage for a lovingly handbuilt tiny stop-motion workplace comedy about plush toy animals. No actors have arrived yet. No text or pictures at all.

ART DIRECTION: deep peacock blue shadows, antique teal enamel, luminous tangerine amber accents, tactile felt and hand-finished wood, satin reflections, gently rounded bevels, soft practical lens bloom, sophisticated storybook cinematic depth. Crisp high-end studio render of real miniature sets. Charming hand-made details on the edges, controlled composition. Straight-on locked frontal camera on all three sets. Reserve the upper central third of each panel for dark quiet negative space, reserve the middle of each stage for the cast. Floor line of each set 61% down from top. Empty softly reflective wooden floor in bottom 39% of all three stages, dissolving to shadow at bottom. The bottom floor areas must be free of clutter.

LEFT THIRD is the inside of a cozy old Deco elevator at dusk, teal-blue lacquered CLOSED elevator doors, small round brass elevator indicator at the very top with just a slender needle and tiny luminous dots, gorgeous softly glowing narrow amber strips at either edge of the doorway, warm brass jambs, a tiny vertical strip of elevator buttons at far left. No numerals. Rich dark teal doors. Warm cone of light on wood plank floor.
MIDDLE THIRD is a cozy little company cafeteria serving hatch. Wide empty rectangle of a shadowy dark jade tile wall, sparse copper pans at the far sides only, a stripe of creamy light from a tiny orange pendant lamp at the side. Narrow blurred stacks of bowls along left and right edges only. Wide empty warm golden butcherblock countertop from 61% down to bottom, no objects on it. Midday calm.
RIGHT THIRD is the inside of a cutaway winter night train carriage. A big curved-corner dark indigo frosty observation window, distant passing snowy pine trees and tiny warm lights streaking by outside, a hint of plum sky, softly falling snow. Burgundy velvet curtains right and left pulled back. Warm brass luggage rack and lamps at very top, turquoise wood panelling below the window. Wide empty wooden floor foreground. NO seats or tables in this view.

Absolutely NO people or animals, no visible faces, no letters, numbers, signage, logos, text, UI, labels, or bags in any column. Make three individually beautiful, distinct, clearly recognizable places, lighting and scale unified.
```

### [doors.png](art/doors.png)

```text
ONE high resolution square stylized-concept background art atlas, two different full-height portrait sets side by side, a DIPTYCH exactly split at 50% width. NO gutter, NO line, NO borders. It is for an original gentle cinematic office comedy acted by plush felt animals in handbuilt miniatures at Lunar New Year. No actors are here yet. Photorealistic hand-crafted little sets with soft bevels, aged walnut, tiny warm highlights, teal-blue shadows, enveloping warm amber light, beautiful falloff, glancing rim light. Locked straight-on camera at the height of a seated puppet. Stage is empty so a penguin and his friends can be added later. Keep upper middle of both stages expansive, quiet, fairly dark for titles. Each set has clear honey-coloured wooden floorboards starting 65 percent down, covering lower 35 percent of the full image, clean staging areas, no furniture in front.

LEFT HALF. An intimate little annual office party theatre, slightly imperfect stage, elegant dark cherry-red velvet curtains at the extreme sides, very deep wine-red backdrop with subtle folds, a few warm string lights swagged just at the very top, a scattering of small glinting gold star confetti, tiny warm footlights at the very sides. Soft pool of amber light on center wooden stage floor. Entire center of stage empty. No frames.
RIGHT HALF. Coming home, winter twilight. A cozy apartment entrance seen from within the home, centered beautiful CLOSED blue-green painted paneled front door with a small brass knob on the right. Tiny mandarin orange tree in a pot far left near the door, half-glimpsed window with falling snow and distant amber bokeh town lights far right. A small plain warm glowing red silk lantern at the very upper corner. A neat glow of light under the closed door. Slight amber glow across a clean wooden floor, hint of woven ochre oval mat lying flat in the foreground. Heartfelt, warmth and homecoming. No chairs or desk, no bags.
Never include a person, animal, cartoon character or figure. Absolutely no writing, couplets, logos, lettering, numerals or symbols, no UI. Exactly two separate vertical scenes in a single square canvas.
```

### [props.png](art/props.png)

```text
Create ONE SQUARE stylized-concept sprite sheet, 3 columns by 3 rows, a precise regular 3x3 grid of nine individual original miniature props. True transparent background with alpha, NO printed grid, no checkerboard, no cast shadow on a ground plane. Each prop is centered inside its own same-size square cell with comfortable fully transparent gutters at x=1/3 and 2/3 and y=1/3 and 2/3. Each prop fits inside the central 80% of its cell. None touch. Frontal orthographic, soft bevels, tactile handcrafted materials, warm amber studio key, peacock-blue soft edge light, charming boutique 3D animated stop-motion film set to go with a tiny felt penguin office worker and a chestnut leather briefcase. Each prop must be bold, well defined, bright with depth and read as a silhouette when small. NO people, no characters. Absolutely NO lettering, numerals, symbols or writing; leave ALL paper fields blank.

Top row: LEFT a chunky LANDSCAPE format vintage teal enamel office ID pass, thin gold trim, nearly all of it is a large totally BLANK cream flat rectangular writing area, small brass clamp at center of top edge, straight-on, no strap. CENTER a precious tiny orange-and-gold fish-shaped baked pastry with two tiny fins, crisp waffle scales and a cute eye in profile. RIGHT a little turquoise open metal lunch tin, cream EMPTY enamel interior visible, perspective just slightly from above, no lid, no food.
Middle row: LEFT a short stack of ivory paper tied with a bright red string in a cross like a pack of overtime paperwork, slightly bent edge. CENTER one straight-on wide gold carved wooden photo FRAME with completely transparent open center, very thin rim, horizontal. RIGHT an elegant classic orange-red train ticket, perfect straight-on landscape format, punched corner notches, a round perforation on the right, gold frame, large completely BLANK cream middle, no typography.
Bottom row: LEFT a scarlet felt winter scarf folded into a small open loop with fringes, delicate knit. CENTER a small polished gold front-door key on a circular brass key ring with a red knitted pompom. RIGHT plump bright mandarin orange with one emerald green leaf and a tiny wedge of peel loose.
All NINE are separate fully contained objects on real transparent alpha, identical visual scale, only one item inside each cell. NO background, NO labels.
```

### [duos.png](art/duos.png)

```text
Character design edit for an ORIGINAL continuing puppet film. Reference 1 is the model sheet of our original tiny round employee penguin. Reference 2 is the prop model sheet; use JUST THE SMALL CHESTNUT SATCHEL in its top right square, with two white paper corners, brass clasp, tan stitches and a thick rounded handle. Preserve exact materials, shapes, rich navy tuft, white peach cheeks, orange felt feet, short red tie with a single gold diagonal, gentle turquoise rim. No recognizable branded characters. Make a NEW SQUARE 2 by 2 acting sheet with FOUR DIFFERENT posed duos, isolated full bodies with real transparent alpha. Each quadrant contains exactly ONE penguin acting with ONE of the SAME satchels. Unique authentic poses, not stretched cutouts. The satchel has NO face, NO limbs, just the solid original satchel. Same soft animated feature-film finish and studio lighting. No other objects. Each duo centered in its cell, generously clear of all canvas edges. Gaps right across x=50% and y=50% are true empty transparent gutters of 5% of the canvas width each. NO crop. No background, no floor, no shadow on ground, no grid.

TOP LEFT: funniest keyframe, the leather bag is carrying HIM. The satchel floats firmly upright above, with the astonished little penguin clinging to the bottom corners of the satchel with both flippers, dangling from underneath it in the air with belly facing the viewer, orange feet dangling apart, surprised round wide eyes and open small beak. Stack them vertically, satchel on top, penguin below. His face and tuft visible, his neck free, no straps or strings.
TOP RIGHT: recently hired penguin marching proudly at a three-quarter angle, flippers holding the satchel by its top handle at his side like a commuter, one little foot comically high, eyelids half shut and very seriously unimpressed.
BOTTOM LEFT: quiet moment on the long train home. Seated feet toward us. Penguin sleeping gently leaning cheek sideways on the satchel standing up against his side like a pillow.
BOTTOM RIGHT: the reunion. A close cuddle, joyful penguin with happy closed smiling eyes hugging the satchel to his chest with both flippers. We see the whole satchel clasp, the face, feet and full silhouette. No other props, absolutely no lettering anywhere.
```

### [acting.png](art/acting.png)

```text
Create a NEW ACTING sheet for an original puppet comedy with the very same character designs and materials as our three supplied reference sheets. The penguin is reference 1, the ginger tabby is reference 2, the white seal boss is reference 3. Square transparent alpha sheet. A precise 2 by 2 grid, FOUR fully separate adorable key poses, with wide fully transparent gutters at mid horizontal and vertical axis. Each cell contains a whole figure within the central 83% of its cell. Match the warm finely textured plush felt and soft turquoise edge rim, expressive restrained comic timing, oversized round heads and tiny feet. No writing, no photo, no background at all, no decor, no cropped limbs, no floor, no background shadow, no visible grid.
UPPER LEFT ONLY: a new pose for the round navy penguin in a red tie. Facing the camera, he is looking with half-closed indignant eyes directly down past his beak towards the tie on his chest, spreading his short flippers out to the sides palms up as if saying 'wait, what?', feet visible. Red tie plain except for its one diagonal yellow stripe. No pass, we add that later.
UPPER RIGHT ONLY: same penguin in warm inviting three-quarter view turning his head toward the RIGHT of the canvas, with an affectionate smile and raised eyebrows, one flipper making a 'come on in' gesture, one orange foot stretched out in front towards the right keeping an invisible door ajar. Whole body, warm end-of-film hero. NO doors, keys or luggage.
LOWER LEFT ONLY: the fat ginger tabby with teal collar and bell, proudly pointing upwards toward its OWN enormous orange striped upraised tail with one paw, other paw resting on its full stomach, mouth in an innocent pleading smile. The tip of the fluffy tail is absolutely visible and looks like a person standing in line at the canteen. No fish, no food, no other object.
LOWER RIGHT ONLY: a pair of the seal's round shiny dark peacock green glasses (two COMPLETELY SEE-THROUGH LENSES, tiny glints) with its little puffy golden yellow bowtie below it. Glasses and bowtie ONLY, floating as if worn by an invisible person, no face, no body, no eyes, no seal. High quality character accessory prop. All four cells completely independent.
```

### [return.png](art/return.png)

```text
Make the next two EMPTY SET plates for this original hand-built miniature office comedy about coming home. Exactly square image. Just as in reference 1, a DIPTYCH split exactly in half, no gap, no divider, two full-height independent portrait sets with dark quiet space in the top half for dialogue. NO figures/animals/people/words, NO UI, no letters or logos. Important to preserve the same exact design language, small-scale soft bevels, teal and amber cinematic look, imperfect handmade textures. Camera frontal at the eye level of a very small puppet.
LEFT HALF: use the RIGHT half with the same teal door from reference 1 as your EDIT target. Maintain that composition, wood scale, brass, orange tree, window and red lantern, except the same door has just cracked OPEN a hand-width on its right side. There is a glowing vertical slit of welcoming amber light spilling out across the wood, soft dust motes, front-door edge with brass handle. This is a tender moment. A low flat woven circle welcome mat. Make the floor-wall line 64% down. No person at the door.
RIGHT HALF: this is the FINAL SHOT edit of the teal apartment living room in reference 2, same locked-off framing and window proportions. Leave the stage empty for us to add the original couch later, with the same amber lamp, dark teal curtains, large window, ochre round rug and warm wooden floor. Through the glass in the night-blue sky above the tiny bokeh town, add only two delicate small bursts of pale gold New Year's fireworks on the left and right at mid height, with central portion kept dark teal for the actors. Make it intimate and precious. NO furniture or people or objects anywhere on either floor. Do not include the red curtain from the other half of reference 1 anywhere.
```

### [overtime.png](art/overtime.png)　/　第二话补拍

[五幕分镜](../../docs/lift-directing.md)的四幅新原画用内置 ImageGen 制作，以 [公文包](../exports/props.png)、[小困](../raw/characters.png)、[白总](../season/plates/bai.png)为角色参考。左上包口打开，右上小困起疑，左下加班单当被子，右下纸飞机。原图为透明 PNG，仅在制作时裁片，成片保留各自的动作和阴影。

```text
Character design extension to the original miniature puppet film. One SQUARE sprite atlas, an exact 2 by 2 grid with four isolated subjects at the centers of the four quadrants. Transparent alpha everywhere outside the subjects. The vertical and horizontal bands across the middle 6 percent and entire outer 3 percent MUST be completely transparent, no crossing, clipping or touching. Use reference 1 ONLY for the small chestnut leather briefcase in its top right cell, reference 2 ONLY for the felt penguin, reference 3 ONLY for the white seal with round teal glasses and yellow bowtie. Precisely preserve leather colour and stitching, short proportions, felt tuft, highlights, warm plush finish, amber lighting and subtle turquoise rim.
UPPER LEFT: The exact chestnut briefcase, alone, seen straight from the front at a very slight downward angle. Its lid is flipped fully UP and away, exposing its empty dark burgundy lined interior and the brass lock plate on the front body. Case bottom stands square, opening clearly visible, no contents, no arms, absolutely NO face or eyes. Body shape and width match the reference.
UPPER RIGHT: the same plump navy penguin employee with a red felt tie with a single gold stripe, seated, three-quarter view facing RIGHT of the canvas, one eyebrow raised, orange beak just slightly open as if asking an incredulous question, one flipper scratching his tuft, his gaze tilted slightly down toward the right. Include both orange feet. No props.
LOWER LEFT: The white seal with yellow bowtie and teal glasses asleep, successfully tucked under an ivory paper office document like a tiny blanket, the lower rim of his body and flippers peeking out. The paper has a little curl and a simple red rule, absolutely no writing. A tiny satisfied smile.
LOWER RIGHT: one simple dimensional folded cream paper airplane with a single thin vermilion ruling stripe folded across one wing. Pointed nose to the LEFT, three-quarter view, classic origami office stationery plane. No lettering.
Each object centered within its own quadrant, entire, generous transparent gutters. No shadows on ground. No frames. No label, no symbols, no text. No background.
```

### [floors.png](art/floors.png)　/　电梯停靠

用内置 ImageGen 补绘的两张门后布景。参考 [第一季办公室](../season/plates/office.jpg)，左为一楼的雪夜和出租车，右为十八楼的台灯。动作和暖光门框由舞台层控制。

```text
Generate a SQUARE background plate with two equal-width portrait columns for the NEXT TWO sets of our ORIGINAL stop-motion puppet comedy. Exact borderless diptych, no line, no frame, no gaps. Reference 1 is a style and palette reference only. These are the two alternative places you see as the elevator doors part. Straight level front camera. Beautiful studio-lit tiny physical miniatures, warm gold and petrol blue, fine hand-worked texture, shallow depth of field, tactile bevels, wood and brass. Amber and deep navy. Very important in BOTH views: FLOOR begins halfway down the picture (horizon at y=50%), with softly reflecting empty wooden floor filling the entire bottom half below that, receding in perspective to the horizontal halfway line. We place our actors in post. Clearly readable silhouettes in the TOP HALF.
LEFT COLUMN ONLY: Street level, a very cool twilight-blue lobby looking out through beautiful tall arched glass windowed brass-framed doors. Through the windows: snowy city street, glowing amber streetlights, a little yellow retro taxi in the distance with snow on its roof and lit headlights at the left. A touch of falling snow outside. No people, a little potted evergreen far right. A dark petrol blue top. Blue reflected twilight on the warm wooden entry floor.
RIGHT COLUMN ONLY: cozy, lamp-lit, crowded and comedically overworked upstairs office at night. Big round warm working desk lamp over a low desk to the very right, tall irregular towers of ivory office paper tied with red string on both sides of the empty central space, vintage teal filing drawers and blinds with citylights behind. Golden tangerine lamp spill onto the wooden floor, shadows in deep teal. No chairs.
Absolutely no characters, bags, letters, small symbols, no text, no signage or logos, no numbers anywhere, no elevator or lift doors framing the illustration, no UI. NO foreground items in lower half of either view.
```
