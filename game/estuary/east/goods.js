// Intermodal cargo. One orientation for both axes, corner castings at true
// module pitch. The reefer group has a separate condenser end.
import {PI,turn,ink,mist,frost,blue,steel,pane,azure,sea,sun,coral,shell,light,
        Pad,measure,align,seq,pipe} from './skin.js'
import {sign} from './livery.js'
import {freightTag} from './freight-labels.js'

function doors(b,w,d,h,c){
 for(const side of [-1,1]){
   const p=b.at(w/2-.047,h/2,d*.231*side,PI/2)
   p.box(0,0,.015,d*.438,h-.365,.081,c,'paint')
   for(const s of [-1,1]){
     const a=d*s*.128
     p.box(a,0,.084,.049,h-.22,.048,mist,'metal')
     for(const y of [-.823,-.41,.169,.752])p.box(a,y,.122,.095,.078,.064,steel,'metal')
     p.box(a-.082,-.496,.138,.215,.047,.057,shell,'metal')
   }
   for(const y of [-.91,.0,.91])p.box(side*(-d*.216),y,.111,.157,.084,.061,steel,'metal')
   p.box(0,-.756,.086,.392,.174,.035,ink,'coat')
 }
}
export function unit(b,lod,span,d,color,reefer,id){
 const h=2.566,w=span-.066
 const logo=Math.min(2.907,w*.363),pos=w<8?-w*.246:-w*.278
 if(lod===2){
   b.box(0,h*.5,0,w,h,d,color,'paint')
   for(const t of [-1,1])sign(b,reefer?'power':'freight',t*pos,h*.635,t*(d*.5+.035),logo,logo*.417,t>0?0:PI)
   return
 }
 const channel=!lod?((color&0xfefefe)>>1)+((color&0xfcfcfc)>>2)+((color&0xf8f8f8)>>3):color
 b.box(0,h*.5,0,w-.22,h-.14,d-.19,channel,'ribs')
 for(const edge of [-1,1]){
    const x=edge*(w/2-.083)
    const z=edge*(d/2-.075)
    b.box(x,h*.5,0,.132,h-.119,d-.141,color,'paint')
    b.box(x,h-.083,0,.158,.165,d-.03,color,'coat')
    for(const side of [-1,1]){
      b.box(x,h*.5,side*(d/2-.091),.16,h,.167,color,'coat')
      if(!lod){
         for(const top of [0,h-.164]){
            b.box(x,top+.082,side*(d/2-.083),.182,.164,.186,steel,'metal')
            b.box(x,top+.084,side*(d/2+.012),.081,.05,.017,ink,'rubber')
         }
      }
    }
    for(const y of [.075,h-.076])b.box(0,y,z,w-.18,.15,.14,color,'paint')
    const p=b.at(0,0,0,edge>0?0:PI)
    if(lod===1){
       sign(p,reefer?'power':'freight',pos,h*.635,d*.5+.029,logo,logo*.417)
       p.box(w*.35,1.764,d*.5-.027,.713,.163,.056,mist,'paint')
       for(let k=-4;k<5;k++)p.box(k*(w-1.1)/9,h*.5,d*.5-.086,.128,h-.372,.08,color,'coat')
    }
    if(!lod){
       const n=Math.round(w/.294)
       for(let k=1;k<n;k++){
         const pos=(k/n-.5)*(w-.267)
         p.box(pos,h*.5,d*.5-.104,.137,h-.493,.091,color,'coat')
       }
       p.box(pos,h*.633,d*.5-.017,logo+.031,logo*.417+.046,.117,color,'paint')
       sign(p,reefer?'power':'freight',pos,h*.635,d*.5+.05,logo,logo*.417)
       p.box(w*.36,1.725,d*.5,.821,.335,.055,ink,'coat')
       for(let k=0;k<4;k++)p.box(w*.333+k*.174,1.758,d*.5+.04,.135,.134,.035,frost,'paint')
       for(let k=0;k<3;k++)p.box(w*.333+k*.21,.333,d*.5-.03,.149,.089,.039,sun,'lit')
    }
 }
 if(!lod){
   doors(b,w,d,h,color)
   if(!reefer){
      const rear=b.at(-w/2,0,0,-PI*.5)
      for(let i=-5;i<=5;i++)rear.box(i*.185,h*.5,-.017,.079,h-.361,.086,color,'coat')
      rear.box(.377,1.883,.046,.941,.424,.069,blue,'paint')
      sign(rear,'freight',.377,1.883,.089,.907,.39)
      rear.box(-.656,.527,.04,.318,.149,.052,sun,'paint')
   }else{
      const v=b.at(-w/2,0,0,-PI/2)
      v.box(0,1.28,-.05,d-.38,2.19,.11,mist,'metal')
      v.box(0,1.67,.021,1.718,1.13,.075,ink,'grate')
      for(let y=0;y<7;y++)v.box(0,1.165+y*.162,.075,1.735,.055,.054,steel,'metal')
      v.box(.41,.632,.048,.473,.42,.14,blue,'coat')
      v.box(.41,.702,.123,.325,.112,.048,light,'lit')
      v.rod(-.476,.641,.064,.287,.117,steel,'grate',PI/2)
   }
   // Hinge and corrugation caps for the view from the elevated promenade.
   for(let j=1;j<31;j++)b.box((j/31-.5)*(w-.32),h-.049,0,.083,.059,d-.258,color,'paint')
   for(const x of [-w*.413,w*.413])b.box(x,h-.033,0,.039,.047,d-.124,mist,'metal')
 }
}
export function cargo(b,item,lod){
 const [x,z]=measure(item),w=Math.max(x,z),d=Math.min(x,z)-.042
 const p=align(b,item),reefer=item.name.startsWith('冷藏')
 const number=Number(item.name.at(-1))
 const tones=[0x0e67b1,0xf87343,0x00abb8,0x315792,0xefece3,0xf0a024,0x4c7796]
 const key=Array.from(item.name).reduce((a,t)=>a+t.charCodeAt(0),0)%7
 // Keep the marked service aisles open to the winches and the ferry.
 const stacked=!reefer&&!item.name.startsWith('快运')&&number%3===2
 p.solid(0,0,w-.05,d,stacked?5.132:2.566,0,'yard.container')
 unit(p,lod,w,d,reefer?frost:tones[key],reefer,number)
 if(stacked)unit(p.at(0,2.566,0),lod,w,d,tones[(key+2)%7],false,number+1)
}
export function capstan(b,item,lod){
 const p=b.at(item.x,0,item.z)
 p.solid(0,0,4.738,2.736,3.22,0,'yard.winch')
 p.rod(0,.186,0,3,.35,mist,'concrete',0,0,!lod)
 p.rod(0,.427,0,2.63,.17,ink,'grate',0,0,!lod)
 p.box(0,1.501,0,3.52,1.26,1.32,blue,'metal')
 p.rod(0,2.01,0,1.09,3.51,steel,'metal',0,PI/2,!lod)
 for(const s of [-1,1]){
   p.box(s*2,1.266,0,.37,1.57,2.431,sea,'paint')
   p.rod(s*2,2.047,0,1.214,.389,sea,'paint',0,PI/2,!lod)
   p.rod(s*1.639,2.015,0,1.275,.132,sun,'paint',0,PI/2,!lod)
   if(lod<2){
      p.rod(s*2.243,2.01,0,.574,.193,blue,'metal',0,PI/2,!lod)
      p.rod(s*2.351,2.01,0,.303,.092,frost,'paint',0,PI/2,!lod)
      p.box(s*2,.717,0,.565,.397,2.888,steel,'metal')
      if(!lod)for(let j=0;j<6;j++)p.rod(s*2.359,2.013+Math.sin(j*turn/6)*.443,Math.cos(j*turn/6)*.443,.052,.092,mist,'metal',0,PI/2)
   }
 }
 if(!lod){
   for(let i=0;i<26;i++)p.rod((i-12.5)*.118,2.01,0,1.106,.085,0x7c8893,'metal',0,PI/2,true)
   for(const z of [-1.795,1.795]){
     p.rod(0,.845,z,.175,3.19,steel,'metal',0,PI/2,true)
     for(const x of [-1.54,1.54])p.box(x,.724,z,.191,.603,.43,sun,'paint')
   }
 }
}

