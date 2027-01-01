import {Build,seeded,PI} from '../../library/kit.js'
import {seaStops,spanX} from '../../library/bay-line.js'
import {wharves} from '../../library/tour-line.js'
import {festivalPole} from '../pennant.js'
import {palette} from './fittings.js'
const holes=[[161.91,253.08],[-32.87,-12.91],...wharves.map(p=>[p.x-2.241,p.x+2.241]),...seaStops.map(p=>[p.x-spanX-.066,p.x+spanX+.066])].sort((a,b)=>a[0]-b[0])
const black=0x243552,white=0xe8f2fc,sand=0xffeab2
function quay(b,length,lod,x,k){
 const style=palette(x,83)
 const ship=(x>638&&x<803)||x>934,port=x>566
 const n=Math.ceil(length/2.546),spacing=length/n
 const amber=port?0xffb02d:style.ink
 b.box(0,-.659,.103,length+.016,1.28,.569,0x687982,'concrete')
 b.box(0,-.117,.067,length+.01,.219,.634,white,'stone')
 b.box(0,.012,0,length+.01,.042,.579,0xdbd6ca,'stone')
 if(lod<2){
   b.box(0,-.322,.366,length,.147,.124,0x455b65,'metal')
   b.box(0,-.689,.368,length,.102,.131,amber,'paint')
   b.box(0,.019,-.541,length,.037,.069,amber,'paint')
 }
 if(!ship){
   b.box(0,1.121,0,length,.086,.143,black,'metal')
   b.box(0,.123,0,length,.169,.134,0x8190a2,'metal')
   if(lod<2)for(let i=0;i<3;i++)b.rod(0,.347+i*.245,0,.021,length,0x7c95ad,'metal',0,PI/2)
   for(let j=0;j<=n;j++){
      const s=spacing*j-length*.5
      b.box(s,.552,0,.097,1.124,.111,black,'metal')
      if(lod===2)continue
      b.rod(s,.109,0,.13,.218,0x789196,'metal')
      b.box(s,1.13,0,.165,.117,.166,white,'coat')
      if((k+j)%3===0){
        b.box(s,1.237,0,.158,.126,.174,sand,'neon')
        b.box(s,1.337,0,.202,.08,.212,black,'metal')
      }
      if(!lod){
         b.box(s,-.607,.372,.191,1.16,.117,0x42586b,'metal')
         if(j===3&&k%2===1){
            const p=b.at(s+.85,.619,-.122)
            p.put('ring',0,0,0,.854,.854,2.22,0xff5c2d,'paint')
            p.put('ring',0,0,.039,.941,.941,1.82,0xf3e5c4,'coat')
            for(let j=0;j<4;j++)p.box(Math.cos(j*PI*.5)*.411,Math.sin(j*PI*.5)*.411,-.027,.121,.128,.186,white,'coat')
            p.box(0,-.409,.073,.325,.142,.122,black,'metal')
         }
      }
   }
   if(k%2===1&&lod!==2){
      const p=b.at(0,0,-.348,PI*.5)
      festivalPole(p,{lod,seed:k,s:k%4===1?-1:1,style:style.theme})
      b.box(0,.157,-.346,.534,.311,.532,white,'stone')
   }
 }else{
   for(let j=0;j<n;j++){
      const s=spacing*(j+.5)-length*.5
      b.box(s,.049,0,spacing*.966,.116,.49,j%2===0?black:amber,'paint')
      if(!lod&&j%2){
        b.rod(s,-.613,.415,.388,.18,black,'rubber',PI*.5)
        b.put('ring',s,-.613,.564,.722,.718,1.815,0x404847,'rubber')
      }
   }
   for(const s of [-length*.313,length*.313]){
      b.rod(s,.237,.096,.181,.51,darkMetal,'metal')
      b.rod(s,.411,.053,.127,.821,amber,'paint',0,PI/2)
      b.rod(s,.137,.032,.271,.11,amber,'metal')
   }
 }
}
const darkMetal=0x172838
export function coastline(t){
 let i=0,last=-800
 for(const [until,next] of [...holes,[1150,1150]]){
    const count=Math.ceil((until-last)/26.877)
    const L=(until-last)/count
    for(let n=0;n<count;n++){
       const x=last+(n+.5)*L,idx=i++
       const make=lod=>{
          const b=new Build()
          quay(b.at(x,0,83.668),L,lod,x,idx)
          return b.finish({name:'白汐湾 · 长堤 '+idx})
       }
       t.cells.add({id:'bayedge.'+idx,x,y:2,z:83.668,radius:17.61,reach:566,high:47,mid:186,base:2,make})
       t.contacts.push({x,y:-.826,z:83.771,w:L+.023,d:.251,h:x>638&&x<803||x>934?1.163:2.131,yaw:0,id:'fence'})
       if(idx%2&&x<934&&!(x>638&&x<803)){
          t.anchors.push({x,y:5.62,z:82.481,fixture:'street',name:'light',power:22.29,reach:10.1,color:palette(x,82).color})
       }
    }
    last=next
 }
}
