import {TorusGeometry} from 'three'
import {dish,halfPipe,halfPipeYaw} from './playfield.js'
import {Panels,ellipse,pi,tau,samples,signs,lineRun,bar,foam,turquoise,blue,deep,ink,steel,
  white,pale,silver,lemon,orange,rose,porcelain,carbon} from './envelope.js'
import {board,badge} from './art.js'

// Shallow freestanding skate feature. Its edge is continuous with the
// ground and coloured depth bands below the coping follow the actual bowl.
function bowl(b,icon,lod){
 const g=new Panels(b),panels=g.mat('paint')
 const area=icon.name==='西角碗池',accent=area?orange:lemon
 const {edge,lip,foot,base}=dish(icon,lod,(a,c,d,e,type,j,v)=>{
    let tint=0xb7d5e3
    if(type==='shell')tint=area?0x195b84:blue
    else if(type==='apron')tint=(Math.min(a[1],c[1])<.28||area&&j%5===0)?accent:pale
    else if(type==='base')tint=area?0x87c7db:0xaccbdb
    else if(type==='coping')tint=turquoise
    else if(area)tint=v===1?porcelain:v===2?0x6caed5:0xa7c5d4
    panels.face(a,c,d,e,tint)
 })
 const N=edge.length
 for(let j=0;j<N;j++){
   const k=(j+1)%N
   const a=foot[j],c=foot[k],A=edge[j],C=edge[k]
   const h=Math.min(A[1],C[1])-.109
   if(h>.237){
     const dx=c[0]-a[0],dz=c[2]-a[2]
     b.solid((a[0]+c[0])*.5,(a[2]+c[2])*.5,Math.hypot(dx,dz)+.02,.112,h,0,'skate.lip',Math.atan2(-dz,dx))
   }
   if(lod<2){
     const point=(a,b,t)=>[mix(a[0],b[0],t)*1.006,mix(a[1],b[1],t),mix(a[2],b[2],t)*1.006]
     panels.face(point(a,A,.592),point(c,C,.592),point(c,C,.864),point(a,A,.864),
       area?(j%4===1?turquoise:0x128a94):lemon)
     if(!lod&&h>.235)b.line(lip[j],lip[k],.042,steel,'metal')
   }
 }
 if(area){
   g.cap(ellipse(0,0,2.63,5.41,22,-.233),.147,deep)
   g.cap(ellipse(0,0,2.29,4.938,22,-.233),.165,white)
   g.cap([[-1.14,3.31],[-1.401,.635],[.531,-3.246],[.231,.161],[1.653,-.372],[-.246,2.751]],.182,orange)
 }else{
   const ring=r=>foot.map(([x,,z])=>[x*r,z*r])
   g.sweep(ring(.561),base+.009,ring(.534),base+.009,white)
   g.cap(ellipse(0,0,2.34,2.34,24),.117,blue)
   g.cap(ellipse(0,0,1.837,1.837,24),.128,lemon)
   if(!lod)for(let j=0;j<8;j++){
      const a=tau*j/8,x=Math.cos(a),z=-Math.sin(a)
      panels.face([x*1.26,.136,z*1.26],[x*1.57+z*.109,.136,z*1.57-x*.109],
        [x*1.13+z*.34,.136,z*1.13-x*.34],null,white)
   }
 }
 g.close()
}
const mix=(a,c,t)=>a+(c-a)*t
function ramp(b,icon,lod){
 const g=new Panels(b),n=lod===2?10:lod?18:36
 const y=halfPipe
 const p=(u,v,dh=0)=>{
    const x=(u-.5)*9.247;return [x,y(x)+dh,5.795*(.5-v)]
 }
 for(let i=0;i<20;i++){
    const x=((i+.5)/20-.5)*9.247
    if(y(x)>.29)for(const s of signs)b.solid(x,2.896*s,.463,.094,y(x)-.116,0,'ramp')
 }
 for(const s of signs)b.solid(s*4.777,0,.344,5.795,2.391,0,'fence')
 const pad=g.mat('paint')
 pad.grid(n,1,p,0xa7d0e2)
 for(const sign of signs){
   const f=b.at(0,0,0,sign>0?0:pi)
   const span=t=>[(t-.5)*9.247*sign,y((t-.5)*9.247),2.8975*sign]
   for(let j=0;j<n;j++){
      const a=span(j/n),c=span((j+1)/n)
      pad.face([a[0],.02,a[2]],[c[0],.02,c[2]],c,a,turquoise)
   }
   f.box(4.773,.708,0,.346,1.379,5.8,blue,'paint')
   f.box(4.776,1.428,0,.361,.085,5.85,orange,'paint')
   if(lod<2){
     f.rod(4.593,1.438,0,.065,5.846,white,'metal',pi*.5)
     lineRun(f,samples(n,t=>p(t,.017,.031)),.04,white)
     for(let j=0;j<4;j++){
        const z=(j-1.5)*1.752
        f.rod(4.872,1.915,z,.041,.971,white,'metal')
     }
     f.rod(4.872,2.393,0,.046,5.386,white,'metal',pi*.5)
   }
 }
 g.close()
}

