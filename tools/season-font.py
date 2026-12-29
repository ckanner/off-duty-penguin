# Subset both original OFL families. See design/season/lettering.md for input files.
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset
from pathlib import Path
from sys import argv
import json,subprocess
path=Path('design/season')
texts=json.loads(subprocess.check_output(['node','--input-type=module','--eval',
    """import * as lines from './design/season/lines.mjs'
    const titles=Object.values(lines.cards).map(([a,b])=>a+b).join('')
    console.log(JSON.stringify([Object.values(lines).flatMap(l=>Object.values(l).flat()).join(''),titles]))"""]))
for filename,name,text,src in [('stage','PenguinStage',texts[0],argv[1]), ('star','PenguinStar',texts[1],argv[2])]:
    need=set(map(ord,text))
    font=TTFont(src,recalcTimestamp=False)
    if filename=='stage':
        font=instantiateVariableFont(font,{'wght':850},inplace=True)
    assert not need-set(font.getBestCmap()),[chr(x) for x in need-set(font.getBestCmap())]
    options=subset.Options()
    options.name_IDs=[0,1,2,3,4,5,6,13,14]
    sub=subset.Subsetter(options=options)
    sub.populate(unicodes=need)
    sub.subset(font)
    font.recalcTimestamp=False
    for entry in font['name'].names:
        if entry.nameID in (1,3,4,6,16,17):
            entry.string=('Regular' if entry.nameID==17 else name).encode(entry.getEncoding())
        if entry.nameID==2:
            entry.string='Regular'.encode(entry.getEncoding())
    font.save(path/(filename+'.ttf'))
    print(len(need),font['name'].getDebugName(1),font['name'].getDebugName(13))
