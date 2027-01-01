// Blue for municipal lines, saffron for airport transfers. One-way bus
// apron and two crossings share the survey's exact passenger desire line.
import {drawing,frame} from '../plan.js'
import {waterMaterial} from '../../shops/research/fountain/material.js'
import {PI,turn,Pad,seq,mix,rounded,arc,pipe,blue,mist,ink,sea,light,sun,coral,steel,frost,azure} from './skin.js'
import {Mark,amber,chalk,cool,edgeBlue,gravel,grim,joint,pale,pool,wash} from './marking.js'
import {sign} from './livery.js'

const way=drawing.ways.find(w=>w.name==='白浪客运进站道')
const f=frame(way.points)
const road=0x71829a,wing=0x4387c8,silver=0xd9dee2,sand=0xe1d5bd,sky=0x6ac9d0,cove=0x316279
function service(m,a,c){
 const start=f.at(a),end=f.at(c)
 const pts=[[start.x,start.z],...f.lines.filter(q=>q.s>a+.001&&q.s<c-.001).map(k=>[k.x,k.z]),[end.x,end.z]]
 m.band(pts,8.37,road,.008)
 m.band(pts,.182,chalk,.022,3.823)
 m.band(pts,.161,chalk,.023,-3.823)
 for(let i=14;i<c;i+=5.47){
    if(i<a||Math.abs(i-78.36)<5.7||Math.abs(i-227.523)<5.7)continue
    const q=f.at(i)
    m.block(q.x,q.z,.124,2.508,chalk,.026,q.yaw)
 }
 for(const s of [22,42,64,104,131,156,177,201,248,273,302]){
    if(s<a||s>=c)continue
    const q=f.at(s,1.83)
    m.arrow(q.x,q.z,1.474,3.207,q.yaw,chalk,.029)
    if(!m.lod){
      const v=f.at(s-2.66,1.83)
      m.vee(v.x,v.z,1.368,.858,v.yaw,chalk,.028)
    }
 }
}
function crossing(m,z){
 // The 5.6 m passage remains unobstructed from the welcome axis to the
 // departures doors, with tactile paving on the two approaches.
 m.block(862,z,6.238,7.368,wing,.017)
 for(let j=0;j<7;j++)m.block(862,z+(j-3)*1.038,5.723,.504,chalk,.039)
 for(const s of [-1,1]){
    m.block(862,z+4.274*s,5.636,.422,amber,.037)
    if(m.lod<2){
       for(let j=0;j<18;j++)m.block(862+.301*(j-8.5),z+4.274*s,.088,.218,chalk,.046)
    }
 }
 const side=z<0?1:-1
 m.block(862+side*5.34,z,.295,7.38,chalk,.031)
 for(const k of [-1,1])m.vee(862+side*6.773,z+1.83*k,1.375,1.183,-side*PI/2,amber,.038)
}

