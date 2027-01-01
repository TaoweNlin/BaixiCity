import {writeText,t} from './locale/index.js'
import {I} from './hour/icons.js'
import {g,img,t as word} from './hour/origin.js'
import {subjects,locations} from '../contracts/catalog.js'
const pi=Math.PI
const make=(icon,w=19)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icon+'"/></svg>'
const presets=[
 ['fov','视角',17,75,.5,42,v=>v+'°'],
 ['rise','高度',-.89,1.65,.01,0,v=>(v>0?'+':'')+v.toFixed(2)+' m'],
 ['offset','水平构图',-1.46,1.46,.01,0,v=>v.toFixed(2)+' m'],
 ['roll','旋转',-18,18,.25,0,v=>v+'°'],
 ['blur','虚化',0,125,1,31,v=>v+'%'],
 ['focus','焦点',0,100,1,0,v=>v?(Math.pow(79,v/100)*.71).toFixed(1)+' m':'人物'],
 ['light','曝光',-1.75,1.75,.05,0,v=>v.toFixed(2)+' EV']
]
const toggle='M3 6h8m5 0h5M3 12h2m5 0h11M3 18h12m5 0h1M11 4h5v4h-5zM5 10h5v4H5zM15 16h5v4h-5z'
const focus='M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 12h8m-4-4v8'
const strip='M3 5h18v14H3zM9 5v14m6-14v14M3 10h18m-18 4h18'
const camera='M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8-.01A4 4 0 0 1 16 13'
const human='M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M19 21v-2a7 6 0 0 0-14 0v2'
const label=t=>'<span>'+t+'</span>'
const b=(key,sign,title,content='',w=19)=>'<button type="button" title="'+title+'" aria-label="'+title+'" id="pc-'+key+'">'+make(sign,w)+content+'</button>'
const ratios=[['原幅',0],['16∶9',16/9],['3∶4',.75],['1∶1',1],['9∶16',9/16]]
const stocks=['原色','暖胶片','潮蓝','黑白']
const stamp=()=>new Date().toISOString().replace(/[^0-9]/g,'').slice(0,17)
const download=(blob,entry)=>{
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 a.download=t('白汐市')+'_'+t(entry)+'_'+stamp()+'.png'
 a.href=url;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),25000)
}
function preview(canvas){
 const c=document.createElement('canvas')
 const ratio=Math.min(570/canvas.width,430/canvas.height,1)
 c.width=Math.max(1,Math.round(canvas.width*ratio))
 c.height=Math.max(1,Math.round(canvas.height*ratio))
 const context=c.getContext('2d',{alpha:false})
 context.imageSmoothingQuality='high'
 context.drawImage(canvas,0,0,c.width,c.height)
 return c.toDataURL('image/webp',.88)
}
function raw(canvas){
 return new Promise((ok,fail)=>canvas.toBlob(v=>v?.size?ok(v):fail(Error('没有取得图像')),'image/png'))
}
export function photoMode(game,look,emit,keys){
 const root=document.getElementById('photo'),canvas=look.canvas
 const built=presets
 const opt={actor:true,grid:false,style:0,ratio:0,capturing:false}
 const v=game.camera.view
 let correction=null
 let saved=null,timer=0,serial=0,baseLens=42,quest=false,reportKey=''
 const pictures=[]

 root.className='photo full'
 root.innerHTML=`
  <div class="hudveil"></div>
  <div id="composition" hidden></div>
  <header>
    <div class="strip">${I('frames')}<span>取景</span><small id="pc-loc"></small></div>
    <nav class="toptools">
      <span id="pc-count" class="points" hidden></span>
      <button id="pc-settings" class="p-toggle">${I('options')}<span>镜头</span></button>
      <button id="pc-close" class="back" aria-label="退出拍照 P">${I('back')}<b>返回</b><kbd>Esc</kbd></button>
    </nav>
  </header>
  <div class="focframe"><i></i><i></i><i></i><i></i><div></div><span>${I('plus')}</span></div>
  <div class="lensnotice" id="pc-report" translate="no">${I('check')}<strong></strong><span></span></div>
  <nav class="subjects" id="pc-landmarks" hidden translate="no"></nav>
  <div class="lenscontrols">
    <button class="photoSide" id="pc-grid" aria-label="辅助网格">${I('grid')}</button>
    <button class="shutter" id="pc-take" aria-label="拍摄"><i></i></button>
    <button class="photoSide" id="pc-album" aria-label="漫游相册">${I('photo')}</button>
    <div><span id="pc-label">拍摄</span><kbd>E</kbd></div>
  </div>
  <div class="focal">${[1,1.25,1.6].map(v=>`<button data-focal="${v}">${v}×</button>`).join('')}</div>
  <nav class="pc-extra">
    ${b('crop',focus,'切换画幅',label('原幅'))}
    ${b('person',human,'显示或隐藏青岚')}
    ${b('time','M16.25 12a4.25 4.25 0 1 1-8.5 0a4.25 4.25 0 1 1 8.5 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12l1 1M5 19l1-1M18 6l1-1','切换时间')}
    <button id="pc-save" title="保存 PNG · Enter" aria-label="保存原片">${I('save')}<b>PNG</b><kbd>Enter</kbd></button>
  </nav>
  <div class="p-toast" role="status" hidden></div>
  <article class="p-hint">拖动旋转　滚轮拉近　H 隐藏　Enter 保存</article>
  <section class="p-panel">
   <div><strong>镜头调整</strong><button id="pc-default">重置</button></div>
   <div class="p-presets">${['人像','全身','风景'].map((x,i)=>'<button data-pose="'+i+'">'+x+'</button>').join('')}</div>
   ${built.map(([key,title,min,max,step,value])=>'<label for="shot-'+key+'"><b>'+title+'</b><output></output><input type="range" min="'+min+'" max="'+max+'" value="'+value+'" step="'+step+'" id="shot-'+key+'"></label>').join('')}
   <div class="p-film">${stocks.map((x,i)=>'<button data-film="'+i+'"><i></i>'+x+'</button>').join('')}</div>
  </section>

 `

 const $=q=>root.querySelector(q),get=k=>$('#pc-'+k)
 const panel=$('.p-panel'),toast=$('.p-toast'),grid=$('#composition')
 const isCompact=()=>innerWidth<875||innerHeight<635
 const view=()=>v.photoKit
 function button(key,fn){
    get(key).onclick=e=>{e.currentTarget.blur();if(!opt.capturing)fn(e)}
 }
 function status(text,delay=2515){
    writeText(toast,text);toast.hidden=false;clearTimeout(timer)
    timer=setTimeout(()=>toast.hidden=true,delay)
 }
 function apply(){
   for(const [key,,,,,,print] of built){
     const slider=$('#shot-'+key)
     slider.value=opt[key];writeText(slider.previousElementSibling,print(opt[key]))
     slider.style.setProperty('--range',100*(opt[key]-Number(slider.min))/(Number(slider.max)-Number(slider.min))+'%')
   }
   for(const q of root.querySelectorAll('[data-film]'))q.classList.toggle('chosen',+q.dataset.film===opt.style)
   get('person').setAttribute('aria-pressed',String(opt.actor))
   get('grid').setAttribute('aria-pressed',String(opt.grid))
   get('settings').setAttribute('aria-pressed',String(!panel.hidden))
   writeText(get('crop').querySelector('span'),ratios[opt.ratio][0])
   grid.hidden=!opt.grid
   root.classList.toggle('dialsOpen',!panel.hidden)
   get('grid').classList.toggle('isOn',opt.grid)
   for(const q of root.querySelectorAll('[data-focal]')){
     const on=Math.abs(+q.dataset.focal-baseLens/opt.fov)<.019
     q.classList.toggle('pickZoom',on)
     q.setAttribute('aria-pressed',String(on))
   }
 }
 for(const [key] of built){
    const q=$('#shot-'+key)
    q.oninput=()=>{if(!opt.capturing){opt[key]=Number(q.value);apply()}}
    q.onchange=()=>q.blur()
 }
 for(const film of root.querySelectorAll('[data-film]'))film.onclick=()=>{
   if(opt.capturing)return
   opt.style=Number(film.dataset.film);apply()
 }
 for(const preset of root.querySelectorAll('[data-pose]'))preset.onclick=()=>{
   if(opt.capturing)return
   const i=+preset.dataset.pose
   Object.assign(opt,{rise:[.238,-.243,.071][i],offset:0,roll:0,blur:[87,37,0][i],focus:0,
     actor:i!==2,fov:[30,46,59][i],light:0})
   if(i===0)v.yaw=game.a.yaw+Math.PI-.062
   if(i===2)v.yaw=saved.yaw
   v.pitch=[.044,.084,.011][i]
   v.length=v.actual=[1.796,3.564,5.631][i]
   apply()
 }
 function dimensions(){
   const ratio=ratios[opt.ratio][1]||innerWidth/innerHeight
   let x=Math.min(innerWidth,innerHeight*ratio),y=x/ratio
   return {w:Math.round(x),h:Math.round(y),ratio}
 }
 function size(){
   if(!saved||opt.capturing)return
   const {w,h}=dimensions()
   for(const elem of [canvas,grid])Object.assign(elem.style,{width:w+'px',height:h+'px',top:Math.floor((innerHeight-h)*.5)+'px',left:Math.floor((innerWidth-w)*.5)+'px'})
   look.resize(w,h)
 }
 function reset(){
   for(const [key,,,,,value] of presets)opt[key]=value
   Object.assign(opt,{grid:false,actor:true,ratio:0,style:0})
   baseLens=42;Object.assign(v,saved)
   v.photoKit=opt
   size();apply()
 }

 function subjectButtons(){
   const c=g.jobs.model.campaign
   quest=c.stage?.id==='shoot'
   const box=get('landmarks')
   box.hidden=get('count').hidden=!quest
   get('take').disabled=false
   reportKey=''
   if(quest){
      get('count').textContent=Object.keys(c.run.counts).length+' / 3'
      box.innerHTML=subjects.map((id,k)=>{
        const done=c.run.metrics['shot.'+id]!=null
        const name=locations[id].name[+!g.pref.language.startsWith('zh')].split(' · ').pop()
        return `<button class="target" data-subject="${id}" ${done?'disabled':''}><img alt="" src="${done?c.album[id]:img[['fair','tower','wheel'][k]]}">${done?I('check'):`<em>0${k+1}</em>`}<span>${name}</span></button>`
      }).join('')
      for(const b of box.querySelectorAll('button'))b.onclick=()=>{
        if(!g.available())return
        const id=b.dataset.subject
        g.jobs.model.nav.select(id)
        if(g.jobs.model.nav.check(id,game.a))compose(locations[id].aim)
        else {emit('close');g.ui.note(word('已追踪 · ','Tracking · ')+locations[id].name[+!g.pref.language.startsWith('zh')])}
      }
   }else box.replaceChildren()
   setReport('',word('自由取景','Free camera'),false,false)
 }
 function setReport(id,text,invalid,storing){
    const signature=[id,text,invalid,storing].join()
    if(reportKey===signature)return
    reportKey=signature
    const report=get('report')
    root.classList.toggle('bad',!!invalid)
    report.querySelector('strong').textContent=locations[id]?locations[id].name[+!g.pref.language.startsWith('zh')].split(' · ').pop():t(game.location)
    report.querySelector('span').textContent=text
    report.querySelector('svg').outerHTML=I(invalid?'info':'check')
    for(const b of get('landmarks').querySelectorAll('button'))b.classList.toggle('selected',b.dataset.subject===id)
    correction=invalid&&id&&g.jobs.model.nav.check(id,game.a)?id:null
    get('take').disabled=!!storing||!!invalid&&!correction
    get('label').textContent=storing?word('正在收录','Saving'):correction?word('恢复构图','Reframe'):quest?word('拍摄并收录','Submit'):word('拍摄','Capture')
    get('take').ariaLabel=get('take').title=get('label').textContent
 }
 function reframe(){
    if(!correction||!saved||!quest||opt.capturing)return false
    g.jobs.model.issue=null
    compose(locations[correction].aim)
    correction=null
    reportKey=''
    return true
 }
 function stash(){
    return {photo:{...opt},baseLens,view:{yaw:v.yaw,pitch:v.pitch,actual:v.actual,length:v.length,profile:v.profile},hidden:panel.hidden}
 }
 function restore(snap){
   if(!saved||!snap)return
   Object.assign(opt,snap.photo,{capturing:false})
   Object.assign(v,snap.view)
   baseLens=snap.baseLens
   panel.hidden=snap.hidden
   size();apply()
 }

 function show(){
   if(saved)return
   saved={yaw:v.yaw,pitch:v.pitch,actual:v.actual,length:v.length,profile:v.profile}
   keys.clear()
   panel.hidden=true;root.hidden=false
   subjectButtons()
   document.body.classList.add('snapshot')
   writeText(get('loc'),game.location)
   reset()
 }
 function compose({x,y,z,fov=54,arm=1.35}){
   if(!saved)return
   Object.assign(opt,{rise:0,offset:0,roll:0,blur:0,focus:0,actor:false,fov,light:0,ratio:0,style:0})
   const a=game.a
   baseLens=fov
   v.yaw=Math.atan2(x-a.x,z-a.z)
   v.pitch=Math.atan2(a.y+1.33-y,Math.hypot(x-a.x,z-a.z))
   v.length=v.actual=arm
   panel.hidden=true
   size();apply()
 }
 function portrait(){
    if(!saved)return
    Object.assign(opt,{rise:.036,offset:.011,roll:0,blur:53,focus:0,actor:true,fov:31,light:-.21,ratio:2,style:1})
    baseLens=31
    v.yaw=game.a.yaw+Math.PI-.123
    v.pitch=.064;v.length=v.actual=2.069
    panel.hidden=true
    size();apply()
 }
 function hide(){
   if(!saved||opt.capturing)return
   keys.clear();Object.assign(v,saved);v.photoKit=null
   look.cam.userData.lens=null
   saved=null
   document.body.classList.remove('snapshot')
   canvas.style.removeProperty('top');canvas.style.removeProperty('left')
   canvas.style.removeProperty('width');canvas.style.removeProperty('height')
   toast.hidden=true;root.hidden=true
   look.resize(innerWidth,innerHeight)
 }
 async function take(exportPng=true){
    if(!saved||opt.capturing)return
    opt.capturing=true;root.classList.add('busy');keys.clear()
    status('正在生成原片…',25000)
    const {ratio}=dimensions()
    const pixels=3686400
    const w=2*Math.floor(Math.min(2880,Math.sqrt(pixels*ratio),2880*ratio)/2)
    const h=2*Math.round(w/(ratio*2))
    try{
      const d=look.native.device
      await d.queue.onSubmittedWorkDone()
      look.resize(w,h,true)
      for(let i=0;i<10;i++){
         game.draw(1/60,true)
         if(i%3===2)await d.queue.onSubmittedWorkDone()
      }
      // Read the same submitted frame before the swapchain is presented.
      // Copy the small album preview before presentation. Opening the shelf should
      // never decode a whole wall of full-size PNGs on a mobile device.
      let thumb
      try{thumb=preview(canvas)}catch{ /* Use the PNG itself if 2D thumbnailing is unavailable. */ }
      const png=await raw(canvas)
      if(look.native.errors.length)throw Error(look.native.errors[0])
      // Keep a bounded session album. PNG capture and the download share one WebGPU readback.
      const snapshot={thumb,url:URL.createObjectURL(png),src:'capture-session-'+(++serial),zh:game.location,en:t(game.location),format:'png'}
      pictures.unshift(snapshot)
      if(pictures.length>20)URL.revokeObjectURL(pictures.pop().url)
      if(exportPng)download(png,game.location)
      status(exportPng?'已导出 PNG　'+w+' × '+h:'已收录到相册')
    }catch(e){status('保存失败　'+(e?.message||e),5000)}
    finally{
      opt.capturing=false;root.classList.remove('busy');size();keys.clear()
      game.draw(1/60,true)
    }
 }
 button('default',reset);button('close',()=>emit('close'))
 button('person',()=>{opt.actor=!opt.actor;apply()})
 button('grid',()=>{opt.grid=!opt.grid;apply()})
 button('time',()=>emit('time'))
 button('crop',()=>{opt.ratio=(opt.ratio+1)%ratios.length;size();apply()})
 button('settings',()=>{panel.hidden=!panel.hidden;apply()})

 button('save',()=>take(true))
 button('take',()=>{if(g.available())emit('use')})
 button('album',()=>emit('album'))
 for(const z of root.querySelectorAll('[data-focal]'))z.onclick=()=>{
    if(opt.capturing)return
    opt.fov=Math.max(17,Math.min(75,Math.round(2*baseLens/+z.dataset.focal)*.5));apply()
 }


 return {show,hide,take,compose,size,view,portrait,pictures,stash,restore,setReport,reframe,get busy(){return opt.capturing}}
}
