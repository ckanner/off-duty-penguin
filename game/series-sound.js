// Milliseconds after release. All cues are local effects, never an audio clock.
export const seriesSounds=['pearls','paw','flip','rings','muffle','snore','stamp','breeze']
export const beats={
  tea:    [[0,'swish'], [482,'pearls'], [826,'paw'], [1100,'pop']],
  red:    [[0,'swish'], [482,'pop'], [810,'pearls'], [1120,'gasp']],
  paw:    [[0,'click'], [275,'bounce'], [713,'paw'], [1100,'sigh']],
  file:   [[0,'click'], [252,'flip'], [760,'flip'], [1150,'gasp']],
  hush:   [[0,'swish'], [465,'muffle'], [1040,'sigh']],
  ring:   [[0,'swish'], [465,'rings'], [935,'gasp'], [1212,'clasp']],
  play:   [[0,'click'], [190,'snore'], [937,'pop'], [1250,'gasp']],
  tuck:   [[0,'click'], [218,'duvet'], [633,'snore'], [1220,'clasp']],
  leave:  [[0,'click'], [282,'stamp'], [736,'flip'], [1130,'sigh']],
  work:   [[0,'click'], [282,'stamp'], [705,'clasp'], [1070,'gasp']],
  rescue: [[0,'click'], [282,'stamp'], [820,'flip'], [1200,'paw'], [1545,'sigh']],
  carpet: [[0,'breeze'], [510,'bounce'], [875,'thud'], [1480,'sigh']],
  all:    [[0,'breeze'], [480,'bounce'], [1120,'pop'], [1510,'sigh']],
  guest:  [[0,'breeze'], [420,'bounce'], [970,'duvet'], [1500,'snore']],
  lost:   [[0,'breeze'], [330,'pearls'], [720,'duvet'], [1210,'clasp'], [1650,'sigh']],
  duty:   [[0,'breeze'], [510,'flip'], [1060,'snore'], [1690,'gasp']],
  hired:  [[0,'breeze'], [455,'clasp'], [880,'glide'], [1470,'pop']]
}

// When a scene is hidden or a call interrupts playback there is no queue
// to flush. An old interval cannot play twice across adjacent frames.
export function soundEvents(result,from,to,play) {
  const plan=beats[result]
  if (!plan || !(to>from))return
  for(const [at,key] of plan)if(from<at && to>=at)play(key)
}