function concourse(m){
 const line=[[848,-46.34],[848,-30],[858.544,-17.95]]
 m.band(line,4.924,silver,.009)
 for(const k of [-1,1])m.band(line,.24,sky,.021,2.241*k)
 m.band(line,.266,amber,.029,-.834)
 m.vee(848.683,-39.363,1.769,1.48,0,pool)
 m.vee(848.683,-36.813,1.769,1.48,0,pool)
 m.block(862,7.498,5.576,33.532,silver,.011)
 for(const k of [-1,1])m.line(862+k*2.571,-9.279,862+k*2.571,24.251,.227,sky,.019)
 // The wave inlay links the four city platforms to both ferry entrances.
 const wave=seq(29,t=>[822+t*72,7.481+1.664*Math.sin(t*turn+.34)])
 m.band(wave,1.669,sand,.013)
 m.band(wave,.152,chalk,.019,-.742)
 m.band(wave,.152,chalk,.019,.742)
 if(m.lod===0){
    for(let x=833.216;x<876.8;x+=2.718){
       m.block(x,.221,1.842,.085,gravel,.012)
       m.block(x,16.821,1.842,.085,gravel,.012)
    }
 }
 m.block(861.219,7.5,.28,33.47,amber,.032)
 for(const z of [-4.711,1.317,14.78,20.228]){
    m.vee(862.892,z,1.722,1.557,0,pool,.031)
 }
 m.panel(rounded(842,5,7.074,7.036,3.401,m.lod===2?3:8),pale,.017)
 m.rim(842,5,3.283,.149,pool,.032)
 m.frame(841.5,12.5,21.214,3.41,.193,wing,.024)
 m.frame(871.5,3.5,13.206,3.41,.193,cool,.024)
 m.block(841.5,12.5,21.04,3.239,silver,.017)
 m.block(871.5,3.5,13.02,3.236,silver,.017)
}
function arrivals(m){
 m.band([[804.25,33.177],[845.827,36.512],[862.003,36.512],[897.838,37.027],[914.524,41.201]],.288,sky,.022)
 m.band([[844.988,39.842],[844.988,37.931],[847.24,35.637],[859.826,35.637],[861.219,34.184],[861.219,33.613]],.286,amber,.032)
 m.band([[861.219,34.135],[858.625,36.78],[856.092,36.78],[855.341,37.542],[855.341,39.768]],.186,amber,.031)
 for(const [x,z,yaw,color] of [[846.319,38.81,0,pool],[853.976,38.81,PI,wing],[867.443,36.082,-PI*.5,pool],[839.426,36.082,PI*.5,pool]]){
    m.arrow(x,z,1.359,2.268,yaw,color,.043)
 }
 // Bands resume behind the hall at the two passenger pier doors.
 for(const x of [825,883]){
    const tint=x===825?pool:wing
    for(const s of [-1,1])m.block(x+s*1.819,75.512,.138,4.205,tint,.028)
    m.vee(x,75.157,1.514,.892,0,tint)
    m.vee(x,76.369,1.514,.892,0,tint)
 }
}

function jets(b,m,lod){
 const x=822.5,z=41,n=lod===2?3:6
 // A flush jet court with linear drains, set entirely inside the pool
 // footprint. Clear gazes down both sides from the pedestrian approach.
 for(const [w,d,t,c] of [[14.996,3.996,.013,steel],[14.686,3.721,.021,chalk],[14.283,3.352,.03,cove],[13.876,2.98,.041,pool]]){
    if(lod!==2||c===chalk||c===pool)m.panel(rounded(x,z,w,d,d*.479,n),c,t)
 }
 if(lod===2)return
 const count=13
 const pad=new Pad(),q=b.at(x,0,z),water=waterMaterial('flow')
 for(let i=0;i<count;i++){
    const u=i/(count-1),dx=mix(-5.723,5.723,u)
    const h=.395+.743*Math.sin(PI*u)**2+.183*Math.cos(4*PI*u+.93)
    const n=lod?6:14
    const T=Math.sqrt(8*h/9.81),phase=(i*.3761+.0547)%1
    const P=t=>[dx,.081+4*h*t*(1-t),1.567*(t-.5)]
    const rings=seq(n,t=>{
       const a=Math.atan2(4*h*(1-2*t),1.567)
       const speed=Math.hypot(4*h*(1-2*t),1.567)
       const r=.041*(1-.206*t)*Math.sqrt(Math.hypot(4*h,1.567)/speed)
       const k=lod?4:6
       return seq(k,u=>[r*Math.cos(turn*u),r*Math.sin(turn*u)*Math.cos(a),-r*Math.sin(turn*u)*Math.sin(a)].map((w,j)=>w+P(t)[j]))
    })
    // Native fountain input: ballistic role / 8, flight time and phase.
    // The renderer shares its flow sampler with the main town fountain.
    pad.grid(rings,0xffffff,water,{wrap:true,flow:[2/8,T,phase]})
    const spray=seq(2,v=>seq(2,k=>[dx+.91*(k-.5),.093+.048*Math.sin(k*PI),.784+.835*(v-.5)]))
    pad.grid(spray,0xffffff,water,{flip:true,flow:[5/8,.62,phase]})
    for(const s of [-1,1]){
       if(lod){m.block(x+dx,z+s*.784,.224,.246,chalk,.064);continue}
       m.rim(x+dx,z+s*.784,.201,.051,chalk,.053)
       q.rod(dx,.059,s*.784,.101,.058,light,'lit')
       m.rim(x+dx,z+s*.784,.316,.032,cool,.056)
       const a=PI*2*(u+s*.12),vx=.437*Math.cos(a),vz=.411*Math.sin(a)
       const H=.087+.096*Math.sin(PI*u)**2
       const plume=seq(5,v=>[-1,1].map(t=>[dx+vx*v+t*.039*vz,.077+4*H*v*(1-v),.784+vz*v-t*.039*vx]))
       pad.grid(plume,0xffffff,water,{flow:[4/8,Math.sqrt(8*H/9.81),phase+s*.091]})
    }
 }
 pad.commit(q)
 if(lod===2)return
 for(const s of [-1,1]){
   q.box(0,.058,s*1.298,11.643,.043,.14,ink,'grate')
   if(!lod)for(let j=-22;j<=22;j++)q.box(j*.247,.091,s*1.298,.103,.043,.129,light,'lit')
 }
}
export function transfer(b,h,lod){
 const m=new Mark(lod)
 if(h.name==='蓝环自行车驿站'){
    service(m,11.375,68)
    service(m,280,314.12)
 }else if(h.name==='沿岸联合票厅'){
    service(m,68,154)
    crossing(m,-14)
 }else if(h.name==='白浪客运站'){
    service(m,154,280)
    crossing(m,29)
    arrivals(m)
    jets(b,m,lod)
 }else if(h.name==='船票景墙')concourse(m)
 else return
 m.commit(b)
}

