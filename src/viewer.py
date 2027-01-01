from atlas import *
d,art=source()
overlay=Pen();majorlabels(overlay)
floorlabels(overlay,d)
q=Pen()
for b in d.houses:
 q.area(b.g,'transparent',a=f'data-key="{b.id}"')
allcodes={b.id:[b.name,zoneNames[b.zone],b.use,b.floors,b.h,round(b.g.area,1),*[round(k,1)for k in b.entry],b.linkname,*[round(k,1)for k in b.g.centroid.coords[0]],list(map(lambda n:round(n,1),b.g.bounds)),round(b.y,1)]for b in d.houses}
options=''.join(f'<option value="{b.id}">{b.name}  {zoneNames[b.zone]}</option>'for b in d.houses)
page="""<!doctype html><html lang=zh-CN><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1.0"><title>白汐市 / 云渡两岸 · 逐栋规划</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eff6fa;font:15px 'Microsoft YaHei',sans-serif;color:#123259;display:flex;flex-direction:column;height:100dvh;overflow:hidden}
header{background:#fff;box-shadow:0 1px 5px #08467520;z-index:4}header section,nav{display:flex;align-items:center;padding:13px 22px;gap:12px;flex-wrap:wrap}
header h1{margin:0 auto 0 0;font-size:21px;font-weight:800;letter-spacing:1px}header h1 small{font-size:12px;color:#1875cf;letter-spacing:2px;margin-left:1.3em}
button,input,select{font:inherit;color:inherit;cursor:pointer;padding:8px 12px;border:1px solid #ccdeeb;background:white;border-radius:7px}button:hover{background:#d6f2ff}button.active{color:white;background:#1166e3;border-color:#1166e3}input{cursor:text;width:248px}nav{gap:3px;padding:5px 20px 10px;border-top:1px solid #eef2f6}nav button{padding:7px 12px;border-color:transparent;font-size:14px;font-weight:600}nav span{flex-grow:1}#hint{font-size:12px;color:#59738b}
main{position:relative;flex:1;min-height:0;overflow:hidden}#map{width:100%;height:100%;display:block;touch-action:none;cursor:grab;background:#d7edf2}#map [data-key]{cursor:pointer}#map [data-key]:hover,#map [data-key].chosen{fill:#ffee6a99;stroke:#ed4a1e;stroke-width:1.4}#numbers{pointer-events:none}#map.drag{cursor:grabbing}#map.drag [data-key]{cursor:grabbing}#target{pointer-events:none}
#tools{position:absolute;right:14px;top:16px;display:flex;flex-direction:column;gap:6px}#tools button{background:white;color:#173455;border-radius:12px;width:44px;height:44px;font-size:22px;box-shadow:1px 2px 10px #1c44622b}
aside{z-index:5;position:absolute;left:17px;bottom:20px;width:312px;padding:18px 20px 21px;background:#fffffffa;border-radius:16px;box-shadow:2px 4px 23px #02234838;border-top:4px solid #12a2d5}
aside small{color:#007fcb;font-weight:700}aside h2{font-size:22px;margin:9px 0 12px}aside #spec{font-size:15px;color:#476886;line-height:1.9}aside #close{position:absolute;right:13px;top:10px;border:none;font-size:19px}aside #focus{margin-top:10px;width:100%}#legend{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:11px 17px;background:#fff;font-size:13px}#legend span{display:flex;gap:4px;align-items:center}i{display:inline-block;height:12px;width:19px;border-radius:3px}footer{display:flex;gap:18px;color:white;background:#123259;padding:9px 18px;font-size:13px}#cursor{margin-left:auto}#bar{display:inline-block;border:solid white;border-width:0 1px 3px;height:8px;max-width:140px;min-width:4px}
#planLogo{display:flex;gap:3px;transform:skew(-26deg)}#planLogo b{display:block;width:25px;height:30px;background:#075edf}#planLogo b+b{width:13px;height:23px;align-self:flex-end;background:#ff7727}
#map.use .shell{fill:var(--use)}#map.height .shell{fill:var(--height)}#map.use .roof,#map.height .roof,#map.use .accent,#map.height .accent{display:none}#map.use #canopy,#map.height #canopy{opacity:.4}
@media(max-width:850px){header section{padding:9px 12px;gap:6px}header h1{font-size:17px}#hint,small#bx,#cursor,#planLogo{display:none}input{width:172px;font-size:13px;padding:8px}nav{padding:4px 6px;flex-wrap:nowrap;overflow:auto;gap:3px}nav button{padding:7px 8px;white-space:nowrap;font-size:13px}button,select{font-size:13px}#legend,footer{font-size:11px;gap:5px;padding:6px}#legend i{width:11px}aside{max-width:80vw;max-height:65%;overflow:auto}aside h2{font-size:16px}}
</style></head><body><header><section><div id=planLogo><b></b><b></b></div><h1>白汐市 · 云渡两岸<small id=bx>BAIXI / 01</small></h1><input id=q list=options placeholder="查楼名或编号，例如 虎鲸" autocomplete=off><datalist id=options>OPTIONS</datalist><button class=active id=find>定位</button><select id=mode><option value=base>总平面</option><option value=use>建筑用途</option><option value=height>高度分布</option></select></section><nav id=places></nav></header>
<main><svg id=map xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-810 -706 1970 845">DRAWING</svg><div id=tools><button id=plus title=放大>＋</button><button id=minus title=缩小>−</button><button id=reset title=复位>⌂</button></div>
<aside hidden id=panel><button id=close>×</button><small id=zone></small><h2 id=house></h2><div id=spec></div><button id=focus>查看入口</button></aside></main>
<div id=legend></div><footer><span id=bar></span><span id=meter></span><span>北 ↑　·　522 栋　·　点选建筑，拖动或滚轮缩放</span><span id=cursor>X　—　　Z　—</span></footer>
<script>
const buildings=DATA,palette=COLORS
const $=id=>document.getElementById(id),map=$('map'),panel=$('panel')
const tabs={'全区':[175,-285,1970,845],'浅坂郊野':[-544,-544,555,362],'白鹭北岸':[129,-542,860,365],'云港北岸':[849,-542,645,366],'白帆海岸':[-520,-100,612,410],'霓湾':[-12,-100,494,414],'东屿 · 杏花里':[405,-99,430,422],'旧港船坞':[873,-104,611,400],'内湾双桥':[206,-35,469,305]}
const heights={'≤ 8 m':'#b8ead7','8–16 m':'#72c9e8','16–28 m':'#167fd9','28–50 m':'#735dcb','> 50 m':'#e45370'}
for(const [id,b]of Object.entries(buildings)){
 const el=$(id)
 el.style.setProperty('--use',palette[b[2]])
 el.style.setProperty('--height',Object.values(heights)[b[4]<=8?0:b[4]<=16?1:b[4]<=28?2:b[4]<=50?3:4])
}
let x=175,z=-285,w=1970,selected=null,force=false,active='全区',start=null
const a=()=>map.clientWidth/map.clientHeight
function draw(){
 const h=w/a()
 map.setAttribute('viewBox',[x-w/2,z-h/2,w,h].join(' '))
 $('names').style.display=(w>970&&!force)?'':'none'
 $('numbers').style.display=(w<690||force)?'':'none'
 let step=[1,2,5,10,20,25,50,100,200,500].filter(s=>s*map.clientWidth/w<124).pop()||1
 $('bar').style.width=(step*map.clientWidth/w)+'px';$('meter').textContent=step+' m'
}
function frame(cx,cz,width,height){x=cx;z=cz;w=Math.max(width,height*a());draw()}
function selectTab(label){active=label;panel.hidden=true;clear();frame(...tabs[label]);for(const b of document.querySelectorAll('nav .place'))b.classList.toggle('active',label===b.textContent)}
function reset(){selectTab('全区')}
for(let k of Object.keys(tabs)){
 let b=document.createElement('button');b.textContent=k;b.className='place';b.onclick=()=>selectTab(k);$('places').appendChild(b)
}
$('places').insertAdjacentHTML('beforeend','<span></span><button id=labels>显示编号</button>')
$('labels').onclick=e=>{force=!force;e.currentTarget.classList.toggle('active',force);e.currentTarget.textContent=force?'自动编号':'显示编号';draw()}
function zoom(s,u=.5,v=.5){
 let old=w;w=Math.min(Math.max(2020,a()*890),Math.max(55,old*s))
 x+=(u-.5)*(old-w);z+=(v-.5)*(old-w)/a()
 x=Math.min(1140,Math.max(-790,x));z=Math.min(110,Math.max(-690,z))
 draw()
}
$('plus').onclick=()=>zoom(.65);$('minus').onclick=()=>zoom(1.55);$('reset').onclick=reset
map.addEventListener('wheel',e=>{e.preventDefault();let box=map.getBoundingClientRect();zoom(Math.exp(Math.max(-.45,Math.min(.45,e.deltaY*.0015))),(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height)},{passive:false})
function clear(){
 if(selected)document.querySelector('[data-key="'+selected+'"]').classList.remove('chosen')
 selected=null;$('target').innerHTML='';panel.hidden=true
}
function choose(id,center=false){
 clear();if(!buildings[id])return
 selected=id;const [name,area,kind,l,h,size,px,pz,street,cx,cz,bd,y]=buildings[id]
 document.querySelector('[data-key="'+id+'"]').classList.add('chosen')
 $('target').innerHTML='<circle cx="'+px+'" cy="'+pz+'" r="2.5" fill="#ff5400" stroke="white" stroke-width=".7"/>'
 $('zone').textContent=area+'　/　'+id
 $('house').textContent=name
 $('spec').innerHTML=kind+'　·　'+l+' 层　·　'+h+' m<br>建筑占地　'+size+' ㎡<br>入口接驳　'+street+'<br>入口坐标　'+px+' , '+pz+' m<br>基座标高　'+y+' m'
 panel.hidden=false
 if(center)frame(cx,cz,Math.max((bd[2]-bd[0])*2.4,170),Math.max(130,(bd[3]-bd[1])*2.4))
}
$('close').onclick=clear
$('focus').onclick=()=>{if(selected){let b=buildings[selected];frame(b[6],b[7],100,82)}}
let ptr={}
const gap=()=>{let [l,r]=Object.values(ptr);return Math.hypot(l[0]-r[0],l[1]-r[1])}
map.onpointerdown=e=>{ptr[e.pointerId]=[e.clientX,e.clientY];map.setPointerCapture(e.pointerId);map.classList.add('drag');start={x,z,cx:e.clientX,cy:e.clientY,id:e.target.dataset?.key,dist:Object.keys(ptr).length===2?gap():0}}
map.onpointermove=e=>{
 const f=new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse())
 $('cursor').textContent='X '+f.x.toFixed(1)+'　Z '+f.y.toFixed(1)+' m'
 if(!start||!ptr[e.pointerId])return
 ptr[e.pointerId]=[e.clientX,e.clientY]
 if(start.dist&&Object.keys(ptr).length===2){let l=gap();zoom(start.dist/Math.max(1,l));start.dist=l;return}
 x=Math.min(1150,Math.max(-800,start.x+(start.cx-e.clientX)*w/map.clientWidth))
 z=Math.min(110,Math.max(-696,start.z+(start.cy-e.clientY)*w/map.clientWidth));draw()
}
map.onpointerup=e=>{delete ptr[e.pointerId];if(start&&!start.dist&&Math.hypot(start.cx-e.clientX,start.cy-e.clientY)<4)choose(start.id);start=null;map.classList.remove('drag')}
map.onpointercancel=e=>{delete ptr[e.pointerId];start=null;map.classList.remove('drag')}
function find(){
 let q=$('q').value.trim().toUpperCase()
 if(!q)return
 const id=Object.keys(buildings).find(id=>id===q||buildings[id][0].toUpperCase().includes(q))
 if(id)choose(id,true)
 else{$('q').setCustomValidity('没有匹配的楼名或编号');$('q').reportValidity()}
}
$('q').oninput=()=>$('q').setCustomValidity('')
$('q').onkeydown=e=>{if(e.key==='Enter')find()}
$('find').onclick=find
$('mode').onchange=()=>{
 const m=$('mode').value;map.setAttribute('class',m)
 $('legend').innerHTML=Object.entries(m==='height'?heights:palette).map(([k,c])=>'<span><i style="background:'+c+'"></i>'+k+'</span>').join('')+'<span style="margin-left:auto">世界坐标　X 向东 / Z 向南</span>'
}
window.addEventListener('keydown',e=>{if(e.key==='Escape')clear()});window.onresize=()=>selectTab(active)
$('mode').onchange();reset()
</script></body></html>"""
page=page.replace('OPTIONS',options).replace('DRAWING',defns()+art+''.join(overlay.v)+''.join(q.v)+'<g id="target"></g>').replace('buildings=DATA','buildings='+json.dumps(allcodes,ensure_ascii=False,separators=(',',':'))).replace('palette=COLORS','palette='+json.dumps(types,ensure_ascii=False))
(root/'白汐市_逐栋规划.html').write_text(page,encoding='utf8')
