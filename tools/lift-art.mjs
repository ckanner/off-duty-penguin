import sharp from 'sharp'
import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {frames,controls,trace,stamp,help,props} from '../lift/story.js'

// Keep every original at design resolution. Each slice includes a transparent
// border. The mobile surfaces never exceed 1024 on either axis.
const source = {
  tired: ['raw/characters',73,15,502,562,312, 3,3],
  bag: ['exports/props',503,40,307,339,280, 324,3],
  inspect: ['homebound/art/acting',43,15,561,590,335, 614,3],
  shock: ['raw/characters',53,627,543,580,316, 3,364],
  happy: ['raw/characters',642,18,576,557,340, 326,364],
  pass: ['homebound/art/props',13,42,392,329,255, 675,364],
  ticket: ['homebound/art/props',836,502,409,230,196, 675,584],
  lifted: ['homebound/art/duos',167,6,300,630,300, 2,2],
  march: ['homebound/art/duos',667,36,545,574,527, 308,3],
  boss: ['season/plates/bai',29,40,272,269,226, 2,2],
  doze: ['season/plates/bai',337,40,280,269,228, 235,2],
  gasp: ['season/plates/bai',31,342,274,273,226, 471,2],
  blanket: ['homebound/art/overtime',39,653,524,571,239, 704,2],
  papers: ['homebound/art/props',12,460,390,333,190, 2,272],
  openBag: ['homebound/art/overtime',102,31,428,550,234, 201,272],
  ask: ['homebound/art/overtime',706,29,488,570,281, 439,272],
  plane: ['homebound/art/overtime',669,740,568,339,185, 729,272],
  invite: ['homebound/art/acting',718,15,532,589,224, 728,390]
}
const png = {palette:true,colours:256,quality:98,dither:.36,effort:8,compressionLevel:9}
const paper = '#fff5db', dark = '#3c200f', green = '#143835'
async function typeset() {
  const labels = []
  function set(text,size,ink,style='body') {
    if (!labels.some(item=>item.text===text)) labels.push({text,size,ink,style})
  }
  for (const {title,line} of Object.values(frames)) {
    set(title,94,paper,'title')
    set(line,52,paper,'sub')
  }
  for (const [key,text] of Object.entries(controls)) set(text,52,key==='reset'||key==='undo' ? paper : dark)
  set(stamp,35,'#ffdfa5','sub')
  set(help,52,paper,'sub')
  set(trace,39,paper,'sub')
  set('员工',62,green)
  set('家属',62,green)
  set('随身物品',48,dark)
  set('背面还有字',46,paper)
  set('可带一名家属',46,paper)
  for (const id of ['staff','guest','parcel','relative','meal','papers']) set(props[id],44,'#822b17')
  for (const id of ['choose','secret']) set(props[id],42,paper,'sub')
  set('18',54,dark)
  set('1',54,green)
  const fonts=await Promise.all(['cast','ticket'].map(async name =>
    (await readFile('design/lift/'+name+'.woff2')).toString('base64')))
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined})
  try {
    const page=await browser.newPage()
    return await page.evaluate(async ({labels,fonts})=>{
      for(const [i,family] of ['Cast','Ticket'].entries()){
        const font = new FontFace(family,'url(data:font/woff2;base64,'+fonts[i]+')')
        document.fonts.add(await font.load())
      }
      const canvas=document.createElement('canvas')
      const c=canvas.getContext('2d')
      const results=[]
      for (const {text,size,ink,style} of labels) {
        const title=style==='title'
        const font = size+'px '+(title?'Ticket':'Cast')
        c.font=font
        const parts=text.split('|')
        const widths=parts.map(word=>c.measureText(word).width)
        const width=Math.ceil(widths.reduce((a,b)=>a+b,0)+(title?5:0))
        const pad=title?16:9
        canvas.width = width+2*pad
        canvas.height = size+pad*2
        c.font=font
        c.textBaseline='middle'
        c.lineJoin='round'
        let x=pad
        const y=canvas.height/2+size*.025
        for (const [i,part] of parts.entries()) {
          if(title) {
            c.lineWidth=13
            c.strokeStyle='#24180dea'
            c.strokeText(part,x,y+6)
            c.strokeStyle='#151914'
            c.lineWidth=7
            c.strokeText(part,x,y)
          }
          if(style==='sub'){
            c.lineWidth=3
            c.strokeStyle='#091d1c95'
            c.strokeText(part,x,y)
            c.shadowColor='#060e11'
            c.shadowBlur=7; c.shadowOffsetY=3
          }
          c.fillStyle=i?'#ffb354':ink
          c.fillText(part,x,y)
          x+=widths[i]+5
        }
        results.push({text,size,w:canvas.width,h:canvas.height,png:canvas.toDataURL().split(',')[1]})
      }
      return results
    },{labels,fonts})
  } finally {await browser.close()}
}