export function tank(b,item,lod){
 const p=b.at(item.x,0,item.z)
 const r=measure(item)[0]*.487
 // Narrow chord strips approximate the circular pool instead of
 // excluding the four accessible corners of its bounding square.
 for(let j=-5;j<=5;j++){
   const z=j*r/5.5
   const half=Math.sqrt(r*r-z*z)
   p.solid(0,z,half*2,r/5.5+.016,2.19,-.03,'yard.pump')
 }
 const n=lod===2?16:lod?25:44
 const style=Number(item.name.at(-1))
 const pad=new Pad(),loop=seq(n-1,j=>[Math.sin(turn*j*(n-1)/n)*r,Math.cos(turn*j*(n-1)/n)*r])
 pad.slab(loop,.009,1.983,mist,'concrete')
 pad.ledge(loop,1.839,.272,.271,frost,'paint')
 pad.ledge(loop,.323,.161,.063,azure,'paint')
 pad.commit(p)
 const lid=p.at(0,2.08,0,style*1.024)
 lid.rod(0,.065,0,r-.142,.16,0x178baf,'glass',0,0,lod!==2)
 lid.rod(0,.642,0,1.494,1.093,steel,'ribs')
 lid.rod(0,1.245,0,1.72,.195,shell,'paint')
 lid.box(0,.34,0,2*r+.112,.259,1.36,steel,'grate')
 if(lod===2)return
 for(const z of [-.668,.668]){
   lid.rod(0,1.399,z,.056,2*r,sea,'metal',0,PI/2)
   for(let i=-5;i<=5;i++)lid.rod(r*i/5,.93,z,.043,.974,frost,'metal')
 }
 if(lod===0){
   const c=loop.map(([x,z])=>[x,3.21,z])
   pipe(p,[...c,c[0]],.058,steel,'metal',true)
   for(let i=0;i<n;i++)p.rod(loop[i][0],2.656,loop[i][1],.045,1.12,sea,'metal')
   for(let i=0;i<4;i++)lid.box(0,1.47+i*.126,0,1.463,.11,1.367,steel,'metal',i*PI*.5)
 }
}
export function inspection(b,item,lod){
 const [w,d]=measure(item),p=b.at(item.x,0,item.z)
 p.box(0,5.539,0,w,.357,d,blue,'metal')
 p.box(0,5.772,0,w-.18,.18,d-.183,frost,'paint')
 const west=item.name.endsWith('1')
 const tone=west?azure:sea
 p.box(0,5.667,d*.493,5.692,1.313,.291,tone,'metal')
 freightTag(p,'run',.512,5.672,d*.493+.166,4.187,.994)
 freightTag(p,west?1:2,-1.988,5.662,d*.493+.171,1.084,1.09)
 p.box(0,5.733,-d*.483,4.807,.764,.375,tone,'metal')
 if(lod<2){
    p.box(0,5.921,0,w-.536,.127,d-.51,steel,'metal')
    for(let j=0;j<5;j++){
       const x=(j-2)*(w-.714)/5
       p.box(x,6.021,0,(w-.956)/5-.076,.107,d-.699,0x214775,'glass')
       p.box(x,5.247,-.453,.437,.288,.812,blue,'metal')
       p.box(x,5.16,-.059,.286,.178,.109,sea,'glass')
       if(!lod){
          p.box(x,5.136,.012,.119,.082,.059,light,'lit')
          for(const k of [-1,1])p.box(x+1.051*k,6.091,0,.037,.038,d-.788,mist,'metal')
       }
    }
 }
 for(const s of [-1,1]){
   p.solid(w*.416*s,0,.738,.855,5.402,0,'yard.post')
   p.box(w*.416*s,2.695,0,.53,5.38,.61,steel,'metal')
   p.box(0,5.53,s*d*.5,w-.072,.164,.055,sun,'lit')
   if(lod<2){
     const x=s*w*.416
     p.box(x,2.258,.363,.594,1.832,.134,tone,'paint')
     p.box(x,2.584,.467,.437,.787,.148,ink,'rubber')
     for(const k of [-1,1])p.rod(x,2.576+k*.169,.548,.131,.087,west&&k===1?coral:!west&&k<0?light:steel,west&&k>0||!west&&k<0?'lit':'metal',PI/2)
     p.box(x,3.644,.368,.719,.594,.173,blue,'metal')
     freightTag(p,west?1:2,x,3.644,.472,.514,.518)
     p.box(x-s*.335,2.811,0,.19,2.822,.333,mist,'metal')
     p.box(x-s*.435,2.817,0,.076,2.513,.173,light,'lit')
     p.box(w*.416*s,.576,0,.734,1.137,.818,sun,'paint')
     for(let i=0;i<3;i++)p.box(w*.416*s,.32+i*.27,0,.744,.122,.853,ink,'paint')
     for(const k of [-1,1])p.line([s*w*.416,4.18,0],[s*w*.416,5.4,k*d*.411],.088,mist,'metal',true)
     p.box(0,5.303,s*1.732,w*.68,.13,.291,light,'lit')
   }
 }
}
