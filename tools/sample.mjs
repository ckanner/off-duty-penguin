// Append only a missing path to a fully validated local set of CLI captures.
// No re-packaging, reusing partial runs, replacing evidence or opening a window.
import { spawnSync } from 'node:child_process'
import { mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { retainInspection } from './acceptance.mjs'
import { plans, timingPlan } from './plans.mjs'
const base=fileURLToPath(new URL('../',import.meta.url))
const skill=process.env.DOUYIN_INTERACT_BRIDGE_SKILL_DIR ||
  join(homedir(),'.agents','skills','douyin-interact-bridge-skill')
process.umask(0o077)

function check(root) {
  const result=spawnSync(process.execPath,[join(base,'tools/preview.mjs'),'--check',root],{stdio:'inherit'})
  if(result.error) throw result.error
  return result.status ?? 1
}
async function main(){
  const [folder,name,option,...rest]=process.argv.slice(2)
  const part=option==='--early'?'early':option==='--late'?'late':null
  const plan=plans.find(p=>p.name===name)
  if (!folder || rest.length || (option!==undefined&&!part) || (part&&name==='sides') ||
    !plan || !['sides','message','quilt'].includes(name)) {
    throw Error('Usage: npm run sample -- <candidate-directory> <sides|message|quilt> [--early|--late]')
  }
  const root=resolve(folder)
  const state=check(root)
  if(state!==3) {
    if(state===0) console.log('All six paths are covered in both densities. No capture added.')
    else process.exitCode=state
    return
  }
  const dest=await mkdtemp(join(root,'sample-'+name+(part?'-'+part+'-':'-')))
  const path=part?await timingPlan(name,dest,part,true):join(base,plan.path)
  console.log('New evidence directory:',dest)
  const capture=spawnSync('python3',['-B',join(skill,'scripts/verify-canvas2d-report.py'),'capture',
    join(root,'episode.zip'),'--actions',path,'--out',join(dest,'evidence')],
    {encoding:'utf8',maxBuffer:64*1024*1024})
  if(capture.error) throw capture.error
  await writeFile(join(dest,'result.json'),capture.stdout,{flag:'wx'})
  await writeFile(join(dest,'result.log'),capture.stderr,{flag:'wx'})
  if(capture.status!==0 || JSON.parse(capture.stdout).ok!==true) throw Error('Capture failed. Review this sample.')
  await retainInspection(root,dest,JSON.parse(await readFile(join(dest,'evidence/check-zip.json'),'utf8')))
  process.exitCode=check(root)
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
