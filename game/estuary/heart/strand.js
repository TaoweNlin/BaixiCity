// Sea Glass Lane. The shopfronts share established build lines and
// mounting heights. Setbacks, gallery widths, shade fabric, south-facing
// art and roof equipment are specific to each lease.
import {Walk,P,T,lerp,cos,sin,plus,scale,pearl,satin,tube,lit,white,navy,bronze,stone,membrane} from './form.js'
import {brands} from './collective.js'
import {door,letters,cutGlass} from './retail.js'
import {podiumStore,canopy} from './portico.js'
import {guard,foliage,terracePalm} from './sail.js'
import {festival} from './flags.js'
import {emblem} from './insignia.js'

// Front, rear, north and south setbacks, reserved roof height, glass, mullion.
const leases={
 0:[3.513,.685,1.14,.891,.857,0x58bbca,0x985342],
 1:[.616,.692,.664,.692,.906,0x5aa6c1,0xaf6d32],
 2:[3.681,.683,.962,1.071,1.389,0x32bac3,0x99684d],
 3:[.476,.45,.519,.43,.676,0x277eae,0x474f80],
 4:[.837,.607,.476,.566,.837,0x2568a3,0xbc853e],
 5:[2.513,.685,.638,.615,.703,0x448cac,0xa8653b],
 10:[.627,.791,2.276,.891,.716,0x147da9,0x356479]
}
function pullBack(w,bounds){
 const xs=w.loop.map(p=>p[0]),zs=w.loop.map(p=>p[1])
 const x=Math.min(...xs),z=Math.min(...zs)
 const width=Math.max(...xs)-x,depth=Math.max(...zs)-z
 const [west,east,north,south]=bounds
 return new Walk(w.loop.map(p=>[
   p[0]+lerp(west,-east,(p[0]-x)/width),
   p[1]+lerp(north,-south,(p[1]-z)/depth)
 ]))
}
function ribbon(m,w,y,depth,thickness,color,edge){
 const g=m.page()
 if(m.lod){
   w.panel(g,.082,y-thickness,thickness,color)
   return
 }
 w.profile(g,[[0,y-thickness],[depth-.058,y-thickness,0x9cb2b8],
   [depth,y-thickness+.061,color],[depth,y-.039,color],[depth-.049,y,color],[0,y,color]])
 if(edge)w.panel(m.page(satin),depth+.012,y-.16,.058,edge)
}
function upright(m,w,from,to,base,top,d,color){
 const g=m.page()
 w.panel(g,d,base,top-base,color,from,to)
 if(m.lod)return
 for(const s of [from,to]){
   const a=w.pos(s,0,base),b=w.pos(s,d,base),c=w.pos(s,d,top),v=w.pos(s,0,top)
   if(s===from)g.quad(a,b,c,v,color)
   else g.quad(b,a,v,c,color)
 }
 w.band(g,d,top,0,top,color,from,to)
 w.band(g,0,base,d,base,0x89a1aa,from,to)
}
function flowerBox(m,w,s,y,width,d,seed){
 const q=w.base(m.b,s,d,y),step=Math.ceil(width/.688)
 q.box(0,.206,0,width,.389,.671,0xf6f3dc,'stone')
 q.box(0,.413,0,width+.07,.078,.756,white,'coat')
 q.box(0,.461,0,width-.074,.049,.611,0x385c3b,'stone')
 for(let i=0;i<step;i++){
   const z=w.pos(s+width*((i+.5)/step-.5),d,y+.409)
   const mid=.514+.177*sin(2.71*i+seed)
   foliage(m,...z,1.126,mid,seed+i)
   if(!m.lod&&i%2===0)q.put('ball',width*((i+.5)/step-.5),.329+mid,.194,.232,.136,.271,i%4===0?0xff6e91:0xfdd066,'coat')
 }
}
function lounge(m,w,s,y,d,tint){
 const q=w.base(m.b,s,d,y)
 q.rod(0,.067,0,.238,.115,0x334653,'metal')
 q.rod(0,.406,0,.056,.717,0x72736e,'metal')
 q.rod(0,.788,0,.569,.094,0xf5deae,'coat',0,0,true)
 q.rod(.116,.961,.07,.108,.236,0xd28349,'stone')
 q.put('ball',.116,1.123,.07,.379,.348,.33,0x88d058,'coat')
 for(const k of [-1,1]){
   const seat=q.at(k*.931,0,0,k*P*.5)
   seat.box(0,.436,0,.512,.114,.512,0xb27847,'coat')
   seat.box(0,.823,.237,.588,.46,.097,tint,'coat',0,0,.088)
   for(const i of [-1,1]){
      seat.line([.194*i,.004,-.227],[.168*i,.39,-.166],.026,navy,'metal')
      seat.line([.213*i,.004,.241],[.194*i,.913,.199],.027,navy,'metal')
   }
 }
}
// A timber trellis over the café veranda and two less formal tables.
function veranda(m,w,entry,y,brand){
 const id=brand.id
 const q=w.base(m.b,entry,-1.76,y)
 const half=id===2?2.57:1.927
 const posts=id===2?0xe4fcf8:0xffdec1
 for(const k of [-1,1]){
   for(const side of [-1,1]){
      q.box(k*half,1.533,side*1.24,.132,3.066,.132,posts,'coat')
      if(!m.lod)q.box(k*half,.151,side*1.24,.226,.289,.226,bronze,'metal')
   }
   q.box(0,3.056,k*1.24,half*2+.635,.173,.211,posts,'coat')
 }
 if(m.lod===0){
   const number=Math.round(half*5.17)
   for(let j=0;j<=number;j++){
      const x=lerp(-half-.17,half+.17,j/number)
      q.box(x,3.187,0,.129,.151,2.946,0xc08b5c,'coat')
   }
   for(const k of [-1,1]){
      lounge(m,w,entry+k*(half-.812),y,-1.654,id===2?0x4eacb8:0xe6905a)
      q.box(k*half*.614,2.992,-1.243,1.176,.023,.04,0xffeabd,'lit')
   }
   const station=id===2?entry+3.287:entry+2.632
   const p=w.pos(station,-1.413,y+.562)
   const basket=w.base(m.b,station,-1.413,y)
   basket.rod(0,.312,0,.419,.611,0xfbf1df,'stone')
   terracePalm(m,...p,2.577,station)
 }
}
function levelWall(m,w,entry,base,top,brand,lease){
 const {b,h,lod}=m,{id,accent,light,dark}=brand
 const n=h.floors-1,step=(top-base)/n
 const pool=id===10||id===2
 const col=id===4?0xfff3d6:white
 cutGlass(m,w,0,base,top,n,1.614,lease[5])
 for(let j=1;j<=n;j++){
   const last=j===n
   ribbon(m,w,base+j*step,last?.598:.336,last?.546:.369,col,last?accent:null)
 }
 if(lod===2)return
 const separation=id===4?2.867:id===3?2.896:3.958
 const count=Math.round(w.L/separation)
 const cap=top-.381
 for(let i=0;i<count;i++){
   const s=entry+w.L*(i+.5)/count
   const pier=w.base(b,s,.098)
   const major=i%3===1||i===0||i===count-1
   const width=major?.357:.146
   if(!lod||major){
     pier.box(0,(cap+base)*.5,0,width,cap-base,.222,major?col:lease[6],'coat')
   }
   if(!lod&&major)pier.box(0,(cap+base)*.5,.144,.061,cap-base-.162,.046,light,'lit')
 }
 // Service elevations toward the lane retain an opaque core for stairs
 // and deliveries and a small bank of screened ventilation openings.
 const rear=w.nearest(h.x+11,h.z)
 upright(m,w,rear-2.017,rear+1.775,base-.016,top-.434,.242,col)
 const service=w.base(b,rear,.316,base)
 if(!lod)for(let k=0;k<n;k++){
   const v=(k+.498)*step
   service.box(0,v,0,2.037,1.213,.145,dark,'metal')
   for(let j=0;j<8;j++)service.box(0,v-.504+j*.143,.101,2.09,.047,.142,0x95adad,'metal',0,0,-.318)
 }
 if(pool||id===0||id===5){
   const front=w.base(b,entry,.108,base)
   door(front,1.891,0,dark,light,2.617,lod)
 }
 if(!lod){
   // Wall-washed reveals and rail shadows are visible from the quayside.
   for(const side of [-1,1]){
     const u=entry+side*w.L*.267
     for(let j=0;j<n;j++){
        const y=base+(j+.503)*step
        const q=w.base(b,u,.271)
        q.box(0,y-.722,0,5.388,.156,.559,white,'coat')
        q.box(0,y+.138,.177,5.19,.075,.086,lease[6],'metal')
        for(let k=-2;k<=2;k++)q.box(k*1.229,y-.271,.137,.048,.937,.067,lease[6],'metal')
     }
   }
 }
}

