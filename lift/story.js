// The path records deliberate releases, not frames or elapsed time. A means
// left and B means right. Only the red voucher can end this episode.
export const frames = {
  '': { title: '电梯限乘|一名员工', line: '点一下，工牌给谁？' },
  a:  { title: '小困是|员工', line: '请员工拎好随身物品。' },
  b:  { title: '我的包|转正了', line: '请拎好随身物品……小困。' },
  aa: { title: '它按的|加班', line: '我按的一楼。它按的加班。' },
  ab: { title: '家属|不用称重', line: '它松了三斤的气。' },
  ba: { title: '被包|拎下班', line: '上了三年班，头一回。' },
  bb: { title: '我有|家属证了', line: '跟包办的。' },
  one:      { title:'一楼|到了', line:'白总，比您先到。' },
  eighteen: { title:'十八楼|到了', line:'请勿惊醒领导。' },
  hat:      { title:'原单|退回', line:'第一次给领导派活。' },
  pilot:    { title:'飞回|签字人', line:'白总，您的加班单。' },
  quilt:    { title:'给领导|盖好', line:'这回，单子也躺平了。' },
  alarm:    { title:'白总|醒了', line:'下班了，您也走吧。' },
  staff:    { title:'员工餐|一份', line:'今天的晚饭，没夹着活。' },
  guest:    { title:'家属|也有份', line:'凭证带包，免带饭。' },
  parcel:   { title:'行李|也管饭', line:'当了行李，倒有餐补了。' },
  relative: { title:'家属餐|一份', line:'跟着包，吃上了家属餐。' },
  wait:     { title:'等会儿|……', line:'你又没嘴。' },
  secret:   { title:'第二张|给谁的？', line:'咔哒。它把嘴闭上了。' }
}
export const controls = {
  kun:'给小困', bag:'给公文包', carry:'照章拎', turn:'翻工牌',
  cancel:'按掉18楼', trust:'信它一次', shut:'扣上包', open:'打开包',
  mine:'翻第一张', red:'看第二张', reset:'重发工牌', again:'重选楼层', undo:'换个做法'
}
export const rows = [
  ['kun','bag'], ['carry','turn'], ['cancel','trust'], ['shut','open'],
  ['mine','red'], ['reset','again']
]
const remaining=['red']
export const help = '点小困，或点公文包。'
export const trace = '下回　加班餐，打包吗？'
export const stamp = '小困剧场   /   02'
export const props = {
  papers:'加班单', meal:'餐券', staff:'员工餐', guest:'带家属',
  parcel:'行李餐', relative:'家属餐', choose:'两张餐券，翻哪张？', secret:'红线还在动……'
}
export const identity = {aa:'staff', ab:'guest', ba:'parcel', bb:'relative'}
const returns = {aa:'hat', ab:'pilot', ba:'quilt', bb:'alarm'}
export const front = path => path.length===5 && path[4]==='a'
export const finale = path => path.length>=5 && !front(path)
export function shot(path) {
  if (path.length<=2) return path
  if (path.length===3) return path[2]==='a'?'one':'eighteen'
  if (path.length===4) return returns[path.slice(2,4)]
  return front(path) ? identity[path.slice(0,2)] : 'secret'
}
export const options = path => front(path) ? remaining : rows[Math.min(5,path.length)]

// The visible title changes on the reaction, never on the previous gesture.
export function caption({path,age}) {
  if (path.length===2 && age<872) return frames[path[0]]
  if (path.length===4 && age<1160) return frames[shot(path.slice(0,3))]
  if (finale(path) && age<1460) return frames.wait
  return frames[shot(path)]
}
export const openAt = path => front(path) ? 1220 : [0,948,2420,3840,3940,3070][Math.min(5,path.length)]
export const readyToChoose = s => s.age >= openAt(s.path)
export const moving = s => !finale(s.path) || s.age<openAt(s.path)+390

const give = [[0,'swish'],[184,'clasp'],[500,'bell']]
const light = [1740,'click']
const reveal = [[2490,'glide'],[2860,'pop'],[3080,'clasp']]
const flip = [[0,'flip'],[478,'stamp']]
export const beats = {
  a:give, b:give,
  aa:[[0,'click'],[288,'swish'],[615,'bounce'],light],
  ab:[[0,'flip'],[326,'stamp'],[670,'sigh'],light],
  ba:[[0,'click'],[236,'swish'],[548,'gasp'],light],
  bb:[[0,'flip'],[326,'stamp'],[834,'clasp'],light],
  one:[[0,'click'],[412,'bell'],[1030,'glide'],[1780,'thud']],
  eighteen:[[0,'clasp'],[412,'bell'],[1030,'glide'],[2210,'snore']],
  hat:[[0,'clasp'],[344,'bounce'],[966,'thud'],...reveal],
  pilot:[[0,'click'],[392,'flip'],[820,'swish'],[1360,'gasp'],...reveal],
  quilt:[[0,'clasp'],[344,'bounce'],[1000,'duvet'],...reveal],
  alarm:[[0,'click'],[392,'flip'],[820,'swish'],[1360,'gasp'],...reveal],
  staff:flip, guest:flip, parcel:flip, relative:flip,
  secret:[[0,'paw'],[580,'swish'],[2690,'clasp']]
}
export function start() {
  return {path:'',age:0,clock:0,hint:false}
}

export function accept(s, action) {
  if (!readyToChoose(s)) return false
  const path=s.path
  if (!path && action==='hint') {
    s.hint=true
    return true
  }
  if (path.length===2 && action==='undo') {
    s.path=path[0]
    s.age=1380
    return true
  }
  const choices=options(path)
  if (!choices.includes(action)) return false
  s.hint=false
  if (finale(path)) {
    s.path=action==='again' ? path.slice(0,2) : ''
    s.age=s.path ? openAt(s.path)+250 : 0
  } else {
    s.path+=action==='red' || action===choices[1] ? 'b' : 'a'
    s.age=0
  }
  return true
}
export function advance(s, ms, sound) {
  const before=s.age
  s.age+=ms
  s.clock+=ms
  const cues=beats[shot(s.path)]
  if (!cues) return
  for (const [when,id] of cues) if (when>before && when<=s.age) sound(id)
}
