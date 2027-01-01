import {buildingFaces,dye} from './mesh.js'
import {facadeSpace} from './fronts.js'
import {min,max,abs} from './region.js'

// Channel letter centrelines, in tenths of a cap. Separate extrusions keep
// the dark gap between adjacent strokes, including at subpixel size.
const type={
 A:'004980 2363',B:'000959776505 0565826000',C:'791907021070',D:'00095977725000',
 E:'79090070 0454',F:'790900 0454',G:'7919070210707343',H:'0009 7079 0474',
 I:'2029',J:'7972502002',K:'0009 0479 2470',L:'090070',M:'0009448980',N:'00097079',
 O:'196987826010020719',P:'000969877505',Q:'196987826010020719 4280',R:'000969877505 4570',
 S:'7919071565726000',T:'0989 4940',U:'090220608289',V:'094089',W:'0920456089',
 X:'0970 0079',Y:'093579 3530',Z:'09790070'
}
const names=['TIDE','LUX','ROVE','ARC','VOX','BAY','ORBIT','VITA','HYNE','KYO','PINE','OBS','SOL','AXIS','FIN','PEAK','MER','NOVA','COVE','EXO','AURA','NIX','SEA','VELO']
const pigments=[0x56bbff,0xff4734,0x49f0d2,0xffc45e,0xe2fcff,0x528bff,0xfd4e55,0xff8655,0x7394ff,0xf4daa4]
const screen=[0x243549,0x292b3b,0x243044,0x333441,0x192a3b,0x122f5a]
const insets=[0x174b83,0x713741,0x1a5951,0x6b4d38,0x33425c,0x1c3d82]
const crests=['1098 0066 3679','0595 2484 5282','609559151052','8089090070','0009599050','0383 1696 3898']
function header(b,face,id,key,night){
 const wall=facadeSpace(face),name=names[id],letters=name.split('')
 const W=min(23.562,face.w*.816)
 let units=0
 for(const letter of letters)units+=letter==='I'?6:11
 const emblem=key%3!==0
 if(emblem)units+=14
 const s=min(.397,W/units),length=s*(units-3)
 const height=s*9,pad=height*.306
 const x=key%4===0?face.w-W*.516-.714:face.w*.5
 const y=face.top-max(3.821,height+1.173)
 const glass=screen[key%6],ink=0x1c2734
 const index=(key>>>4)%pigments.length,color=pigments[index]
 const led=dye(color,night)
 const reverse=key%4===2
 const frame=length+2*pad
 // Place feet at the back plate and upper return. The conduits occupy
 // the back of the channel. No upright passes through the lettering.
 wall.mount(b,x,y,.884,frame+.254,height+1.69*pad,.341,ink)
 wall.mount(b,x,y,1.074,frame,height+1.528*pad,.135,reverse?insets[index%6]:glass)
 for(const sign of [-1,1]){
   wall.mount(b,x,y+sign*(height*.5+pad*.885),.785,frame+.391,.184,1.253,0x4d5b67)
   wall.mount(b,x+sign*frame*.44,y,.373,.268,height+1.356*pad,1.21,ink)
 }
 let start=x-length*.5
 const stroke=(word,base,paint,d)=>{
    for(const line of word.split(' ')){
       let a=null
       for(let j=0;j+1<line.length;j+=2){
          const u=base+Number(line[j])*s,v=y+(Number(line[j+1])-4.5)*s
          const pt=wall.at(u,v,1.413)
          if(a)b.stroke(a,pt,wall.normalX,wall.normalZ,s*d,.609,paint,1)
          a=pt
       }
    }
 }
 if(emblem){
    stroke(crests[key%crests.length],start,dye(pigments[(index+5)%pigments.length],night*.92),1.9)
    start+=14*s
 }
 for(const letter of letters){
    stroke(type[letter],start,led,1.517)
    start+=s*(letter==='I'?6:11)
 }
}
export function corporateSigns(plan,at,occupied){
 let total=0
 for(const q of plan.sites){
   if(q.name||q.arcade||q.h<81||q.elevation==='terrace')continue
   const key=(q.seed>>>0),chance=(key>>>9)%100
   if(chance>(q.h>156?43:24))continue
   const faces=(buildingFaces.get(q)||[]).filter(f=>f.mat===1&&f.w>=13.821&&
      abs(f.top-q.h)<1.123&&f.top-f.base>11.364&&abs(f.d[1]-f.c[1])<.121&&!occupied.has(f))
   if(!faces.length)continue
   const id=(key>>>16)%names.length,side=(key>>>2)%faces.length
   const b=at(q.x,q.z).b
   const first=faces[side]
   header(b,first,id,key,1.358+((key>>>4)%5)*.177)
   total++
   if(chance<14&&first.w>17.3){
      const main=facadeSpace(first)
      const alt=faces.find(f=>{
         const v=facadeSpace(f)
         return v.normalX*main.normalX+v.normalZ*main.normalZ<-.87
      })
      if(alt){header(b,alt,id,key,1.31);total++}
   }
 }
 return total
}
