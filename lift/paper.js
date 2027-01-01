// A small, synchronous paper theatre. It uses the very same hit regions,
// animation, type sizes and story clock, even if no bitmap ever decodes.
export function paper(c,box,oval,ray) {
  function doors(w,h,lintel,floor) {
    c.fillStyle='#0b2023'; c.fillRect(0,0,w,h)
    box(w/2,(lintel+floor)/2,w*.78,floor-lintel+50,29,'#12373a')
    const mid=w/2, y=lintel-72
    for (const r of [130,124,117]) {
      c.beginPath(); c.arc(mid,y,r,Math.PI,2*Math.PI)
      c.fillStyle=r===130?'#a3652f':r===124?'#e29d46':'#271a10'; c.fill()
    }
    for(let i=0;i<11;i++) {
      const a=(i+1)*Math.PI/12
      oval(mid-102*Math.cos(a),y-102*Math.sin(a),5,5,'#ffce71')
    }
    ray(mid,y-8,mid+49,y-78,4,'#e59b3e')
    oval(mid,y-8,11,11,'#ffc777')
    box(mid,lintel-39,.86*w,48,18,'#62381d')
    box(mid,lintel-40,.84*w,38,16,'#311d11')
    for(const side of [-1,1]) {
      const x=mid+side*w*.37
      ray(x,lintel-20,x,floor+10,46,'#4f301f')
      ray(x,lintel-15,x,floor,28,'#b26828')
      ray(x,lintel+4,x,floor-6,13,'#ffbf60')
      ray(mid+side*4,lintel-12,mid+side*4,floor,3,'#986033')
      c.beginPath(); c.moveTo(x,lintel+147)
      c.quadraticCurveTo(mid+side*94,lintel+202,mid+side*94,lintel+354)
      c.lineTo(mid+side*94,floor)
      c.strokeStyle='#97663b'; c.lineWidth=3; c.stroke()
    }
    box(mid,floor+41,w,91,1,'#673b22')
    ray(0,floor,w,floor,7,'#d78b3c')
    box(mid,floor+112,w,52,1,'#39261c')
    box(mid,floor+164,w,52,1,'#211c19')
  }

  function satchel(x,y,w) {
    const dy=y-w*.55
    c.save(); c.translate(x,dy); c.scale(w/218,w/218)
    box(0,-76,124,85,34,'#5a220e'); box(0,-78,117,75,30,'#a3431b')
    box(0,-73,89,54,21,'#163032')
    box(0,32,217,176,23,'#592512'); box(0,26,211,169,22,'#a7461b')
    box(0,19,199,152,20,'#783315'); box(0,-8,212,99,23,'#61220e')
    box(0,-17,209,91,21,'#ab471e')
    ray(-86,-56,86,-56,4,'#d17739')
    box(0,30,49,53,9,'#502511'); box(0,26,43,50,8,'#f8bb52')
    box(0,18,31,14,6,'#834318')
    c.restore()
  }
  function bird(x,y,w,mood) {
    c.save(); c.translate(x,y); c.scale(w/250,w/250)
    const navy='#182f45',cream='#fff1da',bill='#f29431'
    oval(0,-129,108,124,navy)
    oval(0,-173,101,104,navy)
    oval(-14,-268,36,12,navy)
    oval(0,-105,84,95,cream)
    const sleep=mood==='tired'||mood==='inspect'
    for(const d of [-1,1]) {
      oval(d*35,-173,58,66,cream)
      oval(d*63,-152,19,8,'#f7c29e')
      if(sleep||mood==='happy') ray(d*28,-178,d*51,-179,8,navy)
      else oval(d*37,-175,11,15,navy)
      oval(d*64,-25,34,21,bill)
      oval(d*98,-112,24,45,'#213e56')
    }
    oval(0,-161,19,mood==='shock'?18:10,bill)
    if(mood==='shock') oval(0,-161,11,13,'#912c19')
    ray(-47,-118,0,-109,13,'#b9231a')
    ray(47,-118,0,-109,13,'#b9231a')
    ray(0,-106,-9,-58,23,'#cc3120')
    c.restore()
  }
  function seal(id,w) {
    const sleepy=id==='doze'||id==='blanket'
    c.save();c.scale(w/228,w/228)
    oval(0,12,100,98,'#f7ddc2')
    oval(0,-25,82,79,'#fff4e1')
    for (const d of [-1,1]) {
      oval(d*32,-30,35,34,'#174246')
      oval(d*32,-30,29,28,'#ffecd4')
      if (sleepy) ray(d*19,-31,d*43,-29,5,'#332822')
      else oval(d*33,-32,7,8,'#2b211c')
      oval(d*13,24,15,11,'#eca328')
      oval(d*71,48,23,31,'#ffefca')
    }
    oval(0,-11,11,7,'#452e23')
    if (id==='blanket') {
      box(0,72,200,78,18,'#fff4d5')
      ray(-93,50,93,50,4,'#cc4e2c')
    }
    c.restore()
  }
  function object(id,w,h) {
    if (id==='pass') {
      box(0,-.29*w,.26*w,.22*w,9,'#d38c32')
      oval(0,-.337*w,.035*w,.035*w,'#263e35')
      box(0,.08*w,w,.65*w,19,'#dda84b')
      box(0,.08*w,w-9,.65*w-9,16,'#184145')
      box(0,.08*w,w-19,.65*w-20,13,'#fff1cf')
    } else if (id==='ticket') {
      box(0,0,w,h,6,'#b9441b')
      box(0,0,w-11,h-12,3,'#ffedbd')
    } else if (id==='papers') {
      for (let i=0;i<4;i++) box(0,h*(.16-i*.079),w*.92,h*.68,7,i%2?'#ffeecd':'#c4925e')
      ray(0,-h*.41,0,h*.46,w*.064,'#c92a1a')
    } else if (id==='plane') {
      c.beginPath(); c.moveTo(-w*.49,h*.3);c.lineTo(w*.17,-h*.43)
      c.lineTo(w*.5,h*.03);c.lineTo(w*.13,h*.43)
      c.fillStyle='#fff0d4';c.fill()
      ray(-w*.46,h*.29,w*.36,-h*.09,3,'#bf4433')
    } else if (id==='openBag') {
      satchel(0,h/2,w)
      box(0,-h*.21,w*.89,h*.48,w*.11,'#973e14')
      box(0,-h*.2,w*.8,h*.38,w*.1,'#471611')
    } else if (['boss','doze','gasp','blanket'].includes(id)) seal(id,w)
    else if (id==='bag') satchel(0,h/2,w)
    else if (id==='march') {
      bird(w*.093,h/2,w*.84,'tired'); satchel(-w*.27,h/2,w*.42)
    } else if (id==='lifted') {
      bird(0,h/2,w,'shock')
      satchel(0,-h/2+w,w*.95)
      for (const d of [-1,1]) {
        ray(d*.37*w,.57*w,d*.37*w,-.1*w,.16*w,'#213e56')
      }
    } else bird(0,h/2,w,id)
  }
  function text(id,size,max) {
    const parts=id.split('|')
    const value=parts.join('')
    const em=Math.min(size,(max-4)/value.length)
    c.font='bold '+em+'px sans-serif'
    c.textAlign='center'; c.textBaseline='middle'
    if (parts.length===2) {
      c.lineWidth=em*.12; c.strokeStyle='#22170f'; c.lineJoin='round'
      c.strokeText(value,0,1)
      c.fillStyle='#fff4d9'; c.fillText(parts[0],-em*parts[1].length/2,0)
      c.fillStyle='#ffb85b'; c.fillText(parts[1],em*parts[0].length/2,0)
    } else {
      c.fillStyle=['给小困','给公文包','照章拎','翻工牌','按掉18楼','信它一次','扣上包','打开包','翻第一张','看第二张','重选楼层','行李餐','家属餐','员工餐','带家属','加班单','餐券','员工','家属','随身物品','1','18'].includes(id)
        ? '#28251a':'#fff4d9'
      c.fillText(value,0,0)
    }
  }
  return { object, doors, text }
}
