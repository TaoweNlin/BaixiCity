// Blue Sand Hotel. Five pitched balcony fronts sweep across the bedroom
// windows on the sea side; a set-back sky lounge serves the roof pool.
import {Walk,P,T,sin,cos,clamp,lerp,scale,rect,pearl,satin,lit,tube,white,navy,bronze,aqua} from './form.js'
import {lobby,entrance,glassrail,offset,parasol,lounger,goldWave} from './concourse.js'
import {cutGlass,door,letters} from './retail.js'
import {foliage,terracePalm} from './sail.js'

const gold=0xffc773,ink=0x13345d,water=0x16aec5
function balconies(m,w,base,roof){
 const {b,lod}=m
 const step=(roof-base)/5,low=w.nearest(284,5.05),high=w.nearest(301.43,21)
 const s=w.nearest(284.65,8.172)
 const opt={arcStep:lod===0?2.143:4.083}
 const panel=m.page()
 cutGlass(m,w,0,base,roof,5,1.684,0x247baa)
 if(!lod){
   const strips=Math.round(w.L/3.728)
   for(let i=0;i<strips;i++){
      const q=w.base(b,(i+.5)*w.L/strips,.097)
      q.box(0,(roof+base)*.5,0,.163,roof-base-.121,.221,white,'coat')
   }
 }
 for(let k=0;k<=5;k++){
    const y=base+k*step
    const taper=t=>{
       const mid=(high+low)*.5
       const rise=clamp(.592+((high-low)*.5-Math.abs(w.delta(t,mid)))/5)
       return .394+(1.37+.372*sin(T*t/w.L*2.0+.711*k))*rise
    }
    const d=t=>taper(t)
    if(lod===2){
       w.panel(panel,.66,y-.464,.464,white)
       continue
    }
    if(lod===1){
       w.panel(panel,d,y-.437,.437,white,0,w.L,opt)
       w.band(panel,d,y,0,y,0xfff4d7,0,w.L,opt)
    }else{
       w.profile(panel,[[0,y-.323],[offset(d,-.124),y-.377,0xa8c6ce],[d,y-.273,white],
           [d,y-.054,white],[offset(d,-.09),y,white],[0,y,0xffe7c0]],0,w.L,opt)
       w.panel(m.page(tube),offset(d,.013),y-.251,.054,0xffdf93,0,w.L,opt)
    }
    if(k===5)glassrail(m,w,0,w.L,y,offset(d,-.16),0x95b4ca)
    else glassrail(m,w,low,high,y,offset(d,-.143),0x99b0c1,1.023,1.601)
    if(!lod&&k<5&&k%2===1){
       // Small planters interrupt the otherwise continuous balcony fronts.
       for(const st of [13.773,22.657,27.368]){
         const depth=taper(st)-.544
         const q=w.base(b,st,depth,y)
         q.box(0,.23,0,1.329,.442,.534,0xd1d0bb,'stone')
         for(const f of [-.33,.31])foliage(m,...w.pos(st+f,depth,y+.437),.841,.698,f<0?2:4)
       }
    }
 }
 // The narrow blade sign looks down the waterfront road. It stands off
 // the rail on four short tie-backs, never into the pedestrian envelope.
 const word=w.base(b,s,2.398)
 const lo=base+1.127,hi=roof-1.272
 word.box(0,(lo+hi)*.5,0,2.516,hi-lo,.261,ink,'coat')
 for(const k of [-1,1])word.box(k*1.219,(lo+hi)*.5,.094,.093,hi-lo+.091,.139,gold,'brass')
 if(lod<2){
   if(!lod)for(let j=1;j<5;j++)word.box(0,base+j*step-.262,-1.161,.736,.23,2.187,white,'metal')
   for(const [j,k]of Array.from('蓝砂酒店').entries())
      letters(word,k,0,hi-2.966-j*2.786,.218,1.696,1.755,white,.152,lod)
   if(!lod)goldWave(m,w,s,hi-.958,1.432,1.194,2.586,gold)
 }
}
function pool(m,w,y){
 const {b,lod}=m
 const q=b.at(291.268,y,10.056,.097)
 q.box(0,.137,0,4.818,.268,9.97,white,'coat')
 q.box(0,.291,0,4.313,.129,9.529,water,'glass')
 if(lod)return
 for(const k of [-1,1]){
   q.box(k*2.271,.318,0,.186,.103,9.867,0xf4e9c8,'coat')
   for(let j=0;j<5;j++){
      const z=-3.543+j*1.817
      q.box(k*2.179,.394,z,.067,.023,1.117,0xe8feff,'lit')
   }
 }
 for(let i=0;i<3;i++){
   lounger(q.at(-3.217,0,i*2.388-2.52),i%2?gold:water)
 }
 for(const z of [-1.561,1.163])parasol(m,294.777,z+10.056,y,2.497,1.078,0x49e3da,white,z)
 for(const [x,z]of [[292.417,17.094],[299.143,18.421],[295.173,4.046]]){
    b.rod(x,y+.327,z,.591,.641,0xe5d3a9,'stone')
    terracePalm(m,x,y+.59,z,3.735,z)
 }
}
function lounge(m,outer,y){
 const {b,lod}=m
 const top=26.081
 const w=new Walk(scale(outer.loop,300.641,11.29,.361,.694))
 const cap=s=>top+.591+.527*cos(T*s/w.L-.28)
 const face=m.page()
 cutGlass(m,w,0,y,top,1,1.611,0x59b8c5)
 if(lod===2){
   w.panel(face,.148,top-.272,.293,white)
   m.cap(w.loop,top,white)
   return
 }
 const depth=s=>1.49+.548*sin(T*s/w.L+.857)
 const options={arcStep:lod?4.366:1.526}
 w.profile(face,[[0,top-.286],[depth,offset(cap,-.427),0xc8a271],[depth,cap,white],
      [0,top+.073,0xe1ece8]],0,w.L,options)
 m.cap(w.loop,top+.073,0xe1ece8)
 const service=w.nearest(295.414,11.29)
 const doorFrame=w.base(b,service,.092,y)
 door(doorFrame,2.032,0,ink,water,3.041,lod)
 if(!lod){
   const rails=18
   for(let j=0;j<rails;j++){
      const s=w.L*j/rails
      if(Math.abs(w.delta(s,service))<1.498)continue
      w.base(b,s,.084).box(0,(top+y)*.5,0,.124,top-y-.13,.188,white,'coat')
   }
   w.band(m.page(tube),offset(depth,.019),offset(cap,-.343),offset(depth,.019),offset(cap,-.273),aqua,0,w.L,options)
   b.box(299.68,top+.427,11.317,3.428,.531,5.69,0xe2e0d8,'ribs')
   for(const k of [-1,1])b.rod(299.68,top+.728,11.317+k*1.172,.85,.144,0x416177,'metal')
 }
}
export function sands(m){
 const {b,h,lod}=m
 const w=new Walk(h.outline),inner=new Walk(scale(w.loop,296.61,11.166,.916,.922))
 const roof=21.867,high=4.636
 const s=lobby(m,w,high,0x417690,gold,white,31.997)
 entrance(m,w,s,0,3.624,'蓝砂酒店',gold,3.671)
 entrance(m,w,31.997,0,2.762,'沙洲餐厅',water,3.494)
 if(!lod){
   const chain=w.base(b,10.28,.123,0)
   chain.box(0,3.802,1.226,6.422,.163,2.473,0xe5d5b2,'coat',0,0,.114)
   chain.box(0,3.561,2.423,6.467,.556,.178,ink,'coat')
   letters(chain,'BLUE SAND',0,3.572,2.581,4.865,.369,0xffd17e,.112)
   for(const k of [-1,1])chain.line([k*2.595,4.251,.206],[k*2.595,3.728,2.384],.036,gold,'brass')
 }
 m.cap(w.loop,high,white)
 balconies(m,inner,high+.072,roof)
 m.cap(inner.loop,roof,0xd9bb92)
 lounge(m,inner,roof)
 if(lod<2)pool(m,inner,roof)
}