// Four folded steel bleacher courses face the training court. The two
// openings are real aisles, with independent treads and handrails.
function bleachers(b,lod){
 for(let j=0;j<4;j++){
    const y=.219+j*.34,z=.99-j*.662
    b.solid(0,z,37.825,.671,y+.43,0,'seat')
    b.box(0,y*.5,z,37.83,y,.672,j===3?silver:porcelain,'concrete')
    b.box(0,y+.057,z,37.85,.116,.639,steel,'metal')
    if(lod===2)continue
    for(let block=0;block<4;block++){
       const f=b.at((block-1.5)*9.46,y,z)
       const colour=[blue,turquoise,blue,orange][(block+j)%4]
       if(lod){
         f.box(0,.222,.074,8.064,.196,.456,colour,'paint')
       }else{
         for(let i=0;i<14;i++){
           const p=f.at((i-6.5)*.566,0,0)
           p.box(0,.208,.089,.493,.173,.409,(i%7===0||i%7===6)?white:colour,'paint')
           p.box(0,.326,-.124,.476,.271,.085,colour,'paint',0,0,-.174)
         }
       }
    }
    for(let k=-1;k<=1;k++){
       b.box(k*9.46,.169+y,z+.144,1.354,.113,.328,hue(j),'stone')
    }
 }
 b.solid(0,-1.311,37.84,.173,2.59,0,'fence')
 b.solid(0,0,37.84,2.903,.253,3.899,'roof')
 b.box(0,1.469,-1.347,37.86,.273,.225,deep,'paint')
 if(lod<2){
   for(let i=0;i<14;i++)b.rod(-18.65+i*2.868,2.076,-1.304,.038,1.131,silver,'metal')
   b.box(0,2.611,-1.3,37.49,.085,.084,silver,'metal')
 }
 for(let i=0;i<8;i++){
   const x=(i-3.5)*4.729
   const p=b.at(x,0,0)
   p.box(0,4.047,.037,4.724,.171,2.853,i%2?turquoise:blue,'paint',0,0,-.054)
   p.box(0,4.089,1.447,4.726,.214,.073,white,'paint')
   p.box(0,2.69,-1.268,.159,2.652,.157,white,'metal')
   if(lod<2){
      bar(p,[0,3.041,-1.269],[0,4.036,1.248],.067,white)
      p.box(0,3.879,.022,.134,.135,2.83,white,'metal',0,0,-.054)
      p.box(0,3.945,1.357,4.298,.039,.055,lemon,'lit')
   }
 }
}
const hue=j=>j%2?0xffec8d:0xf3f0d7

