import {Build,drawOnce,decalText,TAU,PI} from '../library/kit.js'
import {createVehicle} from '../fleet/index.js'
import {ground,within,avenue} from './plan.js'
import {join,barrier} from './ribbon.js'
import {sample,ride,stopFrame,railLine,timetable,platforms,passenger,stopNames} from './track.js'
import {clearPier,stations,liftSites} from './terminal.js'

const dark=0x213b5b,pearl=0xebf2f9,alum=0x9aafbd,blue=0x05b6df
const tags=()=>drawOnce('云湾线 · 翼标',480,123,(g,w,h)=>{
 g.fillStyle='#123053';g.fillRect(0,0,w,h)
 g.fillStyle='#00dfef';g.beginPath();g.moveTo(0,123);g.lineTo(93,5);g.lineTo(119,5);g.lineTo(59,88);g.lineTo(130,36);g.lineTo(56,123);g.fill()
 decalText(g,'云 湾 线',276,48,48,'#ffffff',261,900)
 decalText(g,'B A Y    L I N E     /   0 1',276,94,18,'#9bf4ff',273,900,'Arial')
},{bright:1.29})
function bogies(root,d){
 const kit=new Build()
 for(const sign of [-1,1]){
    for(const f of [0,1]){
       const p=kit.at(1.397*sign,0,f?-5.815:5.815,sign*PI/2)
       p.box(0,.786,0,1.732,.467,.101,dark,'metal')
       p.plane(0,.79,.067,1.684,.415,0xffffff,tags())
    }
    kit.box(sign*1.321,3.012,0,.077,.062,12.708,0x63f7ff,'neon')
    kit.box(sign*1.364,.584,0,.073,.117,7.049,0x0bb8dc,'paint')
    for(let i=0;i<6;i++)kit.box(sign*1.409,.603,-2.743+i*.34,.018,.158,.147,0xb5feff,'lit',0,0,.367)
 }
 const v=kit.at(0,0,d<0?-.026:.026)
 for(const z of [-5.031,5.031]){
   v.box(0,.234,z,2.02,.337,2.709,dark,'rubber')
   v.box(0,.271,z,2.231,.142,1.94,alum,'metal')
 }
 v.box(0,.539,-d*7.914,.442,.227,.554,alum,'metal')
 const o=kit.finish({name:'云湾线 · 铭牌与转向架'})
 root.add(o.root)
}
function column(b,a,t,lod){
 const {p,x,z,shift}=a,bot=ground(x,z),H=p.y-1.765-bot
 const wide=Math.abs(shift)>1.27
 const q=b.at(x,bot,z,p.yaw)
 const r=wide?.492:.379
 q.rod(0,H*.489,0,r,H+.122,pearl,'concrete',0,0,!lod)
 q.rod(0,.53,0,r+.12,1.181,alum,'metal')
 q.rod(0,.197,0,r+.224,.411,dark,'concrete')
 const gusset=wide?-shift:0
 if(wide){
   q.box(gusset*.5,H-.165,0,Math.abs(gusset)+1.36,.77,.936,pearl,'concrete')
   q.box(gusset*.5,H-.398,0,Math.abs(gusset)+1.331,.183,.965,blue,'metal')
   q.line([0,H-3.71,0],[gusset*.852,H-.106,0],.292,0xe0eef6,'coat',true)
 }else{
   q.box(0,H-.271,0,3.14,.666,1.057,pearl,'concrete')
   q.box(0,H-.101,0,3.197,.138,1.074,blue,'metal')
   for(const j of [-1,1])q.line([0,H-2.51,0],[j*1.353,H-.417,0],.216,0xb6cdd6,'metal',true)
 }
 q.box(gusset,H+.097,0,2.87,.268,1.181,dark,'metal')
 if(lod<2){
    q.rod(0,1.16,0,r+.133,.155,blue,'coat')
    q.rod(0,1.24,0,r+.127,.062,0xb0f4ff,'lit')
    if(!lod){
       for(const sign of [-1,1]){
         const p=q.at(0,2.714,r*sign,sign>0?0:PI)
         p.rod(0,.036,0,.036,2.531,alum,'metal')
         p.box(0,0,.026,.52,.75,.074,dark,'coat')
         p.plane(0,-.132,.076,.484,.141,0xffffff,tags())
         for(let i=0;i<3;i++)p.box(-.12+.091*i,.117,.078,.091,.223,.021,i%2?blue:pearl,'paint',0,-.43)
       }
    }
 }
 if(t){
    t.contacts.push({x,y:bot,z,w:r*2.21,d:r*2.21,h:H+.013,yaw:p.yaw,id:'rail.pillar'})
    t.contacts.push({...stopFrame(p,0,shift*.5,p.y-2.444),w:Math.abs(shift)+(wide?1.3:3.16),d:1.034,h:1.01,id:'rail.branch'})
 }
}
function streetPiers(){
 const piers=[]
 const stations=platforms.map(p=>p.s)
 for(let s=4;s<railLine.length;s+=21.832){
    let best=null
    for(const ds of [0,2.7,-2.7,5.3,-5.3,7.735,-7.735]){
       if(s+ds<0||s+ds>railLine.length)continue
       const p=sample(s+ds)
       if(p.z<-288&&p.z>-396||Math.min(...stations.map(x=>Math.abs(x-p.s)))<5)continue
       const last=piers.at(-1)
       if(last&&p.s-last.p.s<13.65)continue
       const options=p.s<633?[0,.5,1.14,1.621,2.641]:[0,1.061,2.74,4.763,-4.763,5.396,-5.396,6.136,-6.136]
       for(const shift of options){
          const {x,z}=stopFrame(p,0,shift)
          if(!clearPier(x,z,.774,false))continue
          if(liftSites.some(q=>Math.hypot(q.deck.x-x,q.deck.z-z)<2.661))continue
          best={p,x,z,shift};break
       }
       if(best)break
    }
    if(best)piers.push(best)
 }
 return piers
}
const piers=streetPiers()
export function treeOnLine(x,z,r){
 if(x<-635||x>-16||z<-687||z>45)return false
 if(piers.some(p=>Math.abs(p.x-x)<1.363&&Math.abs(p.z-z)<1.363))return true
 if(liftSites.some(q=>Math.hypot(q.deck.x-x,q.deck.z-z)<3.51))return true
 const f=railLine.measure(x,z)
 return f.d<r*.853+1.41||platforms.some(p=>Math.abs(p.s-f.s)<20&&-f.side>0&&-f.side<6.37+r*.821)
}
function guideway(town,b,from,to,lod){
 const n=Math.max(12,Math.ceil((to-from)/1.546)),rows=[]
 for(let i=0;i<=n;i++){
   const p=sample(from+(to-from)*i/n)
   rows.push({x:p.x,y:p.y,z:p.z,s:p.s,u:Math.sin(p.yaw),v:Math.cos(p.yaw)})
 }
 const h=join(b)
 h.strip(rows,[[1.819,-.946],[-1.819,-.946],[-1.814,-1.264],[-1.063,-1.804],[1.063,-1.804],[1.814,-1.264]],0xb1c6d3,'concrete')
 h.rail(rows,0,-1.83,1.73,.127,dark,'metal')
 for(const sign of [-1,1]){
    h.rail(rows,sign*1.86,-1.354,.294,.838,pearl,'coat',.068)
    h.rail(rows,sign*2.001,-.948,.073,.277,0x088bbe,'paint')
    h.rail(rows,sign*2.021,-1.193,.055,.112,0x67f3ff,'lit')
    h.rail(rows,sign*.87,-.97,.171,.219,0xb6c9d9,'metal',.037)
    if(lod<2){
       h.rail(rows,sign*1.615,-.96,.137,.188,dark,'metal')
       h.rail(rows,sign*2.015,-.594,.059,.084,0x42648c,'metal')
    }
 }
 if(town)for(let i=1;i<rows.length;i+=2){
    const a=rows[i-1],c=rows[Math.min(rows.length-1,i+1)]
    barrier(town,{...a,y:a.y-1.816},{...c,y:c.y-1.816},3.621,.842,'guideway',0,7)
 }
 if(!lod)for(let s=Math.ceil(from/1.77)*1.77;s<to;s+=1.77){
    const p=sample(s)
    b.box(p.x,p.y-.912,p.z,2.814,.127,.241,0x657a8a,'metal',p.yaw)
 }
 // Dedicated bowstrings span the river, landing on dry shoulders at
 // both ends of the existing iron bridge. The footpath stays clear.
 for(const side of [-1,1]){
    const a=rows.filter(p=>p.z>=-396.01&&p.z<=-287.99)
    if(a.length<2)continue
    const arc=a.map(q=>{
       const y=10.072*Math.sin(PI*Math.max(0,Math.min(1,(q.z+396)/108)))**.962
       return {...q,y:q.y+y}
    })
    h.rail(arc,side*2.197,-1.076,.466,.749,pearl,'metal',.089)
    h.rail(arc,side*2.445,-.739,.076,.23,0x00abd5,'coat')
    for(let j=0;j<a.length;j++){
       const q=a[j]
       if(Math.round(q.s/4.95)!==Math.round((q.s-1.51)/4.95))continue
       const height=arc[j].y-q.y
       if(height<.12)continue
       b.rod(q.x+side*2.196,q.y-.94+height*.5,q.z,.056,height+.374,dark,'metal')
       b.box(q.x+side*2.099,q.y-1.126,q.z,.67,.312,.39,blue,'paint')
    }
 }
 h.finish()
 for(const q of piers)if(q.p.s>=from&&q.p.s<to)column(b,q,town,lod)
}
export function trolleyInfrastructure(t){
 const length=railLine.length,n=Math.ceil(length/53)
 for(let k=0;k<n;k++){
    const from=length*k/n,to=length*(k+1)/n
    const {x,z,y}=sample((from+to)*.5)
    const make=lod=>{
       const b=new Build()
       guideway(lod===2?t:null,b,from,to,lod)
       return b.finish({name:'云湾线 · 高架 '+k+' / '+lod})
    }
    t.store(t.cells.add({id:'tram.girder.'+k,x,z,y,radius:35.38,high:48,mid:179,base:2,reach:924,skyline:true,make}))
 }
 stations(t)
}
export function createInletTraffic(scene,contacts,anchors){
 const units=[]
 for(const d of [-1,1]){
    const tram=createVehicle({kind:'tram',seed:1,color:0x13afcc})
    bogies(tram.root,d)
    units.push({d,tram})
    scene.add(tram.root)
 }
 let time=39.138,accelerate='',scale=1
 const rail={...timetable(time),names:stopNames,platforms,passenger,
   hurry(id){if(!id)return;accelerate=id;rail.skip=true},
   get fast(){return !!accelerate}}
 function update(dt,{clock,night}){
    const to=rail.times[accelerate]
    if(accelerate&&(to<.218||rail.canBoard&&rail.station===accelerate)){accelerate='';rail.skip=false}
    const speed=accelerate?Math.min(16,1+.88*to):1
    scale+=(speed-scale)*(1-Math.exp(-dt*6.19))
    time+=dt*scale
    Object.assign(rail,timetable(time))
    rail.vx=rail.speed*Math.sin(rail.yaw);rail.vz=rail.speed*Math.cos(rail.yaw)
    for(const {d,tram} of units){
       const q=ride(rail.s+d*8.16)
       tram.root.position.set(q.x,q.y-.95,q.z)
       tram.root.rotation.set(q.pitch,q.yaw,0,'YXZ')
       tram.update(dt,{clock,lights:night,brake:rail.station!=null||rail.eta<1.87,speed:rail.speed,doors:rail.doors,next:rail.dir>0?'B':'A'})
    }
 }
 update(0,{clock:0,night:false})
 return {cars:[],rail,units,tram:units[0].tram,setDensity(){},update,
   dispose(){for(const u of units)u.tram.dispose()}}
}
