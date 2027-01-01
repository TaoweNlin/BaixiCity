import {BufferGeometry,Float32BufferAttribute} from 'three'
import {lane,west,east,step,landings} from './route.js'
import {PI,drawOnce,decalText,seeded} from '../kit.js'
import {finish} from '../../pipeline/finish.js'

const paint=0xefe2be
export function coastMark(n){
 return drawOnce('bay13/walk/'+n,768,192,(g,w,h)=>{
    g.clearRect(0,0,w,h)
    g.fillStyle='#ffeac3'
    for(const dx of [8,77]){
       g.beginPath()
       for(const [x,y]of [[0,37],[41,37],[93,95],[41,153],[0,153],[49,95]])g.lineTo(x+dx,y)
       g.closePath();g.fill()
    }
    decalText(g,'BAY  05',338,76,70,'#fff1d1',304,900,'Arial')
    decalText(g,'SOUTH   /   南  湾',341,134,34,'#ffe3a9',296,800)
    g.fillRect(499,31,5,127)
    decalText(g,(n/1000).toFixed(1),634,89,81,'#fff4d6',198,800,'Arial')
    decalText(g,'K  M',634,148,31,'#fff0d4',167,800,'Arial')
    g.globalCompositeOperation='destination-out'
    const r=seeded(7614+n)
    for(let k=0;k<2596;k++)g.fillRect(r()*w,r()*h,r()*4.22,.41+1.183*r())
 },{unlit:false,transparent:true})
}
// Keep these bays on the same survey as the running route and the road.
// The inner paving limit follows the actual kerb of the west collector.
export function pavingCoast(road){
 const stops=[]
 if(road)for(let t=0;t<66;t+=.475)stops.push(road.at(t,-road.w*.5-.214))
 function kerb(x){
   if(!stops.length||x>stops[0].x)return 64.1
   for(let i=1;i<stops.length;i++){
     const a=stops[i-1],b=stops[i]
     if(x>=b.x)return Math.max(64.1,a.z+(b.z-a.z)*(x-a.x)/(b.x-a.x))
   }
   return 64.1
 }
 const shape=x=>{
   const p=lane(x),t=step(x,275,landings.end)
   const open=step(x,landings.start,-203.8),z=p.z,r=p.r*open,w=p.kerb*open
   const inner=z-r,outer=z+r,lip=inner-w,rim=outer+w
   // Fan out into the two different public squares. Keep a tangent at
   // each end, including the change from paving to the timber promenade.
   const front=Math.max(kerb(x),64.1+(lip-64.1)*t)
   const end=rim+(77.427-rim)*(1-t)
   const edge=step(x,232,327)
   const wall=rim+(84-.383*step(x,212.5,227)-rim)*(1-step(x,318,landings.end))
   return {x,z,r,lip,inner,outer,rim,front,end,wall,
      garden:front+Math.max(0,Math.min(lip,67.291)-front),
      gutter:front+Math.max(0,Math.min(lip,67.4)-front),
      inset:end+.135*(1-t),walk:Math.min(wall,79.14+(wall-79.14)*edge),
      curb:Math.min(wall,82.833+(wall-82.833)*edge)}
 }
 const range=(a,b,n)=>Array.from({length:n},(_,i)=>a+(b-a)*i/n)
 const row=[...range(west,-157,96),...range(-3,10,36),10,...range(37,49,36),49,
   ...range(east,landings.end,115),landings.end].map(shape)
 return {row,shape}
}
function ribbon(b,row,lower,upper,y,tint,mat){
 const g=new BufferGeometry(),p=[],uv=[],idx=[]
 let previous=false
 for(const a of row){
    const x=a.x,i=p.length/3
    const l=lower(a),h=Math.max(l,upper(a)),live=h-l>.0001
    for(const z of [l,h]){
       p.push(x,y,z);uv.push((x-west)*.5,-z*.5)
    }
    if(i){
       if(previous)idx.push(i-2,i-1,i)
       if(live)idx.push(i,i-1,i+1)
    }
    previous=live
 }
 g.setAttribute('position',new Float32BufferAttribute(p,3))
 g.setAttribute('uv',new Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 b.put(g,0,0,0,1,1,1,tint,mat)
}
export function tidewalk(b,road){
 const {row,shape}=pavingCoast(road)
 const tile=finish('sandstone'),stone=finish('granite'),brick=finish('bricks')
 const drain=0x394a4c
 // The foundation lies below the asphalt, including the last street bend.
 b.box(0,-.96,74.05,east-west,1.767,19.9,0xabaaa0,'stone')
 const lay=(a,c,color,mat)=>ribbon(b,row,p=>p[a],p=>p[c],.005,color,mat)
 lay('front','garden',0xe2dbcc,brick)
 lay('garden','gutter',0xa8a290,stone)
 lay('gutter','lip',0xf8eddf,tile)
 lay('lip','inner',0xf6dfaf,stone)
 lay('inner','outer',0x558595,'asphalt')
 lay('outer','rim',0xf2dbab,stone)
 lay('rim','end',0xe9e2d4,brick)
 lay('end','inset',0xbdb1a7,stone)
 lay('inset','walk',0xe7d4be,tile)
 lay('walk','curb',0xf9ead7,stone)
 lay('curb','wall',0xd2b687,tile)
 for(const side of [-1,1]){
   const edge=p=>p.z+side*Math.max(p.r-.082,0)
   const half=p=>Math.min(.021,p.r*.079)
   ribbon(b,row,p=>edge(p)-half(p),p=>edge(p)+half(p),.011,paint,'paint')
 }
 b.box((234-168)*.5,.007,67.321,402,.006,.038,drain,'metal')
 b.box((240+west)*.5,.007,77.476,240-west,.006,.038,drain,'metal')
 for(let k=-18;k<=28;k++){
    const x=k*11.52,p=shape(x)
    for(const [a,c] of [[p.gutter+.016,p.lip-.019],[p.rim+.019,p.end-.009],[p.walk+.15,p.curb-.061]]){
       if(c>a+.067)b.box(x,.006,(a+c)*.5,.042,.006,c-a,0x897e70,'stone')
    }
    if(x< -168||x>232)continue
    b.box(x,.009,67.348,1.405,.013,.146,0x374042,'grate')
    for(let j=0;j<13;j++)b.box(x+(j-6)*.098,.017,67.349,.036,.006,.139,0x7b8382,'solid')
 }
 // Tactile thresholds at the transition between the route and shared plazas.
 for(const [x,sg] of [[-202.722,-1],[346.876,1]]){
    for(let i=0;i<4;i++){
      const p=lane(x+sg*i*.524)
      b.box(p.x,.012,p.z,.069+.037*i,.006,p.r*1.53,paint,'paint')
    }
 }
 // Measure along the arc, not along X, for the five-metre studs and
 // hundred-metre distance markings. The plaques face along the route.
 let dist=0,next=0,prev=lane(-200)
 for(let j=0;j<=10880;j++){
    const x=j*.05-200,p=lane(x)
    dist+=Math.hypot(x-prev.x,p.z-prev.z);prev=p
    if(dist<next)continue
    const yaw=-Math.atan2(lane(x+.05).z-lane(x-.05).z,.1)
    if(next%100===0)b.plane(x,.019,p.z,2.923,.731,0xffffff,coastMark(next),yaw,-PI*.5)
    else for(const s of [-1,1]){
       const d=(p.r-.249)*s
       b.box(x+d*Math.sin(yaw),.011,p.z+d*Math.cos(yaw),.039,.008,.133,paint,'paint',yaw)
    }
    next+=5
 }
}
