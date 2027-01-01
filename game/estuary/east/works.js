// East island dry works. The long-machine shed has three clerestory
// monitors facing north and a lifting door aligned with the launch cradle.
import {Pad,PI,turn,ink,steel,blue,sea,azure,sun,frost,mist,light,coral,pane,
        seq,offset,streetEdge,boundary,pipe,lattice} from './skin.js'
import {portal,roofPlant} from './lobby.js'
import {sign} from './livery.js'

function monitor(b,pad,z,lod){
 const low=11.38,span=15.78,high=15.31
 const at=(x,y,d)=>[x,y,z+d]
 const a=at(-span,low,-5.21),c=at(span,low,-5.21)
 const roof=[at(-span,high,-5.21),at(span,high,-5.21)]
 const rear=[at(-span,low,6.222),at(span,low,6.222)]
 // The continuous white wings run all the way to the folded end caps.
 pad.strip(roof,rear,frost,'paint',true)
 pad.grid([[a,c],roof],pane,'glass',{flip:true})
 for(const side of [-1,1]){
   const profile=[[-5.21,0],[-5.21,high-low],[6.222,0]]
   const q=pad.bucket(mist,'ribs'),k=q.p.length/3
   for(const [d,y]of profile){q.p.push(side*span,low+y,z+d);q.uv.push(d,y)}
   if(side>0)q.ix.push(k,k+1,k+2);else q.ix.push(k,k+2,k+1)
   b.line(at(side*span,high,-5.21),at(side*span,low,6.222),.135,azure,'paint',true)
 }
 b.box(0,high,z-5.24,31.863,.29,.281,frost,'metal')
 if(lod===2)return
 b.box(0,low+.362,z-5.347,31.704,.427,.336,steel,'metal')
 b.box(0,low+2.053,z-5.296,31.779,.119,.154,mist,'metal')
 for(let j=0;j<=12;j++){
    const x=span*(j/6-1)
    b.box(x,(low+high)*.5,z-5.221,.108,high-low,.314,frost,'metal')
    if(!lod)b.line(at(x,high+.064,-5.21),at(x,low+.064,6.222),.056,steel,'metal',true)
 }
 if(!lod){
   const angle=Math.atan2(high-low,11.432)
   for(let j=0;j<4;j++){
     const x=(j-1.5)*7.887
     const p=b.at(x,(high+low)*.5+.16,z+.492)
     p.box(0,0,0,6.991,.104,7.422,steel,'metal',0,0,angle)
     p.box(0,.08,.028,6.864,.049,7.298,blue,'glass',0,0,angle)
     for(let i=1;i<6;i++)p.box((i-3)*1.131,.114,.045,.045,.043,7.334,mist,'metal',0,0,angle)
     for(let i=1;i<4;i++){
       const u=(i-2)*1.84
       p.box(0,.131-u*Math.sin(angle),.055+u*Math.cos(angle),6.883,.034,.044,mist,'metal',0,0,angle)
     }
   }
 }
}

function shutter(p,lod){
 p.box(0,4.31,.191,15.62,8.611,.39,blue,'ribs')
 p.box(0,4.259,.399,14.447,8.418,.102,0x165985,'metal')
 p.box(0,.886,.461,14.395,1.707,.073,azure,'paint')
 p.box(0,8.951,.333,16.552,.894,.881,sea,'paint')
 for(const s of [-1,1]){
   p.box(s*7.715,4.366,.51,.819,8.708,.766,frost,'paint')
   p.box(s*7.721,1.119,.606,1.059,2.23,.706,sun,'paint')
 }
 if(lod===2)return
 p.box(0,6.975,.489,13.782,1.212,.137,ink,'glass')
 p.box(0,8.487,.844,15.89,.118,.209,light,'lit')
 p.box(0,4.019,.548,.19,7.964,.094,steel,'metal')
 for(const s of [-1,1]){
   p.box(s*7.286,4.365,.629,.14,8.417,.344,blue,'rubber')
   p.box(s*7.715,5.126,.912,.155,4.986,.079,sea,'lit')
   p.box(s*6.893,2.857,.563,.305,.572,.093,whiteMetal,'metal')
   for(let i=0;i<4;i++)p.box(s*7.71,.361+i*.493,.984,.915,.192,.061,ink,'paint',0,s*.192)
 }
 for(let j=0;j<=10;j++)p.box(13.66*(j/10-.5),6.961,.592,.089,1.226,.125,steel,'metal')
 if(lod===0){
   for(let j=0;j<=20;j++){
      const h=1.83+j*.28
      if(h<=6.346)p.box(0,h,.49,14.279,.042,.061,steel,'metal')
   }
   for(let j=-7;j<=7;j++)p.box(j*.921,.385,.522,.415,.12,.066,0xffdb52,'lit')
   for(const s of [-1,1]){
     const c=p.at(s*4.666,4.16,.582)
     c.box(0,0,0,2.938,1.572,.115,blue,'paint')
     sign(c,s<0?'cat':'logo',0,0,.064,2.856,1.448)
     for(const j of [-1,1])for(const i of [-1,1])c.rod(j*1.422,i*.733,.067,.041,.038,frost,'metal',PI/2)
   }
 }
}
const whiteMetal=0xbcd2de
function sideBays(p,length,lod,short){
 p.box(0,.516,.13,length,1.032,.304,blue,'paint')
 p.box(0,5.514,.143,length,.606,.352,azure,'paint')
 p.box(0,8.779,.124,length,.366,.312,sea,'coat')
 const n=Math.max(2,Math.round(length/5.342))
 const pitch=length/n
 if(lod===2){
   p.box(0,7.068,.073,length-.297,2.376,.172,pane,'glass')
   return
 }
 for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*pitch
    p.box(x,7.095,.067,pitch-.378,2.366,.129,blue,'metal')
    p.box(x,7.109,.14,pitch-.626,2.135,.109,pane,'glass')
    if(!lod){
       p.box(x,7.456,.222,pitch-.436,.076,.109,frost,'metal')
       for(const k of [-1,0,1])p.box(x+k*pitch*.216,7.124,.229,.067,2.183,.101,mist,'metal')
       p.box(x,6.036,.236,pitch-.487,.096,.408,mist,'metal')
       const accent=short&&j%3===1
       if(accent){
          p.box(x,3.112,.109,pitch*.641,2.316,.206,steel,'grate')
          for(let i=0;i<6;i++)p.box(x,2.033+i*.422,.276,pitch*.712,.104,.201,mist,'metal')
       }else{
          for(const s of [-1,1])p.box(x+s*pitch*.186,3.1,.067,.058,4.16,.083,mist,'metal')
       }
    }
 }
 for(let j=0;j<=n;j++){
    const x=(j-n*.5)*pitch
    p.box(x,5.542,.15,.292,10.858,.498,frost,'paint')
    if(!lod){
       p.box(x,1.172,.22,.418,2.226,.547,steel,'metal')
       p.box(x,9.997,.421,.171,1.726,.139,azure,'metal')
       p.box(x,5.37,.431,.625,.177,.396,ink,'metal')
       p.box(x,5.272,.486,.444,.041,.307,light,'lit')
    }
 }
}