let tyre
export function cycle(f,lod,col){
 tyre??=new TorusGeometry(.31,.031,5,18)
 for(const s of signs){
   f.put(tyre,s*.557,.344,0,1,1,1,0x293a50,'rubber')
   if(!lod){
     for(let j=0;j<6;j++){
       const a=j*pi/6
       f.box(s*.557,.344,0,.599,.009,.009,silver,'metal',0,a)
     }
     f.rod(s*.557,.344,0,.047,.116,carbon,'metal',pi*.5)
   }
 }
 const rear=[-.557,.344,0],stem=[.322,.811,0],seat=[-.192,.807,0],hub=[-.052,.312,0]
 for(const [a,c]of [[rear,seat],[rear,hub],[hub,seat],[seat,stem],[hub,stem],[stem,[.557,.344,0]]])bar(f,a,c,.027,col,'paint')
 bar(f,[-.192,.81,0],[-.218,.953,0],.021,carbon)
 f.box(-.204,.955,0,.201,.059,.149,ink,'rubber')
 bar(f,[.322,.81,0],[.366,1.046,0],.021,steel)
 f.box(.365,1.053,0,.048,.047,.483,ink,'rubber')
 if(!lod){
   f.rod(-.053,.314,0,.079,.079,steel,'metal',pi*.5)
   f.box(-.063,.323,0,.102,.055,.394,carbon,'rubber')
   f.box(.479,.822,0,.184,.19,.284,foam,'grate')
   f.box(.479,.919,0,.209,.046,.309,white,'metal')
 }
}
function bikes(b,lod,school){
 // The western track runs diagonally under the free tip of the roller
 // centre roof. Keep all its ground contacts in the eastern half.
 const W=school?14.86:12.84,x=school?0:3.334,L=school?13.9:5.79
 const n=school?9:5,h=school?2.81:3.509
 if(school)b.solid(x,-.037,L,2.635,1.273,0,'bikes')
 b.solid(0,-.056,W,3.636,.225,h-.141,'roof')
 b.box(x,.034,.077,L,.068,2.046,silver,'metal')
 for(const u of [-.453,.453]){
   const f=b.at(x+L*u,0,0)
   f.box(0,h*.5,-1.223,.187,h,.165,blue,'metal')
   bar(f,[0,h-.916,-1.221],[0,h+.064,1.279],.087,white)
 }
 b.box(0,h,-.056,W,.145,3.688,turquoise,'paint',0,0,-.039)
 b.box(0,h+.064,1.782,W,.189,.094,pale,'metal')
 b.box(0,h-.047,-1.917,W,.178,.106,pale,'metal')
 if(lod===2)return
 for(let j=0;j<9;j++)b.box((j-4)*W/9,h+.091,-.05,W/9-.09,.066,3.184,deep,'glass',0,0,-.039)
 for(const s of signs)b.box(0,h-.128,s*1.024,W-.18,.103,.087,steel,'metal')
 if(!school){
   // Pair of long trusses carrying the cantilever across the cycle track.
   for(const s of signs){
      bar(b,[x-L*.45,h-.573,-1.216],[-5.823,h-.028,s*.982],.061,white)
   }
 }
 for(let i=0;i<n;i++){
   const X=x+((i+.5)/n-.5)*L
   b.box(X,.314,-.101,.196,.277,.348,carbon,'grate')
   if(lod===0||i%2===0)cycle(b.at(X,.067,.132,-pi*.392),lod,[blue,lemon,rose,white,turquoise][i%5])
 }
}
const map={
 '滑板碗池':bowl,'西角碗池':bowl,
 '双弧跳台':(b,k,lod)=>ramp(b.at(0,0,0,halfPipeYaw),k,lod),
 '学院看台':(b,k,lod)=>bleachers(b.at(0,0,0,pi-pi/60),lod),
 '轮滑中心单车棚':(b,k,lod)=>bikes(b.at(0,0,0,pi/60),lod,false),
 '运动学院自行车架':(b,k,lod)=>bikes(b.at(0,0,0,-pi/45),lod,true)
}
export function courts(b,item,lod){
 const fn=map[item.name]
 if(!fn)return false
 fn(b.at(item.x,0,item.z),item,lod)
 return true
}
