import {names} from './passage.js'
import {lacquers} from './kits.js'
import {current,maxBytes,readFile,tally} from './bookmarks.js'
const fmt=n=>n.toLocaleString('en-US')
const pad=n=>String(n).padStart(2,'0')
function stamp(t){
 const d=new Date(t)
 return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('.')+'　'+pad(d.getHours())+'时'+pad(d.getMinutes())+'分'
}
function details(d,choose=false){
 const {rows,placed,filled}=tally(d.bench)
 const finish=lacquers[d.enamel]
 const enabled=!!(d.journal||d.lake)
 const line=(key,txt,info,ok=true)=>'<label class="file-kind">'+(choose?'<input type="checkbox" id="file-'+key+'" '+(ok?'checked':'disabled')+'>':'')+
  '<strong>'+txt+'</strong><span>'+info+'</span></label>'
 const water=d.journal?names[d.journal.scene]+'　·　已看 '+d.journal.order.length+' 景':'尚未入湖'
 return line('story','行程',water+(d.lake?'　·　可重游':''),enabled)+
  line('sets','拼搭','<i style="background:#'+finish[1]+'"></i>'+finish[0]+'　·　按层拼 '+rows+'/52<small>逐件拼　手放 '+fmt(placed)+' 件，补齐 '+fmt(filled)+' 件</small>')
}
export function offerProgress(reader,el,icon){
 const app=reader.host
 let here=current(app),serial=0
 const active=()=>el.isConnected&&reader.open&&reader.key==='transfer'
 const $=key=>el.querySelector('#file-'+key)
 el.innerHTML='<section class="file-copy"><div class="file-top">本机的第三卷<a id="file-save" class="simple" download>'+icon('save')+'存一份</a></div><div id="file-here"></div></section>'+
  '<p class="fine">把文件带到另一台设备，打开《积木西湖》，在卷首菜单选「带走进度」。两种拼法和船漆都能接续。声音和画质沿用设备上的设置。</p>'+
  (app.g?'<p class="fine">游戏进行中可以存一份，回到卷首后可读入。</p>':
    '<input id="file-source" type="file" accept=".json,application/json" hidden>'+
    '<button class="row-link" id="file-open">选一份进度文件'+icon('load')+'</button>'+
    '<div id="file-next"></div><p id="file-status" role="status" hidden></p>')+
  '<p class="fine">只在本机读写，不上传文件。第一卷与第二卷各自保留进度。</p>'
 function refresh(){
  const save=$('save'),file=JSON.stringify(here)
  if(reader.urls?.length)reader.dropPrints()
  $('here').innerHTML=details(here)
  const url=URL.createObjectURL(new Blob([file],{type:'application/json'}))
  save.href=url
  save.download='湖心亭看雪 · 第三卷 · '+stamp(here.at)+'.json'
  reader.urls??=[]
  reader.urls.push(url)
 }
 refresh()
 if(app.g)return
 const message=text=>{
  $('status').hidden=!text
  $('status').textContent=text
 }
 function preview(incoming){
  $('open').hidden=true
  const box=$('next')
  box.innerHTML='<section class="file-copy pending"><div class="file-top">读到的第三卷<time>'+stamp(incoming.at)+'</time></div>'+
   details(incoming,true)+'</section>'+
   '<p class="fine">只替换勾选的进度。要留下本机这份，可以先点上面的「存一份」。</p>'+
   '<div class="file-actions"><button id="file-cancel" class="simple">取消</button><button class="primary" id="file-use">接续所选</button></div>'
  $('cancel').onclick=()=>{
   message('');box.replaceChildren();$('open').hidden=false;$('open').focus()
  }
  const ready=()=>{
   $('use').disabled=!$('sets').checked&&!$('story').checked
  }
  $('sets').onchange=$('story').onchange=ready
  $('cancel').focus({preventScroll:true})
  $('use').scrollIntoView({block:'nearest'})
  let temporary=app.bench.tabs.session
  if(temporary)$('use').textContent='仅本页接续'
  $('use').onclick=()=>{
   const story=$('story').checked,sets=$('sets').checked
   if(!active()||(!story&&!sets))return
   const slots=app.bench.tabs
   const old=here,previous={}
   const wasTemporary=slots.session
   for(const key of [...(story?['journal','lake']:[]),...(sets?['bench','settings']:[])])previous[key]=slots.read(key)
   if(!app.loadProgress(incoming,{story,sets,session:temporary})){
    temporary=true;$('use').textContent='仅本页接续'
    message('浏览器未能保存。可先在本页接续，离开前记得存一份。')
    $('status').scrollIntoView({block:'nearest'})
    return
   }
   here=current(app)
   refresh()
   box.innerHTML='<div class="file-actions"><button id="file-undo" class="simple">'+icon('back')+'撤回接续</button><button class="primary" id="file-end">回卷首</button></div>'
   const choice=story&&sets?'看雪行程与拼搭进度':story?'看雪行程':'拼搭进度与船漆'
   message(temporary?'只在本页接续了'+choice+'。离开前请存一份。':'已接续'+choice+'。合卷前仍可撤回。')
   $('end').onclick=()=>reader.close()
   $('end').focus({preventScroll:true});$('status').scrollIntoView({block:'nearest'})
   $('undo').onclick=()=>{
    if(!active())return
    const ok=app.loadProgress(old,{story,sets,undo:true,session:wasTemporary,previous:temporary?null:previous})
    if(!ok){message('暂时无法撤回，请先保留这份进度。');return}
    here=current(app)
    refresh()
    box.replaceChildren();$('open').hidden=false;$('open').focus()
    message('已撤回，回到原有进度。')
   }
  }
 }
 $('open').onclick=()=>$('source').click()
 $('source').onchange=async e=>{
  const file=e.target.files?.[0]
  if(!file)return
  const ticket=++serial
  e.target.value=''
  message('正在核对行程与积木…')
  try{
   if(file.size>maxBytes)throw Error('Size')
   const data=readFile(await file.text())
   if(ticket!==serial||!active())return
   message('');preview(data)
  }catch{
   if(active()&&ticket===serial)message('未读到完整的第三卷进度。请选《积木西湖》存下的 JSON 文件。本机进度没有改动。')
  }
 }
}
