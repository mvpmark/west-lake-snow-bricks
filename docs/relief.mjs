// One self-contained offline relief both in the reader and in the gallery.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
import {build} from 'esbuild'
const here=fileURLToPath(import.meta.url)
const root=resolve(dirname(here),'..')
const body=(name,encoding='utf8')=>read(resolve(root,name),encoding)
const code=(await build({entryPoints:[resolve(root,'game/relief/visit.js')],bundle:true,write:false,
 format:'iife',target:'es2021',minify:true})).outputFiles[0].text
const b64=name=>body(name,'base64')
const resources={
 BRUSH:b64('static/fonts/brush.woff2'),SERIF:b64('static/fonts/serif.woff2'),
 META:JSON.stringify({...JSON.parse(body('art/site/relief.json')),bridges:JSON.parse(body('art/site/bridges.json'))}),
 GRID:b64('art/site/relief.bin'),WASM:b64('static/relief.wasm'),BUNDLE:code.replace(/<\/script/gi,'<\\/script')
}
const merge=template=>template.replace(/__([A-Z]+)__/g,(_,name)=>{
 if(!Object.hasOwn(resources,name))throw Error('missing '+name)
 return resources[name]
})
resources.STYLE=merge(body('game/relief/desk.css'))
export const relief=merge(body('game/relief/page.html'))
if(here===resolve(process.argv[1]||'.')){
 const dst=resolve(root,'work/Album')
 mkdirSync(dst,{recursive:true})
 write(resolve(dst,'Relief.html'),relief)
 console.log('Relief',Math.round(Buffer.byteLength(relief)/1024),'KiB')
}
