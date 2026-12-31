// Offline layers. No live tile service, positioning permission or telemetry.
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
import assert from 'node:assert/strict'
const entry=fileURLToPath(import.meta.url)
const standalone=entry===resolve(process.argv[1]||'.')
const root=resolve(dirname(entry),'..')
const json=file=>JSON.parse(read(resolve(root,file),'utf8'))
const b64=file=>read(resolve(root,file)).toString('base64')
const lake=json('art/site/lake.json')
const modern=json('art/site/modern.json')
const frame=json('docs/framing.json')
const data=json('docs/plates/checkpoints.json')
assert.deepEqual(data.framing,frame)
const plate=resolve(root,'docs/plates')
const slices=['island','lake']
if(standalone)for(const name of slices){
 const raw=resolve(root,'work/alignment',name+'.png')
 const photo=resolve(plate,name+'-plan.webp')
 if(existsSync(raw)&&(!existsSync(photo)||statSync(raw).mtimeMs>statSync(photo).mtimeMs)){
  const size=execFileSync('identify',['-format','%w %h',raw]).toString().split(' ')
  assert.ok(size[0]===size[1]&&Number(size[0])>=1024)
  execFileSync('convert',[raw,'-strip','-quality','94','-define','webp:method=6',photo])
 }
}
const layers={
 credit:lake.credit,origin:lake.origin,grid:lake.grid,at:lake.time,
 outer:lake.outer,land:lake.land,island:lake.island,nested:lake.nested,pavilion:lake.pavilion,
 later:modern.later,marks:lake.marks,
 bridge:lake.gaps['压堤桥'].centre
}
const plan=Object.fromEntries(slices.map(name=>[name,[
 'data:image/png;base64,'+b64('docs/plates/'+name+'-sat.png'),
 'data:image/webp;base64,'+b64('docs/plates/'+name+'-plan.webp')
]]))
const values={
 SOURCE:JSON.stringify({layers,data}),SCENES:JSON.stringify(plan),
 BRUSH:b64('static/fonts/brush.woff2'),SERIF:b64('docs/plates/gallery.woff2')
}
const page=read(resolve(root,'docs/westlake.html'),'utf8').replace(/__([A-Z]+)__/g,(_,key)=>{
 assert(Object.hasOwn(values,key));return values[key]
})
// The game's reader provides its own return controls and attribution page.
export const inGame=page.replace('<body>','<body class="in-game">')
 .replace(/<header>[\s\S]*?<\/header>/,'')
 .replace(/游戏「取景记」与<a[^>]*>随行册<\/a>另列史料。/,'游戏「取景记」另列史料。')
if(standalone){
 const out=resolve(root,'work/Album')
 mkdirSync(out,{recursive:true})
 write(resolve(out,'WestLake.html'),page)
 console.log('West Lake comparison',Math.round(page.length/1024),'KiB')
}
