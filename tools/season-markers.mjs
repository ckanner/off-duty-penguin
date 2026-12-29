// Crop visible reference pictures from the 390 x 761 independent file.
// This tool never reads simulator internals or modifies the game.
import {writeFile,copyFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import sharp from 'sharp'
import {cards} from '../design/season/lines.mjs'

const shots=process.argv[2]||'out/season',dir='qa/season'
await mkdir(dir,{recursive:true})
const heading=[100,129,190,39],left=[89,517,82,32],right=[208,517,85,32],toggle=[232,229,68,23]
const cuts={
  // Look for the raised paper's corner and its lower neighbour, not
  // the moving seal. The cat's wider form has its own visible seam.
  'wide-stamp':['signBag',[153,382,52,51]],
  'left-stamp':['shortSign',[171,383,51,48]],
  'leave-stamp':['signBoss',[171,383,51,48]],
  'right-stamp':['redo',[171,383,51,48]],
  'wait-wide':['wider',[151,382,51,51]], 'wait-work':['redo',[171,382,51,51]],
  'wait-leave':['onWork',[171,382,51,51]],'wait-guest':['shortSign',[171,382,51,51]],
  'letter':['duty',[192,224,90,33]], 'close':['mail-duty',left],
  'post':['mail-duty',[158,243,87,27]],'retake2':['mail-all',right],'retake7':['mail-duty',right],
  'quote-all':['mail-all',[91,309,207,65]],
  'quote-duty':['mail-duty',[91,309,207,65]],
  'quote-cat':['mail-catDuty',[91,309,207,65]],
  'again':['paw',left],'alarm-again':['hush',left],
  'cat-seat':['sitAim',left],'stay':['workKun',left],
  // The lit central dot stays in place for the whole catch window.
  'wait-tea':['teaWait',[215,342,69,23]],tea:['teaAim',[244,353,41,10]],
  quiet:['autoAlarm',[101,336,53,15]],ring:['clockAim',[215,336,48,15]],
  drink:['teaAim',heading],fast:['tea',left],night:['tea',right],
  off:['beforeAuto',toggle],on:['autoOn',toggle],
  hug:['fileAim',right],draft:['fileAim',left],
  play:['catHost',left],tuck:['catHost',right],
  seal:['signBag',heading],boss:['signBoss',heading],share:['sitAim',right],
  pass:['workKun',right],end:['lost',right],top:['rescue',right],
  go:['paw',right],attend:['hush',right],apply:['play',right],
  redo:['work',left],restart:['guest',left]
}
for(const key of Object.keys(cards))cuts['title-'+key.toLowerCase()]=[key,[100,129,190,63]]
for(const [name,[frame,[x,y,w,h]]] of Object.entries(cuts)){
  await sharp(join(shots,'dpr1-'+frame+'.png')).extract({left:x,top:y,width:w,height:h})
    .png({compressionLevel:9}).toFile(join(dir,name+'.png'))
}
for(const k of ['bonus','second','chase','sofa-home','sofa-sleep','left','right','first'])
  await copyFile('qa/markers/'+k+'.png',join(dir,k+'.png'))
const json=async(name,steps)=>writeFile(join(dir,name+'.json'),JSON.stringify({feed_only:true,steps},null,2)+'\n')
const row=(x,y,width,height,min_fraction)=>({x,y,width,height,min_fraction})
const title=row(.265,.17,.47,.05,.085)
const controls=row(.546,.679,.204,.041,.35)
const picture=row(.271,.409,.451,.204,.15)
const step=(id,name,at,appear,region=title)=>({
  id,name,scene:'feed',...(Array.isArray(at)?{canvas_point:{x:at[0],y:at[1]}}:{target:at+'.png'}),
  gesture:{type:'tap'},expect:{region_change:region,appear:appear+'.png'}
})
const intro=[
  step('drop','冰面落座，等接被子','sofa-home','bonus',controls),
  step('bonus','选接被子，看被子与语音换边','bonus','second'),
  step('cover','接住被子或语音，等周五探头','sofa-sleep','chase',controls),
  step('chase','追下集，奶茶与红点出现','chase','drink')
]
const dot=step('respond','点下坐垫，等主持人揭晓',[.439,.416],'night',controls)
const night=step('night','继续查爪印，等猫和文件夹','night','hug')
const auto=step('pace','打开连播，红点故事先别跳过','off','on',row(.699,.31,.047,.011,.51))
const long=[
  ...intro.slice(0,3),
  step('chase','追下集，等奶茶下方出现两个白点','chase','wait-tea'),
  step('respond','看到奶茶下方的金点，接住杯子','tea','night',controls),auto,night,
  step('hug','抱起周五，收好爪印，到闹钟一幕','hug','ring'),
  step('alarm','收住闹钟，到早会等观众决定','quiet','tuck',controls),
  step('duvet','给白总盖被子，等公文包代签','tuck','seal'),
  step('stamp','盖章，留有猫爪时一定获准休假',[.467,.489],'share',controls),
  step('together','一起挤，停在谢幕等观众改结局','share','end',picture)
]
await json('continuous',long)

const bag=[step('drop','公文包抢沙发，等接被子','right','bonus',controls),intro[1],
  step('cover','点左侧落点，语音进怀','left','chase',controls),intro[3]]
const shortcut=step('skip','睡到早会，带着昨晚的主持人工牌','fast','tuck')
const manualHug=step('hold','先抱周五收好休假单','hug','go')
const follow=step('follow','收好文件，去藏闹钟','go','ring')
const actOnForm=step('stamp','在签字位落章','leave-stamp','top',controls)
const restart=step('restart','从头追，回到冻住企鹅的冰块','restart','first')
const bed=step('duvet','给白总盖被子','tuck','apply')
const speak=step('record','播放呼噜语音','play','apply')
const takeSeal=cue=>step('apply','桌上出现两张签字单，先辨认抬起的单子','apply',cue)
const roof=work=>step('roof','到天台决定最后一个镜头','top',work?'pass':'share')
const together=step('together','给彼此留点位置，等季终','share','end',picture)
const rewrite=bag=>step('rewrite','改结局，回到上次盖章前','end',bag?'seal':'boss')
await json('rescue',[...intro,dot,night,manualHug,auto,follow,long[8],
  step('duvet','给白总盖被子，认准右边宽的休假单','tuck','wait-wide'),
  step('stamp','趁公章在加班单上落章，核对周五翻案','wide-stamp','top',controls)])
await json('overtime',[
  ...bag,dot,night,step('draft','抢稿，等第十九版','draft','go'),
  step('follow','先看闹钟荡到被子上，等它回来','go','quiet'),
  step('ring','让包接住闹钟','ring','attend',controls),
  step('host','去早会，回收到的人戴工牌','attend','play'),
  speak,takeSeal('boss')
])
const paid=[...bag,dot,shortcut,bed,takeSeal('wait-work'),step('stamp','趁公章在加班单上盖章','left-stamp','top',controls),roof(true)]
const leave=[...intro,dot,shortcut,speak,takeSeal('wait-leave'),actOnForm,roof(false)]
await json('duty',[...paid,step('accept','照单值班，确认工牌仍在值班人身上',[.332,.7],'end',picture),restart])
await json('hired',[...paid,step('send','派包去值班，工牌移给金扣','pass','end',picture),rewrite(true)])
await json('rest',[...leave,together,rewrite(false)])
await json('carpet',[...leave,step('seat','主动给猫让座',[.334,.70],'end',picture),restart])
await json('guest',[...intro,dot,shortcut,bed,takeSeal('wait-guest'),
  step('stamp','等印章移到右侧，盖在休假单上','right-stamp','top',controls),
  roof(false),together,rewrite(true)])

const open=step('letter','拆开周一的信，查看寄件人和重演集数','letter','close',picture)
await json('postcard',[...leave,together,open])
await json('dispatch',[...paid,step('accept','谁回谁值班，向当事人收信',[.332,.7],'end',picture),open])
await json('hush',[...intro,dot,night,manualHug,follow,
  step('quiet','等被窝下的金点亮起，听闹钟睡着','quiet','attend',controls),
  step('host','由回复那位主持，昨晚的爪印跟到会场','attend','tuck'),bed,takeSeal('seal')])