export async function drawSheets(dir) {
  await mkdir(dir+'/assets',{recursive:true})
  const cuts={},files={}
  function path(name,ext='png') {
    files[name]='./assets/'+name+'.'+ext
    return dir+'/'+files[name]
  }
  const stock=async(name,items,width,height,options) => {
    await sharp({create:{width,height,channels:4,background:'#00000000'}})
      .composite(items).png(options).toFile(path(name))
  }
  const cast=[],duo=[],arrival=[]
  for(const [id,[file,left,top,width,height,w,x,y]] of Object.entries(source)) {
    const sheet = (id==='lifted'||id==='march')?'duo':
      ['boss','doze','gasp','blanket','papers','openBag','ask','plane','invite'].includes(id)?'arrival':'cast'
    const {data,info}=await sharp('design/'+file+'.png')
      .extract({left,top,width,height}).resize(w).png().toBuffer({resolveWithObject:true})
    cuts[id]=[sheet,x,y,w,info.height]
    const list={cast,duo,arrival}[sheet]
    list.push({input:data,left:x,top:y})
    if (id==='lifted') {
      // Slice only the bottom 112 pixels at build time. The mobile canvas
      // does not implement path clipping. Keep the complete still for rest.
      const lower=await sharp(data).extract({left:0,top:518,width:300,height:112}).png().toBuffer()
      const feet=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="112">'+
        '<path fill="white" d="M0 13L24 17L35 10L50 7L65 12L82 27L94 56V112H0Z '+
        'M172 112L174 74L189 54L211 39L226 35L243 38L254 45L300 50V112Z"/></svg>')
      const split=blend=>sharp(lower).composite([{input:feet,blend}]).png().toBuffer()
      const shoes=await split('dest-in')
      cuts.upper=['duo',x,y,300,518]
      cuts.hem=['duo',308,564,300,112]
      cuts.footL=['duo',612,564,100,112]
      cuts.footR=['duo',716,564,132,112]
      duo.push({input:await split('dest-out'),left:308,top:564})
      for(const [id,left] of [['footL',0],['footR',168]]) {
        const [,,top,width,height]=cuts[id]
        const input=await sharp(shoes).extract({left,top:0,width,height}).png().toBuffer()
        duo.push({input,left:cuts[id][1],top})
      }
    }
  }
  // One amber halo sits in the unused lower corner of the character sheet.
  // Its alpha is modulated at draw time. No per-light canvas allocation.
  const halo = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108"><defs>'+
    '<radialGradient id="lamp"><stop stop-color="#ffbc49"/>'+
    '<stop offset="1" stop-color="#ffac32" stop-opacity="0"/></radialGradient></defs>'+
    '<circle cx="54" cy="54" r="54" fill="url(#lamp)"/></svg>')
  cast.push({input:halo,left:881,top:587})
  cuts.halo=['cast',881,587,108,108]
  await Promise.all([
    sharp('design/homebound/art/sets.png').extract({left:3,top:0,width:506,height:1024})
      .jpeg({quality:92,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile(path('lobby','jpg')),
    sharp('design/homebound/art/floors.png').resize(732,732)
      .jpeg({quality:84,mozjpeg:true}).toFile(path('floors','jpg')),
    stock('cast',cast,992,708,png),
    stock('duo',duo,852,679,png),
    stock('arrival',arrival,960,644,png)
  ])
  // The front panel occludes the paperwork as it slips into the case.
  const [,left,top,w,h]=cuts.openBag
  cuts.lip=['arrival',left,top+184,w,h-184]
  const labels = await typeset()
  // Place high-contrast lettering in shelves, independent of device CJK fonts.
  // Keep the first badge hand-off entirely on one small title sheet.
  // The next sheet starts with the turn/carry responses, leaving later
  // lettering and the two rooms cold until a viewer actually advances.
  const phrases=keys=>keys.flatMap(k=>[frames[k].title,frames[k].line])
  const initial=new Set([stamp,help,'员工','随身物品','背面还有字',...phrases(['','a','b']),
    controls.kun,controls.bag,controls.carry,controls.turn,'可带一名家属','家属','18','1',
    controls.cancel,controls.trust,controls.undo])
  const reaction=new Set(phrases(['aa','ab','ba','bb']))
  const phase=item=>initial.has(item.text)?0:reaction.has(item.text)?1:2
  const sheets=[]
  const decodeAt={lobby:0,cast:0,duo:1,arrival:2,floors:2}
  let firstLater=0
  for(const item of labels.sort((a,b)=>phase(a)-phase(b) || b.h-a.h || b.w-a.w)){
    if (phase(item)>0 && !firstLater) firstLater=sheets.length
    if (item.w>1022) throw Error('Oversized caption '+item.text)
    let placed=false
    for(let i=firstLater;!placed;i++) {
      const sheet=sheets[i]??={rows:[],items:[],height:0,width:0}
      let row=sheet.rows.find(row=>row.h>=item.h && row.x+item.w<=1023)
      if(!row && sheet.height+item.h+2<=1024){
        row={x:1,h:item.h,y:sheet.height+1}
        sheet.rows.push(row)
        sheet.height+=item.h+2
      }
      if(!row)continue
      decodeAt['type'+i]??=phase(item)
      sheet.items.push({input:Buffer.from(item.png,'base64'),left:row.x,top:row.y})
      cuts[item.text]=['type'+i,row.x,row.y,item.w,item.h,item.size]
      row.x+=item.w+2
      sheet.width=Math.max(sheet.width,row.x-1)
      placed=true
    }
  }
  for(const [i,s] of sheets.entries()) await stock('type'+i,s.items,s.width,s.height,{...png,dither:0})
  await writeFile(dir+'/atlas.js','export const files = '+JSON.stringify(files)+'\nexport const cuts = '+JSON.stringify(cuts)+'\nexport const decodeAt = '+JSON.stringify(decodeAt)+'\n')
}
