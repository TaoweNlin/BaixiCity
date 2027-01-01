import {english} from './locale/index.js'
const latinMark={'饮':'D','站':'T','店':'S','骑':'B','车':'C'}
import {baseSheet} from './topography.js'
import {chart} from './map-data.js'
import {cut,bridges,bounds} from '../world/atlas.js'
const ink='#162039',aqua='#46e5ce',amber='#ffc14e'
const palette={
 mini:{
   water:'#124564',lines:'#277199',land:'#233449',base:'#2c3e55',park:'#225052',tree:'#356c60',
   building:'#485e75',buildingEdge:'#1b293a',shop:'#736453',main:'#8fabc1',road:'#667e96',
   highway:'#8196ae',rail:'#77ffe3',pier:'#86715e',mark:'#d7e5dd',focus:'#946f49',route:'#42c7bd'
 },
 paper:{
   water:'#153153',lines:'#204063',land:'#283b5e',base:'#1d3358',park:'#254259',tree:'#32566a',
   building:'#475777',buildingEdge:'#1b3150',shop:'#566688',main:'#5979a0',road:'#526888',
   highway:'#6d87ab',rail:'#779bbc',pier:'#364a69',mark:'#65879e',focus:'#647791',route:'#5982a3'
 }
}
export function paintGround(g,game,x0,z0,k,w,h,mini=false){
 const q=chart(game),p=mini?palette.mini:palette.paper
 const fill=(path,c)=>{g.fillStyle=c;g.fill(path)}
 const line=(path,l,c)=>{g.strokeStyle=c;g.lineWidth=l;g.stroke(path)}
 g.save()
 g.fillStyle=p.water;g.fillRect(0,0,w,h)
 g.translate(w*.5-k*x0,h*.5-k*z0);g.scale(k,k)
 g.lineJoin='round';g.lineCap='round'
 if(!mini){
   const x1=x0-.5*w/k,z1=z0-.5*h/k,x2=x0+.5*w/k,z2=z0+.5*h/k
   g.beginPath()
   const freq=k<.3?8:k<.671?3:1
   for(let j=Math.floor(z1/14);j<=Math.ceil(z2/14);j+=freq){
    for(let i=Math.floor(x1/28);i<=Math.ceil(x2/28);i+=freq){
     const x=i*28+14*(j&1),z=j*14
     if(Math.sin(i*5.07+j*7.146)<.29||z<80&&x>bounds.west&&x<bounds.east&&z>bounds.north)continue
     g.moveTo(x-3,z);g.bezierCurveTo(x-1.5,z+2.2,x-.66,z+2.2,x,z);g.bezierCurveTo(x+.66,z+2.2,x+1.57,z+2.2,x+3,z)
    }
   }
   g.strokeStyle=p.lines;g.lineWidth=.713;g.stroke()
   line(q.coast,14.1,p.lines)
   line(q.coast,5.24,'#446786');fill(q.coast,p.park)
   baseSheet(g,q,k)
 }else fill(q.regions,p.land)
 if(!mini&&k>.315){
  g.save();g.clip(q.regions)
  g.beginPath()
  const width=80
  for(let x=Math.floor((x0-w/k)*.0125)*width;x<=x0+w/k;x+=width){
    g.moveTo(x,z0-h/k);g.lineTo(x,z0+h/k)
  }
  for(let z=Math.floor((z0-h/k)*.0125)*width;z<=z0+h/k;z+=width){
    g.moveTo(x0-w/k,z);g.lineTo(x0+w/k,z)
  }
  g.lineWidth=.54/k;g.strokeStyle='#8db4e736';g.stroke()
  g.restore()
 }
 fill(q.gardens,p.park)
 fill(q.plots,mini?p.building:'#404d70')
 fill(q.tall,mini?'#667f9a':'#465879')
 fill(q.peaks,mini?'#c49b53':'#686485')
 line(q.streets,13,p.road)
 line(q.fast,23.9,p.main)
 line(q.span,29.21,mini?'#92a2cc':'#3b596f')
 line(q.span,21,p.highway)
 fill(q.parks,p.park)
 fill(q.field,mini?'#548267':'#334c61')
 line(q.field,1.78,mini?'#3d745c':'#3c5f72')
 line(q.walk,4.121,mini?'#5c7469':'#455978')
 line(q.walk,2.682,mini?'#a0b396':'#647391')
 fill(q.parking,mini?'#415b69':'#384f73')
 fill(q.water,p.water);line(q.water,1.07,p.lines)
 fill(q.quay,p.pier)
 for(const [path,color] of [[q.structure,p.building],[q.shops,p.shop],[q.outline,p.focus]]){
    if(!mini){g.save();g.translate(1.42,2.06);fill(path,'#020c283d');g.restore()}
    fill(path,color);line(path,.61,p.buildingEdge)
 }
 for(const [path,width,c] of [[q.alleys,5.1,p.road],[q.ground,7.21,p.road],[q.side,7.43,p.road],[q.lane,10.34,p.main],[q.cherry,8.33,p.main],[q.main,14.12,p.main]]){
   line(path,width+1.614,p.land);line(path,width,c)
 }
 fill(q.forest,p.tree)
 if(game.city.district.geography?.river){
   g.fillStyle=p.water
   g.fillRect(bounds.west,cut.north,bounds.east-bounds.west,cut.width)
   for(const b of bridges){
    g.fillStyle=p.buildingEdge;g.fillRect(b.x-9.62,cut.north-3,19.24,cut.width+6)
    g.fillStyle=p.main;g.fillRect(b.x-8.83,cut.north-3,17.66,cut.width+6)
   }
 }
 if(!mini){
   g.setLineDash([4,4])
   for(const a of [q.main,q.cherry,q.lane])line(a,.841,'#7491b6')
   g.setLineDash([])
 }
 if(q.inlet){
    fill(q.inlet,p.water)
    line(q.inlet,1.12,p.lines)
    line(q.footbridge,6.7,mini?'#4ea4ce':'#487a96')
    line(q.footbridge,5.335,mini?'#e7f8ff':'#8baac9')
 }
 line(q.inner,24.712,mini?'#263446':'#263958');line(q.inner,22.196,p.highway)
 line(q.inner,1.86,mini?'#254664':'#8da3bc')
 g.setLineDash([3.8,4.6]);line(q.inner,.76,mini?'#e8f2e4':'#a5b7c6');g.setLineDash([])
 for(const rail of [q.rail,q.track]){
   line(rail,2.204,p.rail);g.setLineDash([3.8,3.8]);line(rail,.76,mini?'#2d4f5e':'#738eaa');g.setLineDash([])
 }
 if(!mini){
   g.setLineDash([9/k,5/k])
   line(q.ferry,2.012/k,'#91b7d7');g.setLineDash([])
   for(const t of q.turbines){
     const u=Math.min(7,8.623/k)
     spot(g,t.x,t.z,.438*u,'#f6f1e2')
     for(let j=0;j<3;j++){
       const angle=t.yaw+j*2.094
       g.beginPath();g.moveTo(t.x,t.z);g.lineTo(t.x+u*Math.cos(angle),t.z+u*Math.sin(angle))
       g.strokeStyle='#448a87';g.lineWidth=u*.26;g.stroke()
     }
   }
   line(q.route,3.084/k,'#83a8d763')
   line(q.route,1.681/k,p.route)
 }
 g.restore()
}
export function pathInk(g,line,point,origin,goal,mini=false){
 if(!line?.points?.length)return
 const a=point(origin)
 const start=goal.from??0,pts=line.points
 const positions=goal.entry?[a,point(goal.entry)]:[a]
 for(let i=start;i<pts.length;i++)positions.push(point(pts[i]))
 const end=positions.at(-1),b=point(goal)
 g.save();g.lineCap='round';g.lineJoin='round'
 g.beginPath();g.moveTo(a.x,a.y)
 for(const q of positions)g.lineTo(q.x,q.y)
 g.strokeStyle=mini?'#091d35bd':'#092340';g.lineWidth=mini?10:7.291;g.stroke()
 g.strokeStyle=mini?'#ffe152':'#72fff1';g.lineWidth=mini?6.23:4.276;g.stroke()
 if(!mini){
   let gap=42
   for(let i=1;i<positions.length;i++){
      const p=positions[i-1],q=positions[i],dx=q.x-p.x,dy=q.y-p.y
      const len=Math.hypot(dx,dy)
      if(len<.001)continue
      while(gap<len){
        const x=p.x+dx*gap/len,y=p.y+dy*gap/len
        g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx))
        g.beginPath();g.moveTo(-3,-3);g.lineTo(1,0);g.lineTo(-3,3)
        g.strokeStyle='#15304e';g.lineWidth=1.611;g.stroke();g.restore()
        gap+=75
      }
      gap-=len
   }
 }
 if(line.endGap>1.29){
   g.beginPath();g.moveTo(end.x,end.y);g.lineTo(b.x,b.y);g.setLineDash([3.7,5])
   g.strokeStyle=mini?'#ffda5f':'#ffd889';g.lineWidth=mini?3:2.12;g.stroke()
 }
 g.restore()
}
function spot(g,x,y,r,c){
 g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
export function arrow(g,x,y,yaw,view,scale=1){
 g.save()
 g.translate(x,y);g.scale(scale,scale)
 g.save();g.rotate(-view+Math.PI)
 const f=g.createLinearGradient(0,0,0,-62)
 f.addColorStop(0,'#5bffe8c9');f.addColorStop(1,'#43fdea00')
 g.fillStyle=f;g.beginPath();g.moveTo(0,0);g.lineTo(-39,-69);g.lineTo(39,-69);g.fill()
 g.restore()
 g.rotate(-yaw+Math.PI)
 g.shadowColor='#0b1b2b79';g.shadowBlur=7;g.shadowOffsetY=3
 g.fillStyle='#fcfffc';g.strokeStyle='#122b46';g.lineWidth=3.3;g.lineJoin='round'
 g.beginPath();g.moveTo(0,-14);g.lineTo(10,10);g.lineTo(0,5);g.lineTo(-10,10);g.closePath();g.stroke();g.fill()
 g.restore()
}
const miniMap=new WeakMap()
export function paintRadar(g,game,radius,goal){
 const a=game.a,w=g.canvas.width,k=w/(2*radius),mid=w*.5
 let cache=miniMap.get(game)
 if(!cache){cache=new Map();miniMap.set(game,cache)}
 // Separate the street, overhead and cruise scales. Takeoff used to throw
 // away a perfectly usable street map, then tessellate the full road network
 // on the same graphics queue as the first flight frame.
 const level=radius>=385?2:radius>=166?1:0
 let cached=cache.get(level)
 if(!cached||Math.abs(cached.k-k)>.309||Math.abs(cached.x-a.x)>radius*.457||Math.abs(cached.z-a.z)>radius*.457){
   const canvas=cached?.canvas||document.createElement('canvas')
   canvas.width=canvas.height=w*1.5
   paintGround(canvas.getContext('2d'),game,a.x,a.z,k,canvas.width,canvas.height,true)
   cached={canvas,k,x:a.x,z:a.z}
   cache.set(level,cached)
 }
 g.drawImage(cached.canvas,(a.x-cached.x)*cached.k+.75*w-cached.k*radius,(a.z-cached.z)*cached.k+.75*w-cached.k*radius,2*radius*cached.k,2*radius*cached.k,0,0,w,w)
 const X=x=>(x-a.x)*k+mid,Y=z=>(z-a.z)*k+mid
 const icon=(p,c,char,r=12.83)=>{
   if(!p)return
   const x=X(p.x),y=Y(p.z)
   if(Math.abs(x-mid)>mid+12||Math.abs(y-mid)>mid+12)return
   spot(g,x,y,r+2.7,'#182933');spot(g,x,y,r,c)
   g.fillStyle=ink;g.font='900 16px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle'
   g.fillText(english?latinMark[char]||char:char,x,y)
 }
 for(const p of game.city.anchors){
  if(p.action==='sit'&&Math.abs(p.x-a.x)<radius&&Math.abs(p.z-a.z)<radius)spot(g,X(p.x),Y(p.z),3.281,'#b0e9cf')
  if(p.action==='drink')icon(p,'#ffc75e','饮',10.141)
  if(p.action==='busBoard')icon(p,aqua,'17',13.4)
  if(p.action==='listen')icon(p,'#eabafb','♫')
 }
 for(const car of game.city.traffic.cars){
   if(!car.root.visible||Math.abs(car.x-a.x)>radius+6||Math.abs(car.z-a.z)>radius+6)continue
   g.save();g.translate(X(car.x),Y(car.z));g.rotate(-car.yaw)
   g.fillStyle=car.coach?'#70f4c5':'#304961'
   g.fillRect(-car.w*k*.5,-car.l*k*.5,car.w*k,car.l*k);g.restore()
 }
 for(const p of game.stations)icon(p,aqua,'站')
 icon(game.city.mart.anchors.door,amber,'店')
 if(a.status!=='ride')icon(game.bike,'#ff8855','骑')
 if(a.status!=='drive')icon(game.car,amber,'车')
 if(goal){
  const d=Math.hypot(goal.x-a.x,goal.z-a.z),q=Math.min(1,(radius-1.739)/Math.max(d,.001))
  const x=mid+(goal.x-a.x)*q*k,y=mid+(goal.z-a.z)*q*k
  if(goal.path&&goal.ready)pathInk(g,goal.path,p=>({x:X(p.x),y:Y(p.z)}),a,goal,true)
  else{
    g.lineCap='round';g.setLineDash([7,7]);g.strokeStyle='#ffe569';g.lineWidth=4.01
    g.beginPath();g.moveTo(mid,mid);g.lineTo(x,y);g.stroke();g.setLineDash([])
  }
  spot(g,x,y,9.91,ink);spot(g,x,y,6.61,amber)
 }
 arrow(g,mid,mid,a.yaw,game.camera.view.yaw,1.471)
}
