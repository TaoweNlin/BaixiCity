// Breeze line. All five stations share the platform and glass lift sections,
// with a per-stop wayfinding colour and a curved stopping face.
import {Build,drawOnce,PI,TAU,decalText} from '../library/kit.js'
import {sample,stopFrame,platforms,carBase} from './track.js'
import {ground,pointInRing,drawing,avenue} from './plan.js'
import {trace,join,beam,barrier,balustrade} from './ribbon.js'
const white=0xf8fdff,azure=0x13caf4,dark=0x1d354e,pearl=0xd1e1ec,gold=0xffcc47
const colors=[0x44bd82,0x2365d0,0xff7136,0x1ca6c7,0xf35383]
const english=['SHANGTING','LIUTING','NEON BAY','WHITE SAIL','HAITANG']
function wayfinding(station,large=false){
 const id=station.number-1
 return drawOnce('云湾线 · '+id+' / '+large,768,224,(ctx,w,h)=>{
    const c='#'+colors[id].toString(16).padStart(6,'0')
    ctx.fillStyle='#112847';ctx.fillRect(0,0,w,h)
    ctx.fillStyle=c;ctx.fillRect(0,0,w,13)
    ctx.beginPath();ctx.roundRect(26,39,129,128,61);ctx.fill()
    ctx.fillStyle='#142b4d';ctx.beginPath();ctx.arc(90,103,51,0,TAU);ctx.fill()
    decalText(ctx,station.code,90,106,56,'#f6fff1',97,900,'Arial')
    decalText(ctx,station.title,322,82,87,'#f3fbfe',243,900)
    decalText(ctx,english[id],322,153,25,'#bdf6ff',264,800,'Arial')
    decalText(ctx,large?'云湾电车':'云湾线',604,73,37,'#ffdc7c',201,900)
    decalText(ctx,large?'↑ 乘车层':'上庭   ⇄   海棠',604,139,large?33:25,'#f9ffff',207,740)
    ctx.strokeStyle='#7c9cb4';ctx.lineWidth=5
    ctx.beginPath();ctx.moveTo(36,199);ctx.lineTo(731,199);ctx.stroke()
    for(let j=0;j<5;j++){
       ctx.fillStyle=j===id?c:'#fff'
       ctx.beginPath();ctx.arc(36+j*173.75,199,j===id?14:7,0,TAU);ctx.fill()
    }
 },{bright:1.27})
}
const building=drawing.houses.map(h=>({h,x:h.outline.map(p=>p[0]),z:h.outline.map(p=>p[1])})).map(({h,x,z})=>({h,x0:Math.min(...x)-.79,x1:Math.max(...x)+.79,z0:Math.min(...z)-.79,z1:Math.max(...z)+.79}))
export function clearPier(x,z,r=.73,tree=true){
 if(avenue(x,z,r))return false
 if(building.some(b=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1&&pointInRing(x,z,b.h.outline)))return false
 if(tree&&drawing.trees.some(([X,Z,d])=>Math.abs(X-x)<2.25&&Math.abs(Z-z)<2.25))return false
 return !drawing.icons.some(a=>Math.abs(a.x-x)<19&&Math.abs(a.z-z)<23&&pointInRing(x,z,a.outline))
}
export const liftSites=platforms.map((station,i)=>{
 const order=[-14.7,14.7,-8.188,8.188,.33,16.3,-16.3]
 let chosen
 for(const pick of order){
    const deck=sample(station.s+pick,5.164),axis=deck.yaw
    const a=stopFrame(deck,0,2.276),b=stopFrame(deck,0,-1.717)
    if(!chosen||clearPier(deck.x,deck.z,.997,false)&&clearPier(a.x,a.z,.41,false))chosen={deck,axis,a,b,pick}
    if(clearPier(deck.x,deck.z,.997,true)&&clearPier(a.x,a.z,.41,true))break
 }
 const {deck,axis,a,b,pick}=chosen
 const stop=station.code,title=station.title+'站',y=station.y
 const land=ground(a.x,a.z)
 const street={...a,name:'lift',stop,y:land,yaw:axis-PI/2,title:'搭乘云湾线 · '+title,action:'lift',label:title,platform:false}
 const platform={...b,name:'lift',stop,y,yaw:axis+PI/2,title:'电梯 · 回到街面',action:'lift',label:title,platform:true}
 return {deck,street,platform,station,pick}
})
function lift(b,item,col,lod){
 const {deck,street,platform}=item
 const z=deck.z,x=deck.x,y=item.station.y,g=street.y
 const base=b.at(x,g,z,deck.yaw)
 const L=y-g+3.298
 base.box(0,L*.5-.067,0,1.683,L+.215,2.732,0x466e99,'glass')
 base.box(0,L+.056,0,2.018,.313,3.016,white,'coat')
 base.box(0,L-.18,0,1.842,.234,2.872,col,'lit')
 base.solid(0,0,1.788,2.745,L+.18,-.123,'lift.shaft')
 for(const sign of [-1,1]){
    for(const end of [-1,1]){
       base.box(sign*.842,L*.5,end*1.336,.10,L,.114,pearl,'metal')
       if(lod<2)base.box(sign*.904,L*.503,end*1.329,.046,L-.12,.057,col,'lit')
    }
    for(let h=1.68;h<L;h+=2.326)base.box(0,h,sign*1.377,1.775,.094,.067,pearl,'metal')
    const p=base.at(sign*.873,sign===1?0:y-g,0,sign*PI*.5)
    p.box(0,1.365,0,2.581,2.761,.117,dark,'paint')
    for(const j of [-1,1]){
       p.box(j*.493,1.216,.083,.953,2.409,.077,0x839eb5,'metal')
       p.box(j*1.067,1.284,.119,.096,2.532,.147,col,'lit')
       p.box(j*.495,1.657,.127,.499,.581,.068,0x213c5c,'glass')
    }
    if(lod!==2){
       p.box(0,2.763,.099,2.573,.812,.167,dark,'metal')
       p.plane(0,2.769,.189,2.468,.728,white,wayfinding(item.station,true))
       p.box(1.178,1.171,.158,.127,.36,.121,pearl,'metal')
       p.box(1.178,1.198,.227,.049,.061,.018,azure,'neon')
    }
 }
}
function bay(b,item,lod){
 const {station}=item
 const r=station.s,y=station.y,k=station.number-1,col=colors[k]
 const path=[]
 for(let j=-9;j<=9;j++){
    const {x,z,yaw}=sample(r+j*2.054)
    path.push({x,y,z,u:Math.sin(yaw),v:Math.cos(yaw),s:j*2.054})
 }
 const p=join(b)
 // positive platform offset is the right hand side of travel (-local d)
 p.strip(path,[[-1.51,0],[-6.166,0],[-6.166,-.351],[-5.84,-.62],[-1.553,-.594]],0xe1e9ec,'stone')
 p.rail(path,-3.89,-.781,4.42,.24,dark,'metal',.061)
 p.rail(path,-1.782,.004,.337,.013,gold,'tactile')
 p.rail(path,-2.071,.008,.069,.011,0xffffe6,'lit')
 p.rail(path,-6.139,-.219,.209,.308,col,'coat',.036)
 p.rail(path,-6.11,.039,.087,1.071,0x68cbe9,balustrade())
 p.rail(path,-6.1,1.081,.136,.088,white,'metal')
 p.strip(path,[[-1.224,3.823],[-2.359,4.046],[-3.374,4.182],[-5.239,4.06],[-6.879,3.552],
   [-6.84,3.393],[-5.327,3.756],[-3.375,3.94],[-2.326,3.815],[-1.273,3.592]],white,'coat')
 p.rail(path,-1.259,3.603,.131,.179,col,'paint',.025)
 p.rail(path,-6.814,3.412,.218,.179,col,'paint',.035)
 if(lod<2){
    p.rail(path,-4.049,4.162,.873,.047,0xa5e6f5,'glass')
    p.rail(path,-2.154,3.71,.221,.064,0xe5ffff,'lit')
    p.rail(path,-5.372,3.643,.124,.057,0xe5ffff,'lit')
    p.rail(path,-6.162,.203,.129,.284,0xa4c7d8,'metal')
 }
 p.finish()
 for(const dir of [-1,1]){
    const t=sample(r+18.37*dir,3.807),u=b.at(t.x,y,t.z,t.yaw)
    u.box(0,.56,0,4.465,1.128,.086,0x65bbe3,balustrade())
    u.box(0,1.117,0,4.583,.083,.118,dark,'metal')
    for(const j of [-1,0,1])u.box(2.21*j,.574,0,.065,1.154,.104,pearl,'metal')
 }
 for(let j=-4;j<=4;j++){
   const s=r+4.55*j,t=sample(s)
   const q=b.at(t.x,y,t.z,t.yaw)
   const column=Math.abs(4.55*j-item.pick)>1.7
   if(column){
     q.box(5.821,1.862,0,.193,3.798,.19,dark,'metal')
     q.line([5.869,1.526,0],[3.623,3.985,0],.074,white,'coat',true)
     q.line([5.904,2.639,0],[6.59,3.407,0],.061,pearl,'metal',true)
     if(!lod){
       q.box(5.832,.64,0,.268,1.286,.246,pearl,'metal')
       q.box(5.649,.64,0,.046,.935,.072,col,'lit')
     }
   }
   if(lod===2)continue
   if(Math.abs(j)===2||j===0){
     const a=q.at(4.471,2.817,0)
     a.box(0,0,0,.146,.931,3.21,dark,'metal')
     for(const sign of [-1,1]){
       a.plane(.081*sign,0,0,3.127,.904,white,wayfinding(station),sign*PI/2)
       a.box(0,.676,sign*1.381,.066,.779,.062,dark,'metal')
     }
   }
   if(lod===0&&j%2===1&&column){
      for(const k of [-1,1]){
         q.box(5.301,.473,k*.766,.557,.118,.723,pearl,'metal')
         q.box(5.576,.77,k*.766,.067,.584,.723,col,'paint',0,0,-.123)
         q.box(5.345,.241,k*.766,.216,.482,.364,dark,'metal')
      }
   }
 }
 lift(b,item,col,lod)
 for(const center of [-8.16,8.16]){
   const p=carBase(station,center)
   const q=b.at(p.x,y,p.z,p.yaw)
   for(const u of [-3.8,3.8]){
      for(const sign of [-1,1]){
        q.box(2.244,.024,u+sign*.819,1.191,.018,.077,0xffd34e,'paint')
        if(!lod)q.box(2.248,.031,u+sign*.548,.266,.018,.092,white,'lit',sign*.62)
      }
   }
 }
}
export function stations(town){
 for(const item of liftSites){
   const {deck,street,platform,station}=item
   const {s,x,z,y,code}=station
   town.anchors.push(street,platform)
   for(const d of [-8.16,8.16]){
      const q=carBase(station,d)
      for(const u of [-3.8,3.8]){
         town.anchors.push({...stopFrame(q,u,2.426,y),name:'board',offset:d+u,action:'board',stop:code,title:'云湾电车 · 上车',yaw:q.yaw-PI/2})
      }
   }
   for(const j of [-2,0,2]){
      const p=sample(s+j*6.868,3.674)
      town.anchors.push({...p,name:'light',y:y+2.941,fixture:'canopy',reach:6.98,power:13.753,color:0xffe8bf})
   }
   for(let i=-9;i<9;i++){
      const a=sample(s+i*2.054,3.83),d=sample(s+(i+1)*2.054,3.83)
      barrier(town,{...a,y:y-.699},{...d,y:y-.699},4.61,.693,'platform',0,7)
      barrier(town,{...a,y:y+3.564},{...d,y:y+3.564},5.128,.508,'station.roof',0,7)
   }
   const make=lod=>{
      const b=new Build()
      bay(b,item,lod)
      return b.finish({name:'云湾电车 · '+station.title+' / '+lod})
   }
   town.store(town.cells.add({id:'tram.stop.'+code,x,z,y,radius:23.5,base:2,high:71,mid:188,reach:666,skyline:true,make}))
 }
}
