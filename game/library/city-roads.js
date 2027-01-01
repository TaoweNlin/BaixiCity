import {loopClearance} from './interchange.js'
import {lampTrack} from './road-beams.js'
import {RoadMesh,avenueLight} from './avenue.js'
import {PI,TAU,Build,drawOnce,decalText,seeded} from './kit.js'
import {finish} from '../pipeline/finish.js'
import {streetlight,trafficLight,bollard} from './street.js'
import {manhole} from './curve-road.js'
import {fencePanel} from './detail.js'
import {arbor,scatter} from './arbor.js'
import {plantBed} from '../pipeline/understory.js'
const white=0xe8eee7,black=0x263448,yellow=0xfac35d,metal=0x54616b,green=0x246555
const oblique=t=>Math.PI*.5-t
const joint=(b,line,s,n=0,y=0,yaw=0)=>{
 const p=line.at(s,n)
 const elevation=line.elevation
 const q=b.at(p.x,(elevation?elevation(p.x,p.z):p.y)+y,p.z,p.yaw+yaw)
 if(elevation){
   const a=q.xf.elements
   // Shear the mark or footing onto the grade. Upright posts stay plumb.
   const gx=elevation(p.x+.5,p.z)-elevation(p.x-.5,p.z)
   const gz=elevation(p.x,p.z+.5)-elevation(p.x,p.z-.5)
   a[1]=a[0]*gx+a[2]*gz;a[9]=a[8]*gx+a[10]*gz
 }
 return q
}
const degree=k=>k*Math.PI/180
function pathMark(b,type,turn){
 const h=2.391
 const p=b.at(0,0,0,turn>0?0:PI)
 const c=0xecf0e9
 p.box(0,0,0,2.47,.004,.211,c,'paint')
 if(type!==2)for(const s of [-1,1])p.box(.944,0,.227*s,.991,.004,.185,c,'paint',s*.547)
 if(type){
   const v=type===1?1:-1
   p.box(-.317,0,.386*v,.182,.004,.782,c,'paint')
   for(const s of [-1,1])p.box(-.317+s*.152,0,.701*v,.148,.004,.684,c,'paint',-.539*v*s)
 }
}
function crossing(b,r,p,left,right,lod){
 const half=r.w*.5,s=p.s,margin=p.half
 if(r.lane===1||p.other?.lane===1||r.type==='rural')return
 for(const v of [-1,1]){
  const u=s+v*margin
  if((v===1&&u>r.length-2.611)||(v===-1&&u<2.611))continue
  const t=joint(b,r,u)
  const bars=Math.floor((r.w-.67)/.786)
  for(let j=0;j<bars;j++)t.box(.111*v,-.033,(j-(bars-1)*.5)*.786,2.364,.005,.422,white,'paint')
  t.box(v*1.984,-.033,-v*r.w*.261,.249,.005,half-.328,white,'paint')
  for(const side of [-1,1]){
    const offset=side*(half+.771)
    const q=joint(b,r,u,offset)
    q.box(.469*v,.001,0,2.913,.006,.707,0xffffff,finish('alert'))
    q.box(1.967*v,.001,side*.821,.338,.008,2.139,0xffffff,finish('guide'),0)
    q.box(.083*v,-.037,-side*.186,3.148,.014,.936,0xaaaab0,'stone',0,0,-side*.021)
    if(!lod&&r.priority>1&&p.other?.priority>1&&v===1&&side===1){
      const f=joint(b,r,u+2.88*v,side*(half+.596),0,Math.PI/2)
      trafficLight(f,{axis:Math.abs(r.at(u).tx)>.62?'ew':'ns'})
    }
  }
 }
}
// The return shares the same two material buffers as the adjoining streets.
// Keep the asphalt, island kerbs, edge lines and night lamp weights on one
// survey. A circular inner bend needs much shorter spans than a straight.
function drawReturn(r,base){
 const h=r.w*.5
 const posts=[3.69,17.77,31.558].map(s=>({s,side:1}))
 base.lamps=lampTrack(r.length,h,posts);base.elevation=null
 base.sample=s=>{
   const p=r.at(s),scale=r.halfAt(s)/h
   p.nx*=scale;p.nz*=scale
   return p
 }
 const y=-.04529,end=r.length
 base.plane(0,end,-h-.038,h+.038,y,0x555862,'asphalt',.38)
 base.plane(0,end,-.079,.079,y+.0049,yellow,'stripe',.38)
 for(const side of [-1,1]){
   const k=side*h
   base.plane(0,end,k-side*.486,k-side*.375,y+.0049,white,'stripe',.38)
   base.wall(0,end,k-.091,k+.091,y-.025,.087,0xc3c2b9,'concrete',.38)
   // Narrow verge inside the turning island. No folded inner quads.
   const edge=side>0?1.135:.433
   base.plane(0,end,k+.067*side,k+side*edge,.0068,0xb6b3ad,'stone',.38)
   base.plane(0,end,k+.163*side,k+side*.232,.0095,0x78878b,'concrete',.38)
 }
 base.lamps=null;base.sample=r.at
}
// Road geometry is independent of street furnishings. Only the paths used by
// both street meshes and the navigation query are allowed to place crossings.
export function roadsLayer(lines,{lod=0,name='街道',network,pavement,quayRoad}={}){
 const b=new Build(),ribbon=new RoadMesh()
 let number=0
 for(const r of lines){
  const half=r.w*.5,k=number++,rural=r.type==='rural'
  const surface=-.046+.00061*r.priority-k*.000012
  ribbon.sample=r.at;ribbon.elevation=r.elevation
  const base=pavement||ribbon
  base.sample=r.at;base.elevation=r.elevation
  base.lamps=lampTrack(r.length,half,posts(r,k,network))
  const step=rural?1.812:1.988
  const tint=r.lane===1?0x696570:rural?0x605c61:k%4===1?0x50535d:0x555862
  const full=r.length
  base.plane(0,full,-half-.042,half+.042,surface,tint,'asphalt',step)
  // A broad, lower backing joins short corner fillets, driveways and aprons.
  if(r.walk>0)ribbon.plane(0,full,-half-r.walk,half+r.walk,surface-.009-.000019*k,rural?0x978674:0xb6b9bd,rural?'asphalt':'stone',step)
  for(const [start,end] of r.intervals(1.453)){
   if(end-start<.339)continue
   const edgeY=.00038+r.priority*.0009
   const s0=start+.056,s1=end-.056
   const y=surface+.0046
   for(const side of [-1,1]){
    const n=half*side
    if(!rural){
     ribbon.plane(start,end,n,side*(half+r.walk),edgeY,k%3===1?0xb9b3ae:0xb6b1af,'stone',step)
     ribbon.wall(start,end,n-.104,n+.104,surface-.025,.082,0xb6b3ad,'concrete',step)
     const slope=side*(half+.135)
     ribbon.plane(start,end,slope,side*(half+.186),edgeY+.002,0x7c8284,'concrete',step)
     if(!lod&&r.walk>2.73){
       for(let g=start+5.244;g<end-1.675;g+=15.42){
         const p=joint(b,r,g,n-side*.239)
         p.box(0,-.034,0,.823,.015,.251,black,'grate')
         for(let j=0;j<12;j++)p.box(.0644*(j-5.5),-.025,0,.015,.012,.226,metal,'metal')
       }
     }
     // Shallow, flush wayfinding route inside the kerb.
     if(r.walk>3.77){
       const off=half+Math.min(2.312,r.walk*.527)
       ribbon.plane(start,end,side*(off-.145),side*(off+.145),edgeY+.005,0xf0c367,'tactile',step)
     }
    }
    if(r.lane===1)continue
    base.plane(s0,s1,side*(half-.486),side*(half-.375),y,white,'stripe',step)
    if(r.lane>=4)for(let s=s0+1.626;s<s1-.933;s+=6.23){
      base.plane(s,Math.min(s+2.977,s1),side*(half*.5-.071),side*(half*.5+.071),y,white,'stripe')
    }
    if(end-start>25.44&&!rural&&r.lane>2&&!lod){
      const p=joint(b,r,side>0?s1-6.179:s0+7.091,side*half*.683,y+.003)
      pathMark(p,side<0?1:0,side)
    }
   }
   if(r.lane===1)continue
   if(r.lane>=4){
    for(const j of [-.119,.119])base.plane(s0,s1,j-.046,j+.046,y,yellow,'stripe',step)
   }else if(rural){
    for(let s=s0+.961;s<s1-.498;s+=7.43)base.plane(s,Math.min(s+3.118,s1),-.07,.07,y,white,'stripe',step)
   }else base.plane(s0,s1,-.081,.081,y,yellow,'stripe',step)
   if(!lod&&end-start>26.719&&!rural){
     const p=joint(b,r,start+(end-start)*.641,-half*.51,surface)
     manhole(p,1)
   }
  }
  if(!lod)for(const j of r.junctions)crossing(b,r,j,null,null,lod)
 }
 if(quayRoad)drawReturn(quayRoad,pavement||ribbon)
 const fixtures=b.finish({name,shadows:true})
 fixtures.root.add(ribbon.finish(name+' / 铺装'))
 return fixtures
}
function wayfinding(b,x,y,z,length,title,number,angle){
 const ward=drawOnce('alley/'+title+'/'+number,768,198,(g,w,h)=>{
   g.fillStyle='#164459';g.fillRect(0,0,w,h)
   g.fillStyle='#e2e9df';g.fillRect(11,11,w-22,h-22)
   g.fillStyle='#096567';g.fillRect(19,19,w-38,h-38)
   g.fillStyle='#ffcb65';g.fillRect(28,28,139,142)
   decalText(g,number,97,105,59,'#1a3545',131,900,'Arial')
   decalText(g,title,427,94,87,'#f8f5ed',462,760)
   g.fillStyle='#f7f3cf';g.beginPath();g.moveTo(667,48);g.lineTo(726,98);g.lineTo(667,148);g.lineTo(682,98);g.fill()
 },{unlit:false})
 const p=b.at(x,y,z,angle)
 p.box(0,0,0,length,.513,.099,black,'paint')
 for(const side of [-1,1]){
   p.plane(0,0,side*.052,length,.508,0xffffff,ward,side<0?PI:0)
   p.box(length*.489*side,0,.051,.019,.476,.019,metal,'metal')
 }
}
function posts(r,index,network){
   const seats=[]
   if(r.lane===1||r.type==='rural')return seats
   const rng=seeded(3407+Math.round(r.length*11)+index),half=r.w*.5
   let counter=0
   for(const [start,end] of r.intervals(4.175)){
    if(end-start<7.56)continue
    const wide=r.lane>=4
    for(let s=start+2.431+rng()*2;s<end-2.901;s+=(wide?17.211:18.81)+5.124*rng()){
      const side=counter++%2?-1:1
      const n=side*(half+.814)
      if(network){
        const p=r.at(s,n),lane=network.hit(p.x,p.z)
        if(!loopClearance(p.x,p.z,p.y,p.y+(wide?8.48:6.52),.314))continue
        if(lane&&lane.line!==r&&Math.abs(lane.lateral)<lane.line.w*.5+1.3)continue
        // Bridge mouths need an uninterrupted sightline and tactile strip.
        if(Math.min(Math.abs(p.z+292),Math.abs(p.z+392))<8.514)continue
      }
      seats.push({s,side,n,wide,height:wide?7.621:5.886+rng()*.327,marker:counter%4===1})
    }
   }
   return seats
}
export function streetscape(lines,{lod=0,name='街道配套',network}={}){
 const b=new Build()
 for(const [index,r] of lines.entries()){
   for(const {s,side,n,wide,height,marker} of posts(r,index,network)){
      const angle=side<0?0:PI
      const t=joint(b,r,s,n,0,angle)
      if(wide)avenueLight(t.at(0,0,0,-PI*.5),{height})
      else streetlight(t,{height,flag:false,color:side<0?0xffdec4:0xffd198})
      if(!lod&&marker)wayfinding(t,.733,3.421,.027,1.751,r.name,'E'+(index+1),.017)
   }
 }
 return b.finish({name})
}