function marker(b,lod,id,accent){
 b.solid(0,0,.42,.417,3.15,0,'stand.route')
 b.box(0,.204,0,.469,.407,.442,steel,'metal')
 b.box(0,1.715,0,.242,2.904,.221,blue,'paint')
 b.box(0,2.964,0,.358,.702,.338,accent,'paint')
 b.box(0,3.31,0,.392,.11,.366,light,'lit')
 b.box(1.287,2.691,0,2.415,.749,.201,blue,'metal')
 sign(b,id,1.318,2.694,.122,2.311,.606)
 sign(b,id,1.318,2.694,-.122,2.311,.606,PI)
 if(lod===2)return
 b.box(1.281,3.104,0,2.336,.099,.126,accent,'paint')
 b.box(1.278,2.285,0,2.387,.071,.169,frost,'lit')
 b.box(-.121,1.776,0,.394,.516,.308,accent,'paint')
 b.box(-.117,1.694,.163,.249,.155,.052,blue,'glass')
 if(lod===0){
   b.box(-.122,1.808,.192,.196,.052,.041,light,'lit')
   b.box(-.119,1.607,.19,.198,.028,.046,sun,'paint')
   for(const s of [-1,1]){
      b.box(.041,1.024,.121*s,.097,1.122,.049,mist,'metal')
      for(const y of [.181,.362])b.rod(s*.152,y,.217,.02,.054,steel,'metal',PI/2)
   }
 }
}

export function stand(b,item,lod){
 const airport=item.name.startsWith('机场'),row=Number(item.name.at(-1))
 const p=b.at(item.x,0,item.z,airport?PI:0)
 const m=new Mark(lod),accent=airport?amber:pool
 const id=airport?'air':row===2?'uptown':row===4?'east':'bus'
 // Nose-out stopping bay with a platform-side kerb and a parallel tactile
 // edge. Doors open towards the low island rather than the running lane.
 m.panel([[-7.65,-3.92],[7.65,-3.92],[6.683,1.839],[-6.683,1.839]],wash,.014)
 m.line(-6.682,1.799,6.682,1.799,.391,accent,.024)
 m.line(-6.682,2.062,6.682,2.062,.114,chalk,.024)
 for(const s of [-1,1]){
    m.band([[s*7.548,-3.739],[s*6.632,1.763],[s*5.853,1.763]],.127,chalk,.031)
 }
 m.block(.583,3.213,3.64,1.571,accent,.022)
 m.stencil((airport?'B':'A')+row,.583,3.21,1.037,0,chalk,.041)
 for(const x of [-4.591,3.817])m.vee(x,3.146,1.627,.934,PI,accent,.031)
 if(lod<2){
   m.line(-5.624,2.437,5.633,2.437,.209,amber,.023)
   for(let j=-15;j<=15;j++)m.block(j*.348,2.425,.111,.164,chalk,.037)
   for(const k of [-1,1])m.line(k*6.233,-2.692,k*6.233,.915,.044,amber,.031)
 }
 m.commit(p)
 // Put the arm above head height; no pole occupies the crossing axis.
 marker(p.at(-6.282,0,3.276),lod,id,airport?sun:sea)
}
