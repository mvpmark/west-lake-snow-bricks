import { build } from 'esbuild'
import { mkdirSync, readFileSync as read, writeFileSync as write, readdirSync } from 'node:fs'
import { zipSync } from 'fflate'
import { inGame } from './docs/westlake.mjs'
import { relief } from './docs/relief.mjs'
const testing=process.argv.includes('--qa')
const bytes=name=>read(name).toString('base64')
const utf8=name=>read(name,'utf8')
const inject=(s,map)=>s.replace(/__([A-Z]+)__/g,(_,k)=>{
 if(!Object.hasOwn(map,k))throw Error('Missing resource '+k)
 return map[k]
})
const script=s=>s.replace(/<\/script/gi,'<\\/script')
const fonts={SERIF:bytes('static/fonts/serif.woff2'),BRUSH:bytes('static/fonts/brush.woff2')}
const css=inject(utf8('game/snow.css')+'\n'+utf8('game/bench.css')+'\n'+utf8('game/mechanism.css')+'\n'+utf8('game/coda.css'),{...fonts,POEM:bytes('static/end/poem.woff2'),TITLE:bytes('static/title.webp'),SCROLL:bytes('static/scroll.webp')})
const rails=[1,2,3,4].map(i=>{
 const image=k=>"url('data:image/webp;base64,"+bytes('static/rails/'+k+i+'.webp')+"')"
 return '#cover[data-hull="'+i+'"]{--rail:'+image('front')+';--rail-p:'+image('scroll')+'}'
}).join('\n')
const source=Object.fromEntries(['firstsnow','unfold','iceair','ember','foot','bai','paddle','eaves','flow','pour','jinling','duzhou'].map(s=>[s,bytes('static/audio/'+s+'.mp3')]))
const licenses=readdirSync('licenses').sort().map(k=>k+'\n'+utf8('licenses/'+k)).join('\n\n')
const db=zipSync({
 'lake.json':read('art/site/lake.json'),'modern.json':read('art/site/modern.json'),
 'art/site/bridges.json':read('art/site/bridges.json'),
 'art/site/orbit.json':read('art/site/orbit.json'),'research/orbit.py':read('research/orbit.py'),
 'art/site/lake.json':read('art/site/lake.json'),'art/site/channels.json':read('art/site/channels.json'),
 'art/channels.py':read('art/channels.py'),
 'research/relief.py':read('research/relief.py'),'docs/framing.json':read('docs/framing.json'),
 'art/site/relief.json':read('art/site/relief.json'),'art/site/relief.bin':read('art/site/relief.bin'),
 'research/site.py':read('research/site.py'),'research/fetch.py':read('research/fetch.py'),
 'research/requirements.txt':read('research/requirements.txt'),'sources.md':read('research/依据与取舍.md')
},{mtime:new Date(2001,2,3)})
const js=(await build({
 entryPoints:['game/main.js'],bundle:true,target:'es2021',format:'iife',write:false,minify:!testing,define:{TEST_BUILD:String(testing)}
})).outputFiles[0].text
const page=inject(utf8('game/index.html'),{
 ENDING:readdirSync('static/end').filter(k=>k.endsWith('.webp')).sort().map(k=>'<img hidden alt="" id="orbit-'+k.slice(0,-5)+'" src="data:image/webp;base64,'+bytes('static/end/'+k)+'">').join('\n'),
 CSS:css+rails,SWITCHES:bytes('static/buttons.webp'),MESH:bytes('static/huxin.snow'),SOUNDS:JSON.stringify(source),
 CPU:bytes('static/lake.wasm'),IRIS:bytes('static/iris.wasm'),GEAR:bytes('static/heart.gear'),MAP:'data:image/png;base64,'+bytes('docs/calibration.png'),
 LAND:script(JSON.stringify(inGame)),RELIEF:script(JSON.stringify(relief)),DB:Buffer.from(db).toString('base64'),BUNDLE:script(js),LICENSE:script(licenses)
})
const target=testing?'work/preview':'dist'
mkdirSync(target,{recursive:true})
write(target+'/index.html',page)
console.log(target+'/index.html',Math.round(Buffer.byteLength(page)/1024),'KiB')
