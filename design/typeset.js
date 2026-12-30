// The reference board and atlas export must typeset identical words.
function loadType() {
 return Promise.all([document.fonts.load('120px Headline','接'),document.fonts.load('64px Body','语')])
}
function typeset(alternate=false){
 const canvas=document.createElement('canvas')
 canvas.width=872
 canvas.height=1980+96*3
 const ctx=canvas.getContext('2d')
 const labels=[...penguinLabels]
 if(alternate)labels[1]='躲开语音'
 const c=ctx
 c.lineJoin='round'
 c.textAlign='center'
 c.textBaseline='middle'
 function run(text,y,width,size,color){
  c.font=size+'px Body'
  c.fillStyle=color
  c.fillText(text,436,y,width)
 }
 Object.values(penguinWords).forEach(([left,right,tip],row)=>{
   const y=row*252,words=left+right,n=words.length
   const spacing=Math.min(136,756/n)
   const size=spacing*1.07
   c.font=size+'px Headline'
   for(let i=0;i<n;i++){
     const gold=i>=left.length
     c.save()
     c.translate(436+(i-(n-1)*.5)*spacing+(gold?14:-14), y+83+(i%2===0?2:-3))
     c.rotate([-0.071,0.045,-0.055,0.028][i%4])
     c.lineWidth=8;c.strokeStyle='#06222b';c.strokeText(words[i],0,5)
     c.fillStyle=gold?'#be5627':'#2f7177';c.fillText(words[i],0,5)
     c.fillStyle=gold?'#ffb35d':'#fff7de';c.fillText(words[i],0,-2)
     c.restore()
   }
   run(tip,y+203,825,62,'#fff5df')
 })
 labels.forEach((text,i)=>{
    c.fillStyle=i===0?'#fff6dc':i===3?'#064f3e':'#53270d'
    c.font=(i===3?77:72)+'px Body'
    c.fillText(text,218+436*(i%2),7*252+54+Math.floor(i/2)*108,410)
 })

 Object.values(penguinReplies).forEach((line,i)=>{
   c.font='69px Body'
   c.lineWidth=7
   c.strokeStyle='#0a3037'
   c.strokeText(line,288,1980+96*i+45,552)
   c.fillStyle='#ffdfa0'
   c.fillText(line,288,1980+96*i+45,552)
 })
 printAside(c)
 return canvas
}

// Unused right column of the reply rows. This is one sprite at runtime.
// The punctuation overhang keeps the two printed lines optically centered.
function printAside(c){
 const [lead,rest]=penguinAside.split('，')
 c.save()
 c.translate(576,1980)
 const paper='#fff3d3',ink='#123743'
 function sheet(y,color){
  c.fillStyle=color
  c.beginPath()
  c.roundRect(8,y,280,96,25)
  c.fill()
 }
 sheet(28,'rgba(0,23,31,.74)')
 sheet(25,'#dba765')
 sheet(22,paper)
 c.fillStyle=paper
 c.beginPath()
 c.moveTo(87,28)
 c.quadraticCurveTo(88,17,82,7)
 c.quadraticCurveTo(101,12,113,26)
 c.closePath()
 c.fill()
 c.font='30px Body'
 c.fillStyle=ink
 c.fillText(lead+'，',156,52)
 c.textAlign='left'
 c.fillStyle='#b0431d'
 c.fillText(rest.slice(0,1),35,90)
 c.fillStyle=ink
 c.fillText(rest.slice(1),65,90)
 c.restore()
}