function balconies(m,ground,upper,y,top,brand){
 const {b,h,lod}=m,{id,dark,accent,light}=brand
 const s=ground.nearest(...h.entry)
 const t=upper.nearest(...h.entry)
 const step=(top-y)/(h.floors-1)
 const floor=y+step
 const u=m.page()
 if([0,2,5,10].includes(id)){
   const side=id===10?10.82:id===0?7.175:7.41
   if(lod===2)ground.panel(u,-.127,y,.789,0x86d9dd,s-side,s+side)
   else {
     guard(m,ground,s-side,s+side,y,-.156,1.071)
     for(const k of [-1,1]){
       const q=ground.base(b,s+k*side,-.145,y)
       q.box(0,.536,0,.143,1.109,.143,white,'coat')
     }
   }
   if(id===2||id===0){
     if(lod<2)veranda(m,ground,s+(id===0?.438:0),y,brand)
     else ground.panel(u,.016,y+2.916,.298,white,s-2.99,s+2.99)
   }
   if(!lod){
     if(id===2||id===0){
       const p=s+(id===0?.752:0)
       for(const k of [-1,1])flowerBox(m,ground,p+k*1.744,y,1.916,-.755,14+k)
     }
     if(id===5){
        flowerBox(m,ground,s,y,3.827,-.797,4)
        lounge(m,ground,s-1.998,y,-1.611,0xffbe6d)
     }
     if(id===10){
       for(let j=-1;j<=1;j++)flowerBox(m,ground,s+j*4.938,y,3.876,-.786,51+j)
     }
   }
 }
 const backdrop=(where,height,width)=>{
   if(lod===2)return
   upright(m,upper,where-width*.5,where+width*.5,height-1.446,height+1.445,.304,white)
   emblem(m,upper,where,height,brand,.498)
 }
 // Broad, street-facing, coloured sunshades define the arcade's rhythm.
 switch(id){
 case 0:{
   const corner=t-8.154
   backdrop(corner,y+1.943,3.174)
   canopy(m,upper,t+11.763,4.825,top-.721,1.294,brand,true,.539)
   if(lod===0)canopy(m,ground,s-8.177,4.389,3.887,1.395,brand,true)
   break
 }
 case 1:{
   backdrop(t,top-2.01,3.002)
   canopy(m,upper,t,7.137,floor-.451,1.647,brand,false,.706)
   canopy(m,upper,t-11.468,4.322,top-.619,1.369,brand,true,.626)
   if(lod===0){
     for(const k of [-1,1]){
       flowerBox(m,upper,t+k*2.682,floor,1.646,.394,20+k)
       upper.base(b,t+k*2.682,.116).box(0,(floor+top)*.5,0,.083,top-floor-.451,.123,light,'coat')
     }
   }
   break
 }
 case 2:{
   const side=t+upper.L*.272
   backdrop(side,y+1.98,3.471)
   canopy(m,upper,t-14.26,5.237,top-.721,1.179,brand,false,.56)
   if(lod===0)canopy(m,ground,s+13.265,6.028,3.816,1.618,brand,true,.283)
   break
 }
 case 3:{
   backdrop(t+1.673,top-2.157,3.38)
   festival(m,upper,t-3.065,2.38,y+.122,top-y-.815,.824,0)
   canopy(m,upper,t+.89,4.837,floor-.536,1.528,brand,false,.829)
   canopy(m,upper,t+1.1,4.533,floor+step-.548,1.304,brand,false,.704)
   if(!lod){
     canopy(m,ground,s-11.393,5.735,3.84,1.527,brand,true,.315)
     upright(m,upper,t+10.245,t+11.032,y,top-.36,.263,white)
     for(let i=0;i<3;i++){
        const q=upper.base(b,t+14.662+i*.344,.318)
        q.box(0,(top+y)*.5,0,.107,top-y-.376,.209,i===0?accent:i===1?light:0x5ec8d9,'coat')
     }
   }
   break
 }
 case 4:{
   backdrop(t,top-2.591,3.691)
   if(lod===2)break
   for(let k of [-1,1]){
     for(let i=0;i<(lod?2:5);i++){
       const j=lod?i*4:i,p=t+k*(2.183+j*.497)
       const a=upper.pos(p,.452,y+.172)
       const v=upper.pos(p+k*.367,.46,top-.463)
       m.pipe(a,v,.114,j%2?light:accent,satin,lod?4:6,.063)
       if(!lod){
          const middle=(y+top)*.5
          const u=upper.pos(p+.244*k,.423,middle)
          m.pipe(u,a,.047,0xffedaf,tube,4)
       }
     }
   }
   const mid=upper.base(b,t,.12)
   mid.box(0,floor-.547,.482,5.815,.127,1.457,0xffeabd,'brass')
   mid.box(0,floor-.419,.217,5.748,.123,1.164,white,'coat')
   break
 }
 case 5:{
   backdrop(t-1.628,top-2.014,3.145)
   canopy(m,upper,t,5.845,floor-.573,1.608,brand,true,.685)
   festival(m,upper,t+7.697,2.319,y+.083,top-y-.718,.639,1)
   if(!lod){
     const stem=upper.base(b,t+2.173,.292)
     for(let i=-3;i<=3;i++)stem.box(i*.353,(floor+top)*.5,.064,.127,top-floor-.441,.328,
         i%2?0xc2784c:light,'coat',-.353)
     canopy(m,ground,s+13,5.732,3.834,1.326,brand,false,.281)
   }
   break
 }
 case 10:{
   const side=t+upper.L*.25
   backdrop(side,y+1.968,3.433)
   canopy(m,upper,t,7.531,top-.779,1.719,brand,false,.491)
   festival(m,upper,t-8.765,1.841,y+.076,top-y-.658,.668,2)
   if(!lod)for(const k of [-1,1]){
     const window=upper.base(b,t+4.923*k,.264,(top+y)*.5)
     window.rod(0,0,-.153,1.161,.341,0x0f375e,'metal',P*.5,0,true)
     window.rod(0,0,0,1.122,.168,0x37669a,'glass',P*.5,0,true)
     window.put('ring',0,0,.098,2.369,2.369,3.268,white,'coat')
     window.put('ring',0,0,.189,2.083,2.083,1.226,bronze,'brass')
     for(let i=0;i<10;i++)window.put('ball',1.117*sin(T*i/10),1.117*cos(T*i/10),.19,.084,.084,.058,bronze,'brass')
   }
   break
 }
 }
}
function roof(m,w,y,brand){
 const {b,h,lod}=m,{id,light,accent,dark}=brand
 m.cap(w.loop,y,id===4?0xe5e6d8:id===2?0xeadaaf:0xe6edeb)
 if(lod===2)return
 const cap=h.h
 const center=b.at(h.x+(id===10?0:.537),y,h.z)
 const height=cap-y
 if(id===1||id===4||id===10){
   const width=id===10?6.42:id===1?7.72:5.17
   center.box(0,.13,0,width+.673,.259,4.414,white,'coat')
   center.box(0,height*.636,0,width,height*.704,3.787,0x4ea8c4,'glass')
   if(!lod){
     for(let i=0;i<9;i++)center.box(width*(i/8-.5),height-.042,0,.107,.084,3.849,white,'coat')
   }
   return
 }
 if(id===2){
    guard(m,w,0,w.L,y,-.159,1.086)
    if(!lod){
      const entry=w.nearest(...h.entry)
      flowerBox(m,w,entry,y,4.65,-.879,1)
      for(const k of [-1,1]){
        flowerBox(m,w,entry+k*w.L*.277,y,6.416,-.699,10+k)
        lounge(m,w,entry+k*2.425,y,-2.928,0x45c7c5)
      }
    }
    return
 }
 center.box(.87,height*.457,0,5.143,height*.914,3.926,white,'ribs')
 if(lod)return
 for(let k of [-1,1]){
    const x=.871+k*1.164
    center.rod(x,height*.938,0,.861,height*.076,0x425872,'metal')
    for(let i=0;i<5;i++)center.box(x,height-.011,0,1.663,.022,.059,0xbcdbde,'metal',P*i/5)
 }
}
export function waterfront(m){
 const {h,lod}=m
 const brand=brands.get(h.name),lease=leases[brand.id]
 const w=new Walk(h.outline)
 const base=podiumStore(m,w,brand),upper=pullBack(w,lease)
 const top=h.h-lease[4]
 const entry=upper.nearest(...h.entry)
 m.cap(w.loop,base,0xf4ecd3)
 levelWall(m,upper,entry,base,top,brand,lease)
 balconies(m,w,upper,base,top,brand)
 roof(m,upper,top,brand)
}
