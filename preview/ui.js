import {assetCatalog,street} from '../assets/index.js'

// Descriptive labels only. The set of selectable entries always comes from the
// public registry, never a second copy of the game's asset list.
const groups={fleet:'载具',character:'角色',street:'街区',foliage:'植被',surface:'材质'}
const labels={
 'resident.commuter':'城市通勤者','resident.clerk':'商店店员','resident.courier':'配送员','resident.passenger':'乘客',
 'motion.day':'日常步态','motion.rush':'赶路步态','motion.carry':'负重步态','motion.stroll':'漫步步态','motion.jog':'慢跑步态',
 pilot:'主角骨骼与动作',trainer:'运动鞋',
 storefront:'临街店面',window:'橱窗陈列',lightbox:'海报灯箱',menu:'折叠菜单牌',shelf:'书架',bookTable:'新书展台',
 plush:'玩偶兔',bottle:'玻璃饮料瓶',pastry:'烘焙甜点',vase:'陶瓷花瓶',flowerBox:'木质花箱',bench:'街边长椅',
 bin:'分类垃圾箱',hydrant:'消防栓',bikeSign:'单车停放牌',bollard:'反光路桩',guardRail:'交叉护栏',fence:'花纹围栏',
 treeGrill:'树池格栅',pole:'配电杆',signal:'交通信号灯',lamp:'街灯',vending:'饮料贩卖机'
}
const kinds={
 road:'道路交通',marine:'水上交通',transform:'变形载具',character:'市民',wardrobe:'服装',footwear:'鞋履',motion:'动作',
 architecture:'建筑立面',retail:'商业陈列',stock:'商品',street:'街头设施',tree:'乔木',bed:'灌木与草本',surface:'表面材质'
}
const shopNames={
 books:['书店','晴空书屋','SKY BOOKS'],apparel:['服饰','云线衣橱','SILK LINE'],ice:['冰室','白桃冰室','ICE HOUSE'],soda:['汽水铺','橙子汽水','SODA'],
 records:['唱片店','海岸唱片','SOUND BAY'],bakery:['面包坊','晨光烘焙','SUN OVEN'],crepe:['可丽饼','蜜糖可丽','CRÊPE'],games:['电玩厅','星际电玩','STAR ARCADE'],
 toy:['玩具店','积木工场','TOY BOX'],craft:['手作店','手作商店','LAB'],screen:['影院','海风影院','MOVIES'],hotel:['旅馆','海岸旅馆','BAY HOTEL'],
 photo:['照相馆','光影写真','CAMERA'],garden:['花房','草木花房','FLORA'],parcel:['驿站','快运驿站','EXPRESS'],pigments:['画材店','青色画材','PIGMENT'],
 theatre:['剧场','城中剧场','LIVE'],optics:['眼镜店','晴光眼镜','OPTICS'],candy:['糖果店','星光糖果','SUGAR']
}
const windowNames={stock:'货架',cabinets:'街机',crane:'抓娃娃机',runway:'服装陈列',tram:'模型列车',bellCart:'行李推车',lounge:'休息区',prints:'印刷品',stage:'展示台',bags:'皮具',locker:'储物柜',studio:'工作室',greenhouse:'温室',recordDeck:'唱机',boxoffice:'售票处',curtain:'舞台幕布',bread:'面包柜',sundae:'甜品柜',serve:'饮品吧台',posters:'海报墙'}
const paths={
 fleet:'M3 10l2-5a2 2 0 012-1h10a2 2 0 012 1l2 5M4 10h16a2 2 0 012 2v5H2v-5a2 2 0 012-2ZM5 17v3m14-3v3M5 13h2m10 0h2',
 character:'M16 7a4 4 0 11-8 0 4 4 0 018 0ZM4 21v-2a6 6 0 016-6h4a6 6 0 016 6v2H4Z',
 street:'M2 21h20M4 21V6l9-3v18m0-12h7v12M7.5 9H9m-1.5 4H9m-1.5 4H9m7-4h1m-1 4h1',
 foliage:'M4.5 18.5C.8 5.3 12 6 20.5 3.5 21.5 15 15.7 22 4.5 18.5ZM3 21l12-12M9 15l.2-4M9 15l5-.3',
 surface:'M2.5 7 12 2l9.5 5-9.5 5L2.5 7ZM2.5 12l9.5 5 9.5-5m-19 5 9.5 5 9.5-5',
 search:'M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0Zm-2 4.5 6 6',
 prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',close:'M6 6l12 12M6 18 18 6',
 copy:'M8 8h12v13H8zM4 16H3V3h12v1',code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 reset:'M4 11a8 8 0 118 9 8 8 0 01-7-4M4 4v7h7',spin:'M16 12 12 9v6l4-3ZM3 12a9 9 0 101.1-4.3M3 3v5h5',
 pause:'M21 12a9 9 0 11-18 0 9 9 0 0118 0ZM10 9v6m4-6v6',
 drag:'M3 12h18m-3-3 3 3-3 3M6 9l-3 3 3 3m6-12v18m-3-3 3 3 3-3M9 6l3-3 3 3',
 wheel:'M5 10.5C5 5 7.5 2 12 2s7 3 7 8.5v3C19 19 16.5 22 12 22s-7-3-7-8.5v-3ZM12 6v4',
 catalog:'M4 5h16M4 12h16M4 19h16',tick:'m5 13 4 4L19 7',
 shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-4m4-4c1-2 2-4 4-4h3m-3-3 3 3-3 3',
 tri:'M12 4 2 20h20L12 4Z',dot:'M9 5h6l5 5v5l-5 5H9l-5-5v-5L9 5ZM12 12v1',
 draws:'M3 7l9-4 9 4v10l-9 4-9-4V7Zm0 0 9 5 9-5m-9 5v9',
 clock:'M21 12a9 9 0 11-18 0 9 9 0 0118 0Zm-9-5v5l4 2',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',contract:'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const two=n=>String(n).padStart(2,'0')
const hex=t=>'#'+t.toString(16).padStart(6,'0')
const name=o=>o.name||o.label||labels[o.id]||(o.category==='wardrobe'?o.usage:o.id)
const entries=Object.keys(groups).flatMap(g=>assetCatalog.filter(o=>o.family===g))
const byKey=new Map(entries.map(t=>[t.key,t]))
const familySize=g=>entries.filter(t=>t.family===g).length
const clothRequired=o=>o.requiresTemplate
const tints=[0xf54828,0x1b9d96,0xffbd45,0x314669,0xe9e6db,0x282b31]
// Highlight only the current factory finish until a custom swatch is chosen.
const paints={
 coupe:[0x1b9d96,0xf54828],suv:[0xc5ae86,0x5d866e,0x637083,0xd3d7c9],
 mini:[0xffbd45,0xdf5e72,0x36acb9,0xa6be59],scooter:[0x148e90],
 hatch:[0xfd5424,0x2bb2ad,0xf5efe0,0x7395c7,0xde5468,0xa3c76a,0x333f59,0xdb9864],
 van:[0xa0c1ca,0xf5ecda,0xf5ecda],taxi:[0xffb124],tram:[0x117f78],
 bus:[0x1457a3,0x1165ad,0x185385,0x2074ae],trike:[0xca542e,0x128473],
 ebike:[0xffb128,0x00b686],yacht:[0x116464,0x164866],ferry:[0x244568,0x09777e],dock:[0x257176]
}
const factoryColor=(o,p)=>paints[o.id][p.seed%paints[o.id].length]
const motionNames={day:'日常',rush:'赶路',carry:'负重',stroll:'散步',jog:'慢跑'}
function defaults(o){
 const {id,family:g}=o
 if(g==='character'){
   if(clothRequired(o))return {...o.parameters}
   if(id==='trainer')return {side:'left',scale:1}
   return o.category==='motion'?{seed:1,lod:0}:{seed:1,lod:0,style:'day'}
 }
 if(g==='fleet')return id==='transform'?{mode:0}:{seed:1}
 if(g==='foliage')return o.category==='tree'?{seed:1,lod:0,size:1,pit:false}:{seed:4,lod:0,length:2.17,mulch:true}
 if(g==='surface')return {color:o.tint,roughness:o.roughness,metalness:o.metalness}
 const shop={trade:'bakery',name:'晨光烘焙',en:'SUN OVEN',palette:[0x1c5c59,0xe9ac57,0xffdeb7,0x85512e]}
 switch(id){
 case 'storefront':return {...shop,width:10.2,entry:0,awning:'stripe',walkIn:false}
 case 'window':return {...shop,show:'bread',bayWidth:2.65,seed:1}
 case 'lightbox':return {...shop,frameWidth:1.05,frameHeight:1.72}
 case 'menu':return {...shop,menuWidth:.79}
 case 'shelf':return {seed:35,w:2.5,height:2.45,light:true}
 case 'bookTable':return {seed:1}
 case 'plush':return {tint:0xe5acb8,scale:1}
 case 'bottle':return {tint:0xff882e,scale:1}
 case 'pastry':return {trade:'bakery',index:1,seed:1}
 case 'vase':return {scale:1,seed:1}
 case 'flowerBox':return {seed:1,tint:0x9c5639}
 case 'bench':return {shade:0,interact:true}
 case 'hydrant':return {body:0xe95232}
 case 'bollard':return {stripe:0xffac3b}
 case 'guardRail':return {length:3,paint:0x69949c}
 case 'fence':return {length:2.85,red:false,last:true}
 case 'pole':return {length:16,height:8.45,terminal:true}
 case 'lamp':return {height:5.42,color:0xffd9ad,flag:true}
 case 'vending':return {tint:0x0a9993}
 default:return {}
 }
}
const colorKey=k=>['color','tint','stripe','body','paint'].includes(k)
function example(o,params){
 const load="import { createAsset } from './assets/index.js'\n\n"
 if(clothRequired(o))return load+`export function makePilot(template) {\n  return createAsset('${o.key}', {\n    template,\n    outfit: '${params.outfit}'\n  })\n}`
 const show=(k,v)=>Array.isArray(v)?'['+v.map(i=>'0x'+hex(i).slice(1)).join(', ')+']':colorKey(k)?'0x'+hex(v).slice(1):JSON.stringify(v)
 const args=Object.entries(params).map(([k,v])=>`  ${k}: ${show(k,v)}`)
 const variable=o.family==='surface'?'material':o.id==='trainer'?'geometry':'asset'
 const create=`const ${variable} = createAsset('${o.key}'${args.length?', {\n'+args.join(',\n')+'\n}':''})`
 if(o.family==='fleet'&&o.category==='road'){
   const lines=create.split('\n').map(line=>'  '+line).join('\n')
   return "import { createAsset, prepareGeometry } from './assets/index.js'\n"+
     "import stream from '@arcforge2/wasm/kernels/stream.wasm'\n\n"+
     `export async function mountVehicle(scene) {\n  await prepareGeometry(stream)\n${lines}\n  scene.add(asset.root)\n  return asset\n}`
 }
 return load+create+(variable==='asset'?'\nscene.add(asset.root)':'')
}
const fieldLabels={seed:'种子',color:'颜色',body:'主体色',tint:'主题色',stripe:'反光条',paint:'漆面色',palette:'门面配色',side:'脚型',scale:'缩放',size:'尺寸',length:'长度',height:'高度',entry:'门口偏移',width:'店面宽度',frameHeight:'灯箱高度',frameWidth:'灯箱宽度',menuWidth:'板面宽度',w:'书架宽度',bayWidth:'橱窗宽度',roughness:'粗糙度',metalness:'金属度',lod:'模型精度',walkIn:'开放入口',awning:'雨篷',trade:'业态',name:'店名',en:'英文名',light:'层板灯',show:'陈列',shade:'木色',interact:'座位挂点',red:'警示漆',last:'末端立柱',terminal:'终端电杆',flag:'挂旗',mode:'形态',style:'步态',pit:'树池投影',mulch:'覆盖土',index:'品种',outfit:'服装'}
const options={side:{left:'左脚',right:'右脚'},style:motionNames,lod:['近景','中景','远景'],mode:['摩托','水上艇','飞翼'],awning:{stripe:'条纹布篷',sail:'宽幅布篷',beam:'硬质雨篷'},index:['圆面包','可颂','杯子蛋糕'],show:windowNames,shade:['胡桃','红棕','浅木']}
const ranges={scale:[.5,2,.05],size:[.6,1.8,.05],length:[.6,6,.1],width:[6,17,.1],height:[1.25,3.2,.05],entry:[-1.5,1.5,.05],menuWidth:[.55,1.2,.01],bayWidth:[1.8,4,.05],w:[1.3,5,.05],frameWidth:[.68,1.85,.01],frameHeight:[1,2.36,.02],roughness:[0,1,.01],metalness:[0,1,.01]}
const copyName='复制调用代码'
const number=new Intl.NumberFormat('zh-CN')
function rangeFor(o,k){
 if(o.id==='lamp'&&k==='height')return [3,8,.05]
 if(o.id==='pole')return k==='height'?[5,12,.05]:[3,26,.5]
 return ranges[k]
}
function field(o,k,v){
 const label=fieldLabels[k]||k
 const attrs=`data-field="${k}" aria-label="${label}"`
 let input=''
 let choices=options[k]
 if(k==='trade'){
    const names=o.id==='pastry'?['bakery','ice','crepe']:street.uses
    choices=Object.fromEntries(names.map(n=>[n,shopNames[n]?.[0]??n]))
 }
 if(choices){
   input=`<select ${attrs}>${Object.entries(choices).map(([key,title])=>`<option value="${esc(key)}" ${String(v)===key?'selected':''}>${esc(title)}</option>`).join('')}</select>`
 }else if(k==='seed'){
   input=`<div class="u-seed"><input ${attrs} type="number" min="0" step="1" max="999999" value="${v}"><button type="button" data-op="random" aria-label="换个种子" title="换个种子">${icon('shuffle')}</button></div>`
 }else if(colorKey(k)){
   input=`<span class="u-color"><output>${hex(v).toUpperCase()}</output><input ${attrs} type="color" value="${hex(v)}"></span>`
 }else if(k==='palette'){
   input=`<div class="u-palette">${v.map((c,i)=>`<input type="color" data-field="palette" data-index="${i}" aria-label="${['主色','描边','墙面','结构'][i]}" value="${hex(c)}">`).join('')}</div>`
 }else if(typeof v==='boolean'){
   input=`<input ${attrs} type="checkbox" ${v?'checked':''}>`
 }else if(typeof v==='number'){
   const [a,b,inc]=rangeFor(o,k)
   input=`<span class="u-scale"><input ${attrs} type="range" min="${a}" max="${b}" step="${inc}" value="${v}"><output>${v}</output></span>`
 }else input=`<input ${attrs} type="text" value="${esc(v)}" maxlength="${k==='name'?8:21}">`
 return `<div class="u-field"><span>${label}</span>${input}</div>`
}
const logo=`<svg class="u-mark" width="42" height="32" viewBox="0 0 46 34" aria-hidden="true"><path fill="#1c2c3c" d="M0 32 16 2h10L10 32zm16 0L29 8l5 10-7.5 14z"/><path fill="#f15930" d="M30 2h13L37 14zM35 21l6 11H29z"/></svg>`

export function mountUI(){
 const first=byKey.get('fleet.coupe')??entries[0]
 const state={ready:false,spinning:false,key:first.key,params:defaults(first),family:first.family}
 let api,view=[],lastFocus,toastTimer,sliderTimer,selection=0,lastMs=0,lastTotals='',errorVisible=false
 const section=document.createElement('div')
 section.id='af-atlas'
 document.documentElement.lang='zh-CN'
 document.title='ArcForge 2.0 · 资产图鉴'
 section.innerHTML=`
 <header class="u-top">
   <button class="u-menu" data-op="directory" aria-label="打开目录">${icon('catalog')}</button>
   <div class="u-brand">${logo}<strong>ArcForge</strong><span>2.0</span></div>
   <div class="u-product">资产图鉴 <span>独立预览</span></div>
   <div class="u-status"><i></i><span>准备中</span></div>
   <button type="button" data-op="details" aria-controls="u-drawer" aria-expanded="false" class="u-cta">${icon('code')}<span>参数与代码</span></button>
 </header>
 <aside class="u-side" aria-label="资产目录">
   <div class="u-sideTop">
     <div class="u-directoryTitle"><strong>资产目录</strong><small>${entries.length} 件</small><button data-op="dismiss" aria-label="关闭目录">${icon('close')}</button></div>
     <div class="u-search">${icon('search')}<input type="search" id="u-query" placeholder="搜索名称或 ID" autocomplete="off" aria-label="搜索全部资产"><kbd>/</kbd></div>
     <div class="u-families" role="group" aria-label="资产类型">${Object.entries(groups).map(([id,title])=>`<button data-family="${id}" title="${title} · ${familySize(id)} 件">${icon(id)}${title}</button>`).join('')}</div>
   </div>
   <div class="u-listHead"><span></span><small></small></div>
   <div class="u-list" aria-label="搜索结果"></div>
   <div class="u-summary"><i></i><span>${entries.filter(o=>!clothRequired(o)).length} 可预览</span><span>${entries.filter(clothRequired).length} 需模板</span></div>
 </aside>
 <main class="u-view">
   <div class="u-canvas"><canvas id="asset" aria-label="三维资产预览"></canvas></div>
   <div class="u-head">
      <div class="u-heading">
       <div class="u-kicker"><i></i><span></span></div>
       <h1></h1>
       <button class="u-identity" data-op="id" title="复制资产 ID"><span></span>${icon('copy')}</button>
      </div>
      <div class="u-tools">
       <button data-op="spin" aria-pressed="false" title="自动旋转" aria-label="自动旋转">${icon('spin')}<span>自动旋转</span></button>
       <button data-op="reset" aria-label="重置视角" title="重置视角">${icon('reset')}</button>
       <button data-op="focus" aria-label="专注模式" title="专注模式">${icon('expand')}</button>
      </div>
   </div>
   <div class="u-cover" hidden><div></div></div>
   <div class="u-tip" role="status"><span></span>正在准备预览</div>
   <div class="u-bottom">
      <div class="u-quick"></div>
      <div class="u-nav"><button data-op="prev" title="上一件" aria-label="上一件">${icon('prev')}</button><span class="u-counter"></span><button data-op="next" title="下一件" aria-label="下一件"><span>下一件</span>${icon('next')}</button></div>
   </div>
 </main>
 <footer class="u-info">
    <div class="u-stats">${[['tri','三角面'],['dot','顶点'],['draws','绘制'],['clock','生成']].map(([k,v])=>`<span>${icon(k)}<em>${v}</em><b>—</b></span>`).join('')}</div>
    <div class="u-gesture"><span>${icon('drag')} 拖动旋转</span><span>${icon('wheel')} <em>滚轮缩放</em></span></div>
 </footer>
 <div class="u-mask" data-op="dismiss" hidden></div>
 <aside id="u-drawer" role="dialog" aria-label="参数与代码" aria-modal="true" hidden>
   <div class="u-drawerHead"><h2>参数与代码</h2><button data-op="dismiss" aria-label="关闭参数">${icon('close')}</button></div>
   <div class="u-scroll">
     <div class="u-details"></div>
     <div class="u-codeTitle"><strong>调用示例</strong><span>JavaScript</span></div>
     <pre tabindex="0"><code></code></pre>
     <p class="u-reference"></p>
   </div>
   <button class="u-cta u-codeButton" data-op="code">${icon('copy')}${copyName}</button>
 </aside>
 <div class="u-toast" role="status" aria-live="polite" hidden></div>`
 document.body.appendChild(section)
 const $=s=>section.querySelector(s),$$=s=>[...section.querySelectorAll(s)]
 const canvas=$('canvas'),drawer=$('#u-drawer'),query=$('#u-query'),list=$('.u-list'),cover=$('.u-cover'),tip=$('.u-tip'),mask=$('.u-mask'),side=$('.u-side')
 const current=()=>byKey.get(state.key)
 const narrow=()=>matchMedia('(max-width: 800px)').matches
 const controls=$$('.u-stats b')
 function stats({triangles,vertices,draws,ms}={}){
   if(current().requiresTemplate||errorVisible)return
   const signature=[triangles,vertices,draws].join()
   if(signature!==lastTotals){
     for(const [i,n]of [triangles,vertices,draws].entries())controls[i].textContent=Number.isFinite(n)?number.format(n):'—'
     lastTotals=signature
   }
   const now=performance.now()
   if(lastMs===0||now-lastMs>=350){
     controls[3].textContent=Number.isFinite(ms)?ms.toFixed(1)+' ms':'—'
     lastMs=now
   }
 }
 function clearStats(){
   lastTotals='';lastMs=0
   for(const k of controls)k.textContent='—'
 }
 function toast(txt){
   const node=$('.u-toast')
   clearTimeout(toastTimer);node.textContent=txt;node.hidden=false
   toastTimer=setTimeout(()=>node.hidden=true,1900)
 }
 function status(text,mode='ok'){
   $('.u-status span').textContent=text
   $('.u-status').dataset.mode=mode
 }
 function code(){
   $('pre code').textContent=example(current(),state.params)
 }
 function updateControls(){
   const o=current(),key=state.key
   const index=view.indexOf(o)
   $('.u-counter').innerHTML=index<0?'—':`<b>${two(index+1)}</b><span>/</span>${two(view.length)}`
   for(const b of $$('.u-nav button'))b.disabled=!view.length||view.length===1&&index===0
   for(const b of $$('[data-key]')){
     const hit=b.dataset.key===key
     b.setAttribute('aria-current',String(hit))
   }
   for(const b of $$('[data-family]'))b.setAttribute('aria-pressed',String(!query.value&&b.dataset.family===state.family))
   for(const b of $$('.u-tools button:not([data-op="focus"])'))b.disabled=!state.ready||o.requiresTemplate||errorVisible
 }
 function listItems(){
   const input=query.value.trim().toLowerCase()
   const words=input.split(/\s+/)
   view=entries.filter(o=>{
     if(!input)return o.family===state.family
     const text=[o.key,name(o),o.category,groups[o.family],kinds[o.category],o.requiresTemplate?'Q07 模板':''].join(' ').toLowerCase()
     return words.every(word=>text.includes(word))
   })
   $('.u-listHead span').textContent=input?'搜索结果':groups[state.family]+'目录'
   $('.u-listHead small').textContent=view.length+' 件'
   list.innerHTML=view.map((o,i)=>{
      const badge=o.requiresTemplate?'Q07':input?groups[o.family]:o.id.split('.').at(-1)
      const swatch=o.family==='surface'?`<span class="u-mat" style="--chip:${hex(o.tint)}"></span>`:`<small>${two(i+1)}</small>`
      return `<button data-key="${esc(o.key)}" title="${esc(o.key)}">${swatch}<span>${esc(name(o))}</span><em>${esc(badge)}</em></button>`
   }).join('')||`<div class="u-empty">未找到匹配的资产<button data-op="clear">清空搜索</button></div>`
   list.scrollTop=0;updateControls()
 }
 function details(){
   const o=current(),dims=o.dimensions,fields=Object.entries(state.params),q=clothRequired(o)
   const size=dims?`<div class="u-size"><span>长 × 宽 × 高</span><b>${[dims.l,dims.w,dims.h].map(n=>n.toFixed(3)).join(' × ')} m</b></div>`:''
   const info=$('.u-details')
   info.innerHTML=`<strong>${esc(name(o))}</strong><code class="u-id">${esc(o.key)}</code>${size}`+
     (q?`<p>仅提供调用说明。宿主需提供 Q07 兼容的 <b>Skin、body、hand、sculptGloves</b>，并包含足底与手指数据。</p>`:fields.length||o.family==='fleet'&&o.id!=='transform'?
     `<div class="u-paramHead"><strong>生成参数</strong><button data-op="defaults">恢复默认值</button></div>${fields.map(([k,v])=>field(o,k,v)).join('')}${o.family==='fleet'&&o.id!=='transform'&&!('color' in state.params)?field(o,'color',factoryColor(o,state.params)):''}`:
     '<p>此模型采用固定配方，可直接调用。</p>')
   $('.u-reference').textContent=q?'template 由宿主传入，当前单文件未内置角色母版。':
     o.family==='surface'?'返回共享材质，可绑定至模型或试样表面。':o.id==='trainer'?'返回独立的 BufferGeometry，包含鞋底接触数据。':
     o.family==='fleet'&&o.category==='road'?'在场景初始化时调用 await mountVehicle(scene)。细分所用的 Wasm 内核随单文件打包。':
     o.family==='street'&&o.id==='storefront'?'门面朝向局部 +Z，入口偏移从中心沿 +X 量取。单位为米。':'通过项目根目录的公共入口调用。scene 为宿主提供的场景。'
   code()
 }
 function spin(active){
   state.spinning=!!active
   const b=$('[data-op="spin"]')
   const title=active?'暂停旋转':'自动旋转'
   b.setAttribute('aria-pressed',String(active))
   b.title=title;b.setAttribute('aria-label',title)
   b.innerHTML=icon(active?'pause':'spin')+`<span>${title}</span>`
   api?.spin?.(!!active)
 }
 function quick(){
   const el=$('.u-quick'),o=current(),p=state.params
   el.innerHTML=''
   if(clothRequired(o)||errorVisible)return
   if((o.family==='fleet'&&o.id!=='transform')||o.family==='surface'){
      const initial=o.family==='surface'?o.tint:factoryColor(o,p)
      const palette=Array.from(new Set([initial,...tints])).slice(0,6)
      const selected=p.color??initial
      if(!palette.includes(selected))palette[palette.length-1]=selected
      el.innerHTML=`<div class="u-swatches" role="group" aria-label="${o.family==='surface'?'材质颜色':'外观颜色'}">${palette.map(c=>`<button data-paint="${c}" aria-label="颜色 ${hex(c)}" title="${hex(c).toUpperCase()}" aria-pressed="${selected===c}" style="--chip:${hex(c)}"></button>`).join('')}</div>`
   }else if(o.id==='transform'){
      el.innerHTML=`<div class="u-modes">${options.mode.map((m,i)=>`<button data-mode="${i}" aria-pressed="${i===p.mode}">${m}</button>`).join('')}</div>`
   }else if(p.seed!=null){
      el.innerHTML=`<button data-op="random">${icon('shuffle')}<span>种子 ${p.seed}</span></button>`
   }
 }
 function fail(message){
   errorVisible=true
   delete canvas.dataset.asset
   clearStats()
   if(state.spinning)spin(false)
   status('预览不可用','error')
   tip.hidden=true;cover.hidden=false
   cover.firstElementChild.innerHTML=`<b>${state.ready?'生成失败':'无法启用 WebGPU'}</b><p>${esc(message?.message??message??'请使用支持 WebGPU 的浏览器。')}</p><button data-op="details">查看参数与代码</button>`
   updateControls();quick()
 }
 function paint(){
   clearTimeout(sliderTimer)
   const o=current()
   clearStats();errorVisible=false
   if(o.requiresTemplate){
     delete canvas.dataset.asset
     if(state.spinning)spin(false)
     api?.clear?.()
     tip.hidden=true;cover.hidden=false
     cover.firstElementChild.innerHTML=`<div class="u-q07">Q07</div><b>需要兼容的角色母版</b><p>该配方需要宿主提供骨骼、体型与手部模板。本页仅展示接入方法。</p><button data-op="details">${icon('code')} 查看调用示例</button>`
     status('模板说明','doc')
   }else if(state.ready){
     tip.hidden=true;cover.hidden=true
     status('WebGPU')
     try{
       const sig=++selection
       const result=api.select(o.key,{...state.params})
       result?.catch?.(e=>{if(selection===sig)fail(e)})
     }catch(e){fail(e)}
   }else if(state.error){
     fail(state.error)
   }
   updateControls();quick()
 }
 function pick(o,scroll=false){
   if(!o)return
   state.key=o.key;state.params=defaults(o);state.family=o.family
   $('.u-kicker span').textContent=groups[o.family]+'  /  '+(o.requiresTemplate?'Q07 模板':kinds[o.category]||kinds[o.family]||o.family)
   $('h1').textContent=name(o)
   $('.u-identity span').textContent=o.key
   canvas.setAttribute('aria-label',name(o)+' · 三维预览')
   details();paint()
   if(scroll)list.querySelector('[aria-current="true"]')?.scrollIntoView({block:'nearest'})
 }
 function next(direction){
   const i=view.indexOf(current()),n=view.length
   if(n)pick(view[i<0?(direction>0?0:n-1):(i+n+direction)%n],true)
 }
 function setDetails(mode){
   const isDrawer=mode==='details',isMenu=mode==='directory'&&narrow()
   const modal=isMenu||(isDrawer&&narrow())
   if(mode&&drawer.hidden&&mask.hidden)lastFocus=document.activeElement
   drawer.hidden=!isDrawer
   mask.hidden=!modal
   drawer.setAttribute('aria-modal',String(modal))
   section.classList.toggle('u-drawerOpen',isDrawer)
   section.classList.toggle('u-sideOpen',isMenu)
   const toggle=$('.u-top [data-op="details"]')
   toggle.setAttribute('aria-expanded',String(isDrawer))
   toggle.innerHTML=isDrawer&&!narrow()?icon('catalog')+'<span>返回目录</span>':icon('code')+'<span>参数与代码</span>'
   side.inert=isDrawer||narrow()&&!isMenu
   for(const el of [$('.u-top'),$('.u-view'),$('.u-info')])el.inert=modal
   if(isDrawer){$('.u-scroll').scrollTop=0;$('#u-drawer [data-op="dismiss"]').focus({preventScroll:true})}
   else if(isMenu){query.focus();query.select()}
   else if(lastFocus?.isConnected){lastFocus.focus({preventScroll:true});lastFocus=null}
 }
 function focusMode(on){
   section.classList.toggle('u-focus',on)
   const btn=$('[data-op="focus"]')
   btn.innerHTML=icon(on?'contract':'expand');btn.title=on?'退出专注':'专注模式';btn.setAttribute('aria-label',btn.title)
   window.dispatchEvent(new Event('resize'))
 }
 async function copy(value,kind){
   try{
     await navigator.clipboard.writeText(value)
   }catch{
     const temporary=document.createElement('textarea')
     temporary.value=value;temporary.className='u-temp'
     ;(drawer.hidden?section:drawer).append(temporary)
     const active=document.activeElement
     temporary.select()
     let success=false
     try{success=document.execCommand('copy')}catch{}
     temporary.remove();active?.focus({preventScroll:true})
     if(!success){
       if(drawer.hidden)setDetails('details')
       const range=document.createRange()
       range.selectNodeContents($(kind==='ID'?'.u-id':'pre code'))
       window.getSelection().removeAllRanges();window.getSelection().addRange(range)
       return toast('内容已选中，可手动复制')
     }
   }
   toast(kind+' 已复制')
 }
 function change(k,v){
   const params=state.params
   params[k]=v
   if(k==='trade'&&current().id!=='pastry'){
     const [,title,en]=shopNames[v]
     params.name=title;params.en=en
     if('show' in params)params.show=({bakery:'bread',records:'recordDeck',apparel:'runway',ice:'sundae',games:'cabinets',craft:'studio',toy:'tram',photo:'prints',garden:'greenhouse',theatre:'curtain',screen:'boxoffice',hotel:'lounge',soda:'serve',parcel:'locker'})[v]??'stock'
   }
   details();paint()
 }
 function adjust(input){
    const k=input.dataset.field,old=state.params[k]
    let val=input.value
    if(k==='palette'){
       const colors=old.slice();colors[+input.dataset.index]=parseInt(val.slice(1),16);val=colors
    }else if(colorKey(k))val=parseInt(val.slice(1),16)
    else if(input.type==='checkbox')val=input.checked
    else if(typeof old==='number')val=input.type==='number'?Math.max(0,Math.min(999999,Math.round(+val))):+val
    else if(input.type==='text')val=val.trim()||old
    if(k==='trade')return change(k,val)
    if(k==='seed'||input.type==='text')input.value=val
    if(input.type==='range'||input.type==='color'&&k!=='palette')input.parentElement.querySelector('output').textContent=colorKey(k)?hex(val).toUpperCase():val
    if(old===val&&input.type!=='range')return
    state.params[k]=val
    if(k==='seed'&&current().family==='fleet'&&state.params.color==null){
       const tint=hex(factoryColor(current(),state.params))
       $('.u-color input').value=tint
       $('.u-color output').textContent=tint.toUpperCase()
    }
    code()
    clearTimeout(sliderTimer)
    if(input.type==='range')sliderTimer=setTimeout(paint,130)
    else paint()
 }
 query.addEventListener('input',listItems)
 drawer.addEventListener('change',e=>{if(e.target.dataset.field)adjust(e.target)})
 drawer.addEventListener('input',e=>{if(e.target.type==='range')adjust(e.target)})
 section.addEventListener('click',e=>{
   const b=e.target.closest('button,[data-op]')
   if(!b||b.disabled)return
   const {op,family,key,paint:chip,mode}=b.dataset
   if(key){
     if(!mask.hidden)setDetails(null)
     if(key!==state.key)pick(byKey.get(key))
     return
   }
   if(family){
      const same=state.family===family&&!query.value
      state.family=family;query.value='';listItems()
      if(!same&&!narrow())pick(view[0])
      return
   }
   if(chip)return change('color',+chip)
   if(mode!=null)return change('mode',+mode)
   switch(op){
   case 'prev':next(-1);break
   case 'next':next(1);break
   case 'spin':spin(!state.spinning);break
   case 'reset':if(state.spinning)spin(false);api?.reset?.();break
   case 'code':copy(example(current(),state.params),'调用代码');break
   case 'id':copy(state.key,'ID');break
   case 'details':case 'directory':setDetails(op==='details'&&!drawer.hidden&&b.closest('.u-top')?null:op);break
   case 'dismiss':setDetails(null);break
   case 'focus':focusMode(!section.classList.contains('u-focus'));break
   case 'clear':query.value='';listItems();query.focus();break
   case 'random':change('seed',((Number(state.params.seed)||0)+1)%1000000);break
   case 'defaults':pick(current());break
   }
 })
 document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='Escape'){
      if(e.target===query&&query.value){e.preventDefault();query.value='';listItems()}
      else if(!mask.hidden||!drawer.hidden)setDetails(null)
      else if(section.classList.contains('u-focus'))focusMode(false)
      else if(e.target===query)query.blur()
      return
    }
    if(e.target===query&&e.key==='Enter'&&view.length){
      if(!mask.hidden)setDetails(null)
      query.blur();pick(view[0],true);return
    }
    if(e.target.matches('input,select,textarea')||!mask.hidden)return
    if(e.key==='/'){
       e.preventDefault()
       if(section.classList.contains('u-focus'))focusMode(false)
       if(!drawer.hidden)setDetails(null)
       if(narrow())setDetails('directory')
       else{query.focus();query.select()}
    }else if(['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(e.key)){
       e.preventDefault();if(!e.repeat)next(['ArrowDown','ArrowRight'].includes(e.key)?1:-1)
    }
 })
 matchMedia('(max-width: 800px)').addEventListener('change',()=>setDetails(drawer.hidden?null:'details'))
 function bind(controller){
    api=controller
    state.ready=true;state.error=''
    pick(current())
 }
 listItems();pick(first);setDetails(null)
 return {canvas,bind,state,stats,fail(message){if(!state.ready)state.error=message?.message??String(message);fail(message)}}
}
