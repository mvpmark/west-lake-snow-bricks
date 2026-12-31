// Optional transport for a per-file upload limit. Only ship files listed
// in files.json. The build reconstructs one public, byte-identical HTML.
const fs = require("node:fs")
const {brotliCompressSync,constants} = require("node:zlib")
const crypto=require("node:crypto")
const data=fs.readFileSync("dist/index.html")
const bin=brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:4}})
const release=process.argv[3]||"0"
const step=Number(process.argv[2]||2720)*1024
if(!/^[a-zA-Z0-9_-]+$/.test(release)||!Number.isSafeInteger(step)||step<64*1024)throw Error("Specify the chunk size in KiB and a release identifier")
if(data.includes('window.__snow'))throw Error('Build for production before staging')
const base="work/u"+release
fs.mkdirSync(base,{recursive:true})
const names=[]
for (let i=0;i<bin.length;i+=step){
 const file="html-"+String(names.length).padStart(3,"0")+".brp"
 fs.writeFileSync(base+"/"+file,bin.subarray(i,i+step));names.push(file)
}
const sha256=crypto.createHash("sha256").update(data).digest("hex")
fs.writeFileSync(base+"/assemble.cjs",`// Optional transport for a per-file upload limit. Only ship files listed
// in files.json. The build reconstructs one public, byte-identical HTML.
const fs = require('node:fs')
const { brotliDecompressSync } = require('node:zlib')
const { createHash } = require('node:crypto')
const html = brotliDecompressSync(Buffer.concat(${JSON.stringify(names)}.map(name => fs.readFileSync(name))))
if(createHash('sha256').update(html).digest('hex') !== '${sha256}') throw new Error('Incomplete game')
fs.mkdirSync('site',{ recursive:true })
fs.writeFileSync('site/index.html', html)
console.log(html.length+' bytes — game verified')
`)
fs.writeFileSync(base+"/files.json",JSON.stringify(names.concat("assemble.cjs")))
console.log(base,names.length,bin.length,sha256)
