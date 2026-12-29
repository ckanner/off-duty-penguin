// The last cast member to write gets the stamp on Monday's letter.
// The small hint names a single action. Never jump into an unseen night.
export const notes={
  carpet:['cat','周五','我挠松的那半边，','是给你坐的。'],
  guest:['snore','白总','我没打呼。','是眼镜在磨牙。'],
  all:['wave','白总','散会那两个字，','是我说的梦话。'],
  lost:['bag','公文包','周末一共八条消息。','都咽了。有点撑。'],
  hired:['bag','公文包','入职表问我特长。','我写了，能装。'],
  cat:['jump','周五','我只拍了一下。','他们给我排了九条命。'],
  kun:['shock','小困','撤回消息成功。','撤回周末失败。']
}
export const returns={
  carpet:[7,'挤一挤，还能坐下谁？'],
  duty:[7,'金扣也能挂工牌。'],
  hired:[6,'换张单子盖盖看。'],
  lost:[3,'拿走稿子，猫还管吗？'],
  dot:[2,'让猫回话，你接奶茶。'],
  skip:[2,'这回先查查爪印。'],
  cat:[3,'先抱猫，稿子跑不掉。'],
  alarm:[4,'被窝能让闹钟睡着。']
}

export function letterFor(k,h) {
  const actor=k==='duty'?(h[2]==='tea'?'cat':'kun'):k
  const [stamp,who,line1,line2]=notes[actor]
  const clue=h[2]==='red'?'dot':!h[3]?'skip':h[3]==='file'?'cat':'alarm'
  const [episode,hint]=returns[k] || returns[clue]
  return {stamp,who,line1,line2,episode,hint}
}
