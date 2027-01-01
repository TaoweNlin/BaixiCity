import {mapLabel} from './locale/map-label.js'
import {english,t,writeText} from './locale/index.js'
import {paintGround,arrow,pathInk} from './cartography.js'
import {icon,pinIcon} from './guide-icons.js'
import {clamp} from '@arcforge2/core'
import {travelType} from './itinerary.js'
import {neighborhood} from '../world/atlas.js'
import {extent as bounds} from '../metro/region.js'
import {primary} from '../estuary/places.js'
import {districts,beyond} from '../estuary/route.js'
import {enabled} from '../estuary/plan.js'
import {I} from './hour/icons.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const meters=x=>x<1000?Math.ceil(x)+' m':(x/1000).toFixed(2)+' km'
const chip=(name,label)=>'<button type="button" id="atlas-'+name+'" aria-label="'+label+'" title="'+label+'">'+icon(name)+'</button>'
const tone={fountain:'#73e4ff',trail:'#b0cf70',cycle:'#f29067',car:'#ffb550',shop:'#ff876b',street:'#87d6d3',drink:'#ffbc46',clock:'#9cb9fa',flower:'#ffb7d4',wheel:'#bae7a3',bus:'#6ae8c5',food:'#ffb666',sea:'#80dcff',rail:'#9fcbff',tree:'#9edf9e',marker:'#ffd669',music:'#cba2ff'}
const pathLabel=(q)=>q.short||q.title||q.label||'标记点'
const card=q=>'<span class="chartIcon" style="--c:'+(tone[q.kind]||tone.marker)+'">'+icon(q.kind||'marker')+'</span>'
const stamp=(g,x,z,yaw,size,color)=>{
 const c=Math.cos(yaw),s=Math.sin(yaw)
 g.beginPath();g.moveTo(x-size*c,z-size*s)
 g.lineTo(x+size*c,z+size*s);g.strokeStyle=color;g.lineWidth=2.8;g.stroke()
}
const provinces=[
 [-2710,-2771,'天 汉 新 区','TIANHAN'],[-1714,-1278,'水 镜 湾','MIRROR BAY'],[-2045,405,'西 湾 长 滩','WEST BEACH'],
 [-643,-2713,'西 岭','WEST RIDGE'],[80,-145,'霓 湾 · 东 屿','EAST ISLE'],[548,-2450,'极 昼 新 城','POLARIS'],
 [1460,-1383,'云 汐 金 融 城','CLOUD DISTRICT'],[3200,-3066,'东 岭','EAST RIDGE'],[1901,712,'星 港 半 岛','STARPORT'],
 [3444,-1418,'镜 帆 湾','MIRROR SAIL'],[3977,542,'群 岛 新 港','PEARL DOCKS'],[307,-4482,'千 峰 岭','THOUSAND PEAKS']
]
const legend=enabled?districts:[
 [0,-89,'霓 湾','NIWAN'],[413,-83,'杏 花 里','XINGHUA LANE'],[396,-191,'东 屿','EAST ISLE'],
 [-305,-68,'松 岬','PINE CAPE'],[99,145,'白　汐　湾','BAIXI BAY'],[495,94,'灯 台 海 岸','BEACON COAST'],
 [153,-341,'云　渡　川','YUNDU RIVER'],[238,-536,'白 鹭 北 岸','HERON BANK'],[681,-727,'上 庭','UPLANDS'],
 [-535,-818,'浅 坂','ASAKA'],[-337,-576,'月 帆','CRESCENT'],[796,-72,'旧 港','OLD PORT'],
 [530,-394,'洄 湾','ESTUARY'],[-104,-872,'云 岭','CLOUD RIDGE'],[-642,-119,'白 帆 海 岸','SAIL COAST']
]
const buckets=[['all','全部'],['sky','登高'],['city','城区'],['bay','滨水'],['hill','山野'],['transit','交通']]
function classify(p){
 if(p.zone)return p.zone
 if(p.z< -680||p.x< -275&&p.z< -120)return 'hill'
 if(p.kind==='car'||p.kind==='rail'||p.kind==='cycle'||p.kind==='bus'||p.id?.includes('Dock'))return 'transit'
 if(p.z>52||p.z>-430&&p.z<-273||p.kind==='sea')return 'bay'
 return 'city'
}
const labelMode=mode=>mode==='drive'?'驾车':mode==='ride'?'骑行':'步行'
export function guideSheet(host,emit,marker,report,ways){
 const wrap=document.createElement('section')
 wrap.id='atlas';wrap.className='full mapview';wrap.hidden=true
 wrap.innerHTML=`
 <canvas id="streets" aria-label="全市导览图，滚轮缩放，拖动浏览，点击标记"></canvas>
 <svg id="atlas-flow" aria-hidden="true"><path fill="none"/></svg><div class="atlasShading"></div>
 <header class="atlasHead">
   <div class="strip">${I('map')}<span>城市地图</span><small>BAIXI / MAP</small></div>
   <nav>${enabled?'<button id="guide-inlet" aria-label="查看双湾七区精选地点" aria-pressed="false">'+icon('street',18)+'<span>七区精选</span></button>':''}<button id="guide-all" aria-label="查看全域">${icon('expand',18)}<span>全域</span></button><button id="guide-center" aria-label="定位">${icon('compass',19)}<span>定位</span></button><button id="atlas-close" class="back">${I('back')}<b>返回</b><kbd>Esc</kbd></button></nav>
 </header>
 <aside id="guide-index">
  <div id="guide-tab"><strong>地点</strong><span></span>${chip('list','收起地点列表')}</div>
  <div id="atlas-kinds">${buckets.map(([kind,label])=>'<button data-zone="'+kind+'">'+label+'</button>').join('')}</div>
  <div id="points"></div>
  <button class="chartClear" id="guide-clear">${icon('x',14)}清除标记</button>
 </aside>
 <div class="atlasTools">${chip('zoomIn','放大')}${chip('zoomOut','缩小')}</div>
 <div id="atlas-scale"><i></i><span></span></div>
 <footer id="guide-card" class="mapinfo enter" hidden>
 <div class="maphead">${I('pin')}<b>路线预览</b><small id="guide-from"></small></div>
 <nav><button class="movePoi" id="trip-prev" aria-label="上一个地点">${I('left')}</button>
 <div class="chartMain"><div class="chartTitle"></div><div class="chartInfo"></div></div>
 <button class="movePoi" id="trip-next" aria-label="下一个地点">${I('right')}</button></nav>
 <div class="pick" id="guide-mode"><button class="choice" data-via="free">${I('walk')}步行</button><button class="choice" data-via="ride">${I('motor')}骑行</button><button class="choice" data-via="drive">${I('car')}驾车</button></div><button id="trip-view" hidden><span></span><b>查看路线  ↗</b></button><div class="chartAction">
  <button id="guide-mark" class="mainbtn"><b>开始导航</b>${I('nav')}<kbd>Enter</kbd></button>
  <button id="guide-go" class="outline">快速抵达${icon('next',19)}</button>
 </div></footer>
 `
 host.append(wrap)
 const get=id=>wrap.querySelector('#'+id)
 const board=get('streets'),g=board.getContext('2d',{alpha:false})
 const dir=get('guide-index'),scale=get('atlas-scale')
 let active=null,current,game,goal,visible=false,view={x:0,z:0,k:1},w,h,ratio,small,fit,points=[]
 const pins=[],pointers=new Map()
 let lastDistance=0,dragged=false,update=0,selectedZone='all',preview=null,revision=0
 let mode='free',zoomOnLoad=false,objective=false
 const flow=get('atlas-flow').firstElementChild
 const viewTrip=get('trip-view')
 const rank=new Map(primary.map((key,i)=>[key,i]))
 const inner=()=>enabled&&selectedZone==='inner'
 const match=q=>inner()?rank.has(q.id):selectedZone==='all'||classify(q)===selectedZone
 const filters=Array.from(get('atlas-kinds').children)
 for(const tab of filters)tab.onclick=()=>{
    selectedZone=tab.dataset.zone
    if(active&&!match(active))active=null
    drawIndex()
    get('points').scrollTop=0
    if(!active)get('guide-card').hidden=true
    const permitted=points.filter(match)
    if(selectedZone==='all')overview()
    else if(permitted.length)frame(permitted,false)
    redraw()
 }
 const redraw=()=>{
   if(update)return
   update=requestAnimationFrame(()=>{update=0;if(visible)paint()})
 }
 function resize(){
   if(!visible)return
   w=wrap.clientWidth;h=wrap.clientHeight;small=w/h<1.06
   ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(4.65e6/(w*h)))
   board.width=Math.ceil(w*ratio);board.height=Math.ceil(h*ratio)
   fit=small?Math.min(w*.00314,h*.001574):Math.min((w-312)/533,h/436)
   redraw()
 }
 function drawIndex(){
   const l=get('points')
   l.replaceChildren()
   const list=points.filter(match)
   if(inner())list.sort((a,b)=>rank.get(a.id)-rank.get(b.id))
   if(enabled)get('guide-inlet').setAttribute('aria-pressed',String(inner()))
   writeText(get('guide-tab').querySelector('strong'),inner()?'七区精选':'地点')
   get('guide-tab').querySelector('span').textContent=String(list.length).padStart(2,'0')
   for(const tab of filters)tab.classList.toggle('on',tab.dataset.zone===selectedZone)
   for(const p of list){
     const b=document.createElement('button')
     b.dataset.location=p.id
     b.classList.toggle('active',p.id===active?.id)
     b.innerHTML=card(p)+'<b>'+t(pathLabel(p))+'</b><small>'+meters(dist(game.a,p))+'</small>'
     b.onclick=()=>{choose(p,true,inner());b.blur()}
     l.append(b)
   }
 }
 function choose(p,recenter=false,zoom=false){
  active=p;preview=null;revision++
  const tripCard=get('guide-card')
  for(const b of get('guide-mode').children){
    b.classList.toggle('active',b.dataset.via===mode)
    b.setAttribute('aria-pressed',String(b.dataset.via===mode))
  }
  if(p&&recenter&&!document.body.classList.contains('bxReduce'))tripCard.animate([{opacity:.5,translate:'-.53em 0'},{opacity:1,translate:'0 0'}],{duration:208,easing:'cubic-bezier(.18,.87,.2,1)'})
  viewTrip.hidden=true
  if(p){
    const token=revision
    if(dist(game.a,p)>2.17){
      const stage=mode
      viewTrip.hidden=false;viewTrip.disabled=true
      writeText(viewTrip.querySelector('span'),'正在规划路线')
      ways.find(game,game.a,p,stage).then(path=>{
        if(!visible||revision!==token||active!==p)return
        preview=path;viewTrip.hidden=!path
        if(path){
          const approx=path.endGap>2.11?'附近':''
          const route=path.lift?(path.lift==='down'?'乘电梯下楼':'南门乘电梯')+' · '+labelMode(stage):labelMode(stage)+'至'+(approx||'目的地')
          writeText(viewTrip.querySelector('span'),route+' · '+meters(path.length))
          viewTrip.disabled=false
        }
        if(zoomOnLoad){zoomOnLoad=false;frame([game.a,...(path?.points||[]),p])}
        redraw()
      })
    }
    writeText(get('guide-mark').querySelector('b'),p.mission?'返回当前委托':'开始导航')
    const label=p.title||pathLabel(p)
    get('guide-card').querySelector('.chartTitle').innerHTML='<h2>'+t(p.short||label)+'</h2><small>'+meters(dist(game.a,p))+'</small>'
    writeText(get('guide-card').querySelector('.chartInfo'),p.hint||neighborhood(p.x,p.z)||'霓湾')
    get('guide-go').hidden=!p.id||p.fast===false||!game.city.district.pointsById.has(p.id)
    get('guide-card').hidden=false
    if(recenter){
      if(zoom)view.k=Math.max(view.k,fit*1.493)
      view.x=p.x-(small||zoom&&w>1011?0:112)/view.k
      view.z=p.z+(small?71:16)/view.k
    }
  }else get('guide-card').hidden=true
  for(const b of get('points').querySelectorAll('button'))b.classList.toggle('active',b.dataset.location===p?.id)
  if(small||w<1170||h<580)dir.classList.add('mini')
  wrap.classList.toggle('with-route',!!active)
  redraw()
 }
 // Fit the selected route to the actual unobstructed area. The index and
 // action card should never cover the beginning or end of a long journey.
 function frame(list,trip=true){
   // Measure the localized list and the actual trip card. The selected
   // route needs space for both endpoints and their labels.
   const card=get('guide-card'),tripBounds=card.getBoundingClientRect()
   const left=trip&&!small&&!card.hidden?tripBounds.right+44:Math.min(86,w*.075)
   const right=dir.classList.contains('mini')?w-(small?38:Math.min(w*.13,115)):dir.getBoundingClientRect().left-42
   const top=Math.min(155,h*.23)+(small?39:0)
   const bottom=(trip&&small&&!card.hidden?tripBounds.top-38:h-Math.min(86,h*.146))
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
   for(const p of list){
     x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)
   }
   view.k=Math.min(6.75,Math.max(120,right-left)/Math.max(55,x1-x0),Math.max(80,bottom-top)/Math.max(55,z1-z0))
   view.x=.5*(x0+x1)-((left+right-w)*.5)/view.k
   view.z=.5*(z0+z1)-((top+bottom-h)*.5)/view.k
   redraw()
 }
 function overview(){
   choose(null)
   frame([{x:bounds.west,z:bounds.north},{x:bounds.east,z:bounds.south}],false)
 }
 function focus(){
   const a=game.a
   view={x:a.x-(small?0:97)/fit,z:a.z+(small?16:-18)/fit,k:fit}
   redraw()
 }
 const windowPoint=p=>({x:(p.x-view.x)*view.k+w*.5,y:(p.z-view.z)*view.k+h*.5})
 function limit(){
   view.x=clamp(view.x,bounds.west-208,bounds.east+208)
   view.z=clamp(view.z,bounds.north-154,bounds.south+189)
 }
 function zoom(k,x=w*.5,y=h*.5){
   const old=view.k
   view.k=clamp(view.k*k,Math.min(.05,fit*.067,w/11300,h/7719),Math.max(14,fit*12))
   view.x+=(x-w*.5)*(1/old-1/view.k)
   view.z+=(y-h*.5)*(1/old-1/view.k)
   limit();redraw()
 }
 function paint(){
  g.setTransform(ratio,0,0,ratio,0,0)
  paintGround(g,game,view.x,view.z,view.k,w,h)
  g.save();g.textAlign='center';g.textBaseline='middle'
  // Place pins first, so longer district names can flow around the icons.
  pins.length=0
  const list=points.filter(match)
  if(active&&!points.includes(active))list.push(active)
  list.sort((u,v)=>+(v===active)-+(u===active))
  for(const p of list){
   let {x,y}=windowPoint(p)
   const selected=p===active
   if(x< -30||x>w+30||y< -20||y>h+48)continue
   const rad=selected?20.25:view.k<.721?10.5:15.66
   if(!selected&&pins.some(o=>Math.hypot(o.x-x,o.y-y+rad*1.22)<o.r+rad+4))continue
   pins.push({x,y:y-rad*1.22,r:rad,p})
  }
  const reserved=pins.map(({x,y,r})=>({x,y:y+r*.18,rx:r+4,ry:r*1.22+4}))
  reserved.push({...windowPoint(game.a),rx:19,ry:19})
  if(active||view.k>3.51){
   g.font='800 12px "Microsoft YaHei",sans-serif'
   for(const {p,x,y,r} of pins)if(p===active||view.k>3.51)
     reserved.push({x,y:y-r-17.7,rx:g.measureText(t(pathLabel(p))).width*.5+10,ry:14})
  }
  // Thin halos keep geographic labels legible at building density.
  for(const [x,z,label,roman] of [...provinces,...(view.k>=.248?legend:[]),...(game.city.district.legend||[])]){
   const overviewName=inner()&&view.k<.727
   if(overviewName&&['杏 花 里','云 岭','白　汐　湾'].includes(label))continue
   const a=windowPoint(overviewName&&label==='东 屿'?{x:403,z:-166}:{x,z})
   if(view.k>=.248&&label==='霓 湾 · 东 屿')continue
   if(view.k<.071&&['西 岭','东 岭','云 汐 金 融 城','霓 湾 · 东 屿','镜 帆 湾'].includes(label))continue
   if(a.x<0||a.y<0||a.x>w||a.y>h||view.k>7)continue
   if(!overviewName&&view.k<.727&&['东 屿','灯 台 海 岸','松 岬','洄 湾'].includes(label))continue
   if(!overviewName&&view.k<.41&&['月 帆','杏 花 里','云　渡　川','白 帆 海 岸'].includes(label))continue
   const px=clamp(16*Math.sqrt(view.k),13,27)
   g.lineJoin='round'
   g.font=english?'800 '+Math.max(10,px*.76)+'px Arial,sans-serif':'970 '+px+'px "Microsoft YaHei",sans-serif'
   g.fillStyle=z>90?'#90bad5':'#c2dbf2';g.strokeStyle='#102344b3';g.lineWidth=3.6
   const caption=english?roman||t(label.replace(/\s/g,'')):label
   if(english){
     const rx=g.measureText(caption).width*.5+4,ry=Math.max(8,px*.42)+2
     const slot=mapLabel(a,rx,ry,reserved,w,h,view.k)
     if(!slot)continue
     a.x=slot.x;a.y=slot.y
     reserved.push(slot)
   }
   g.globalAlpha=.941;g.strokeText(caption,a.x,a.y);g.fillText(caption,a.x,a.y)
   if(px>14&&!english){
     g.font='800 9px Arial';g.globalAlpha=.936;g.lineWidth=2.361
     g.strokeText(roman,a.x,a.y+px*.806);g.fillText(roman,a.x,a.y+px*.806)
   }
  }
  g.restore()
  const a=windowPoint(game.a)
  const picked=active?preview:goal?.path
  const target=active||goal
  const drawFlow=picked?.points?.length&&target&&!document.body.classList.contains('bxReduce')
  flow.setAttribute('d',drawFlow?'M'+a.x.toFixed(1)+' '+a.y.toFixed(1)+picked.points.slice(target.from??0).map(pt=>{
    const r=windowPoint(pt)
    return 'L'+r.x.toFixed(1)+' '+r.y.toFixed(1)
  }).join(''):'')
  if(target){
    const end=windowPoint(target)
    if(picked)pathInk(g,picked,windowPoint,game.a,target)
    else if(!active){
      g.save();g.beginPath();g.moveTo(a.x,a.y);g.lineTo(end.x,end.y)
      g.setLineDash([5,7]);g.lineCap='round';g.lineWidth=4.511;g.strokeStyle='#fffce4';g.stroke()
      g.lineWidth=2.516;g.strokeStyle='#be5f39';g.stroke();g.restore()
    }
    if(!active){
      g.fillStyle='#f5b944';g.strokeStyle='#1a3449';g.lineWidth=2
      g.beginPath();g.arc(end.x,end.y,7.61,0,Math.PI*2);g.fill();g.stroke()
    }
  }
  for(let i=pins.length-1;i>=0;i--){
    const {x,y,r,p}=pins[i],select=p===active
    g.save()
    g.shadowColor='#192c3b61';g.shadowBlur=5;g.shadowOffsetY=2
    g.fillStyle=select?'#8afff0':'#1f3155';g.strokeStyle=select?'#eefcfb':'#c6def1b8';g.lineWidth=select?3.83:2.448
    g.beginPath();g.moveTo(x,y+1.431*r)
    g.lineTo(x-r*.481,y+r*.901)
    g.arc(x,y,r,Math.PI*.661,Math.PI*2.338)
    g.closePath();g.fill();g.stroke()
    g.shadowBlur=0;g.shadowColor='transparent'
    pinIcon(g,p.kind,x,y,r*1.201,select?'#123053':'#e9f5ff')
    if(select||view.k>3.51){
       const label=t(pathLabel(p))
       g.font='800 12px "Microsoft YaHei",sans-serif'
       g.textAlign='center';g.textBaseline='middle'
       const width=g.measureText(label).width+14
       g.fillStyle=select?'#0b2144eb':'#081a38d9'
       g.beginPath();g.roundRect(x-width*.5,y-r-28,width,21,1);g.fill()
       g.fillStyle=select?'#b5fff5':'#deedff';g.fillText(label,x,y-r-17.7)
    }
    g.restore()
  }
  arrow(g,a.x,a.y,game.a.yaw,game.camera.view.yaw,1.124)
  const unit=[1,2,5,10,20,50,100,200,500,1000,2000,5000].find(n=>n*view.k>41)??500
  scale.querySelector('i').style.width=unit*view.k+'px'
  scale.querySelector('span').textContent=unit+' m'
 }
 function tap(x,y){
   const found=pins.find(p=>Math.hypot(p.x-x,p.y-y)<p.r+9)
   if(found){choose(found.p,false);return}
   const q={x:view.x+(x-w*.5)/view.k,z:view.z+(y-h*.5)/view.k}
   if(q.x<bounds.west||q.x>bounds.east||q.z<bounds.north||q.z>bounds.south+35){choose(null);return}
   choose({...q,kind:'marker',title:'自定义标记',hint:neighborhood(q.x,q.z)||'霓湾 · 城区'})
 }
 function coords(e){
   const r=board.getBoundingClientRect()
   return {x:e.clientX-r.left,y:e.clientY-r.top}
 }
 board.onpointerdown=e=>{
   if(e.button!==0)return
   zoomOnLoad=false
   const q=coords(e)
   board.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:q.x,y:q.y,ox:q.x,oy:q.y})
   if(pointers.size===1)dragged=false
   else{dragged=true;lastDistance=0}
 }
 board.onpointermove=e=>{
   const prev=pointers.get(e.pointerId)
   if(!prev)return
   const q=coords(e)
   if(Math.hypot(q.x-prev.ox,q.y-prev.oy)>5)dragged=true
   if(pointers.size===1&&dragged){
     view.x-=(q.x-prev.x)/view.k;view.z-=(q.y-prev.y)/view.k;limit();redraw()
   }else if(pointers.size===2){
     const b=[...pointers.values()].find(p=>p!==prev),d=Math.hypot(b.x-q.x,b.y-q.y)
     if(lastDistance>8)zoom(d/lastDistance,.5*(q.x+b.x),.5*(q.y+b.y))
     lastDistance=d
   }
   prev.x=q.x;prev.y=q.y
 }
 board.onpointercancel=board.onlostpointercapture=e=>pointers.delete(e.pointerId)
 board.onpointerup=e=>{
   if(!pointers.delete(e.pointerId))return
   const q=coords(e)
   if(!dragged)tap(q.x,q.y)
 }
 board.onwheel=e=>{e.preventDefault();const q=coords(e);zoom(Math.exp(-clamp(e.deltaY,-178,178)*.00286),q.x,q.y)}
 get('atlas-zoomIn').onclick=()=>zoom(1.577)
 get('atlas-zoomOut').onclick=()=>zoom(1/1.577)
 get('atlas-close').onclick=()=>emit('close')
 const restore=()=>{
   if(!inner())return
   selectedZone='all';drawIndex();get('points').scrollTop=0
 }
 get('guide-center').onclick=()=>{restore();focus();choose(null)}
 get('guide-all').onclick=()=>{restore();overview()}
 if(enabled)get('guide-inlet').onclick=()=>{
   choose(null)
   if(inner()){restore();focus();return}
   selectedZone='inner';dir.classList.toggle('mini',small)
   drawIndex();get('points').scrollTop=0
   frame([{x:-848,z:-849},{x:1226,z:130}],false)
 }
 function browse(n){
   const visits=points.filter(match)
   if(!visits.length)return
   const at=visits.indexOf(active)
   choose(visits[at===-1?0:(at+n+visits.length)%visits.length],true)
 }
 get('trip-prev').onclick=()=>browse(-1)
 get('trip-next').onclick=()=>browse(1)
 for(const b of get('guide-mode').children)b.onclick=()=>{
    if(active&&mode!==b.dataset.via){mode=b.dataset.via;zoomOnLoad=true;choose(active)}
 }
 viewTrip.onclick=()=>{if(active&&preview)frame([game.a,...preview.points,active])}
 get('guide-mark').onclick=()=>{if(active){if(!active.mission)marker(pathLabel(active),active.x,active.z,preview,active.id);emit('follow')}}
 get('guide-go').onclick=()=>{if(active?.id&&active.fast!==false){marker(null);emit('goto.'+active.id)}}
 get('guide-clear').onclick=()=>{marker(null);if(!objective)goal=null;get('guide-clear').hidden=true;choose(null);redraw()}
 get('guide-tab').onclick=()=>{
   dir.classList.toggle('mini')
   if(!dir.classList.contains('mini'))dir.querySelector('#points .active')?.scrollIntoView({block:'nearest'})
   if(preview&&active)frame([game.a,...preview.points,active])
 }
 wrap.onkeydown=e=>{if(e.code==='Space'&&e.target.closest('button')){e.stopPropagation();e.preventDefault();e.target.closest('button').click()}}
 addEventListener('keydown',e=>{
   if(!visible||e.altKey||e.ctrlKey||e.metaKey)return
   if(['ArrowLeft','ArrowRight','Enter','NumpadEnter'].includes(e.code)){
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat)return
      if(e.code.startsWith('Arrow'))browse(e.code==='ArrowRight'?1:-1)
      else if(wrap.contains(document.activeElement)&&document.activeElement.matches('button:focus-visible'))document.activeElement.click()
      else if(active)get('guide-mark').click()
   }
 },true)
 const observe=new ResizeObserver(resize)
 observe.observe(wrap)
 function show(state,source,selected,tracking=false,hasMark=!!selected){
    if(!state){
      visible=false;wrap.hidden=true;pointers.clear();zoomOnLoad=false;revision++
      return
    }
    const first=!visible
    visible=true;wrap.hidden=false
    game=source;goal=selected;ways.start(game)
    if(first)selectedZone='all'
    points=game.city.district.points.slice()
    const shuttle=game.city.district.bus
    for(const stop of shuttle.stops){
       const q=shuttle.service(stop.id)
       const wait=q?.open?'正在上客':q?'预计 '+Math.ceil(q.eta)+' 秒后到站':'候车'
       const choice=points.findIndex(p=>p.kind==='bus'&&dist(p,stop.door)<5.3)
       const hint='17 路　'+wait+'　·　前门上车'
       if(choice>=0)points[choice]={...points[choice],hint}
       else points.push({...stop.door,id:'bus-'+stop.id,kind:'bus',fast:false,title:'17 路 · '+stop.title,short:stop.title,hint})
    }
    for(const [i,p] of points.entries())if(p.id?.endsWith('Dock')){
       const found=game.city.district.ferry.service(p.id)
       const text=found.open?'可以登船':Math.ceil(found.eta)+' 秒后靠岸'
       points[i]={...p,hint:'往'+found.next.name+'　·　'+text}
    }
    for(const p of game.stations)if(!p.label)points.push({...p,id:'station'+p.stop,kind:'rail',fast:false,title:p.stop==='A'?'霓湾西环站':'海风商街站'})
    points.push({...game.car,...(game.a.status==='drive'?{}:game.driverDoor),id:'myCar',kind:'car',fast:false,title:'我的轿跑'},{...game.bike,id:'myBike',kind:'cycle',fast:false,title:'我的电摩'})
    resize()
    dir.classList.add('mini')
    if(first){if(beyond(game.a.x,game.a.z))overview();else focus()}
    objective=tracking
    get('guide-clear').hidden=!hasMark
    drawIndex()
    mode=travelType(game.a)
    writeText(get('guide-from'),game.location)
    const target=goal&&!goal.direct?{x:goal.x,y:goal.y,z:goal.z,id:goal.id,mission:tracking,title:pathLabel(goal),fast:false,kind:goal.kind||'marker'}:
      !beyond(game.a.x,game.a.z)?points.find(k=>k.id==='marine'):null
    zoomOnLoad=!!target&&dist(game.a,target)>2.17
    choose(target)
    if(zoomOnLoad)frame([game.a,target])
    paint()
 }
 return {show,redraw}
}