export function dryWorks(b,h,lod,outline){
 const pad=new Pad()
 pad.slab(outline,.0,11.432,0xd6e4ec,'ribs',false)
 pad.ledge(outline,.043,.246,.24,steel,'metal')
 pad.ledge(outline,10.923,.422,.433,blue,'paint')
 pad.ledge(outline,11.319,.164,.59,frost,'paint')
 for(const edge of boundary(outline)){
   const {a,c,l}=edge
   if(a[1]>28&&c[1]>28)continue
   const [p]=streetEdge(b,a,c)
   sideBays(p,l,lod,l<36)
 }
 const p=b.at(-1,0,28.5)
 shutter(p,lod)
 p.box(0,10.078,.398,12.386,1.919,.823,blue,'coat')
 sign(p,'dock',0,10.082,.82,12.29,1.861)
 for(const side of [-1,1]){
   const w=side<0?9.35:11.35
   const x=side*(8.15+w*.5)
   p.box(x,5.576,.149,w,10.657,.302,steel,'metal')
   p.box(x,2.131,.35,w-.252,4.045,.135,azure,'paint')
   p.box(x,7.589,.384,w-.711,3.944,.219,pane,'glass')
   const entry=p.at(x,0,.386)
   portal(entry,lod,3.759,side<0?'dock':'cat',side<0?sun:sea,{h:2.83,canopy:1.117})
   if(lod<2){
     p.box(x,4.853,.735,w-.087,.225,1.866,frost,'paint')
     p.box(x,4.724,1.461,w-.546,.078,.197,light,'lit')
     for(let j=1;j<6;j++)p.box(x+w*(j/6-.5),7.612,.528,.1,4.11,.155,mist,'metal')
     p.box(x,8.282,.538,w-.595,.126,.149,whiteMetal,'metal')
     if(!lod){
        for(const m of [-1,1]){
          const k=x+m*w*.379
          p.line([k,5.76,.34],[k,4.91,1.503],.043,steel,'metal')
          p.rod(k,2.11,.523,.091,4.201,frost,'metal')
          p.box(k,1.692,.681,.38,.544,.169,ink,'paint')
          p.box(k,1.805,.774,.295,.12,.049,light,'lit')
        }
     }
   }
 }
 for(const z of [-12.08,1.02,14.12])monitor(b,pad,z,lod)
 if(lod<2){
   const rear=b.at(0,11.437,-22.175)
   for(let k=-1;k<=1;k++)roofPlant(rear.at(k*7.312),lod,4.471,2.239,1.26)
   const mast=rear.at(-15.41)
   mast.rod(0,1.951,0,.089,3.795,blue,'metal')
   mast.rod(0,3.953,0,.16,.253,coral,'neon')
   if(!lod){
      for(let k=0;k<7;k++)b.box(0,11.509,21.341+k*.392,32.47,.126,.154,whiteMetal,'metal')
      b.box(0,11.528,26.662,34.011,.187,1.348,steel,'grate')
      for(let k=-8;k<=8;k++)b.rod(k*2,12.104,27.24,.038,1.204,sun,'paint')
      b.box(0,12.664,27.24,32.142,.078,.075,sun,'paint')
   }
 }
 pad.commit(b)
}
