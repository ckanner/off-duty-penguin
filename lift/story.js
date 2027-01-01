// Two deliberate releases. Nobody loses a branch for taking time to read.
export const frames = {
  '': { title: '电梯限乘|一名员工', line: '点一下，工牌给谁？' },
  a:  { title: '小困是|员工', line: '请员工拎好随身物品。' },
  b:  { title: '我的包|转正了', line: '请拎好随身物品……小困。' },
  aa: { title: '它按的|加班', line: '我按的一楼。它按的加班。' },
  ab: { title: '家属|不用称重', line: '它松了三斤的气。' },
  ba: { title: '被包|拎下班', line: '上了三年班，头一回。' },
  bb: { title: '我有|家属证了', line: '跟包办的。' }
}
export const controls = {
  kun: '给小困', bag: '给公文包', carry: '照章拎', turn: '翻工牌',
  reset: '重发工牌', undo: '换个做法'
}
export const rows = [['kun','bag'], ['carry','turn'], ['reset','undo']]
export const help = '点小困，或点公文包。'
export const trace = '门缝里吐出两张餐券。包勾走了第二张。'
export const stamp = '小困剧场   /   02'

// Cues use scene time, never a timeout. A hidden frame costs zero story time.
const give = [[0,'swish'],[184,'clasp'],[500,'bell']]
export const beats = {
  a: give, b: give,
  aa: [[0,'click'],[288,'swish'],[615,'bounce']],
  ab: [[0,'flip'],[326,'stamp'],[670,'sigh']],
  ba: [[0,'click'],[236,'swish'],[548,'gasp']],
  bb: [[0,'flip'],[326,'stamp'],[834,'clasp']]
}
const tickets = [[1200,'pop'],[1440,'clasp']]
export const openAt = path => [0, 948, 1750][path.length]
export const readyToChoose = s => s.age >= openAt(s.path)
export const caption = s => frames[s.path.length === 2 && s.age < 872 ? s.path[0] : s.path]

export function start() {
  return { path:'', age:0, clock:0, hint:false }
}

export function accept(s, action) {
  if (!readyToChoose(s)) return false
  if (!s.path && action === 'hint') {
    s.hint = true
    return true
  }
  const choice = rows[s.path.length].indexOf(action)
  if (choice < 0) return false
  s.hint = false
  if (s.path.length === 2) {
    s.path = choice ? s.path[0] : ''
    // Preserve the employee and the pose on undo, without re-ringing the bell.
    s.age = choice ? 1380 : 0
  } else {
    s.path += choice ? 'b' : 'a'
    s.age = 0
  }
  return true
}

export function advance(s, ms, sound) {
  const before = s.age
  s.age += ms
  s.clock += ms
  function play([when,id]) {
    if (when > before && when <= s.age) sound(id)
  }
  beats[s.path]?.forEach(play)
  if (s.path.length === 2) tickets.forEach(play)
}
