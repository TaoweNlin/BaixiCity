import {Panels,samples,lineRun,bar,pi,signs,pale,white,ink,deep,silver,steel,carbon,
 honey,foam,rose,orange,lemon,turquoise,porcelain} from './envelope.js'
import {kiosks,board,badge} from './art.js'
import {frontCase} from './counter.js'
import {duty,kioskFloor} from './benches.js'

function roof(g,i,lod,base,trim){
 const b=g.b,top=g.mat('canvas'),edge=g.mat('paint')
 const ribs=lod===2?4:8,n=lod===2?3:lod?5:8
 const p=(u,v,dy=0)=>{
    const x=(u-.5)*4.146,z=(.5-v)*4.358
    const roofline=i%3===0?.583*Math.sin(pi*v):i%3===1?.449*(1-Math.abs(v-.5)*2):.317*Math.pow(Math.sin(pi*v),2)
    return [x,2.82+roofline+.232*(x/2.072)**2+.021*i+dy,z]
 }
 for(let k=0;k<ribs;k++){
   const tint=k%4===0?trim:k%4===1?base:k%4===2?pale:trim
   top.grid(1,n,(u,v)=>p((u+k)/ribs,v),tint)
   if(lod<2)top.grid(1,n,(u,v)=>p((u+k)/ribs,v,-.047),k%2===0?pale:tint,true)
   for(const v of [0,1]){
      const z=v===0?1:-1,lo=(k+v)/ribs,hi=(k+1-v)/ribs
      edge.face(p(lo,v,-.166),p(hi,v,-.166),p(hi,v,.023),p(lo,v,.023),tint)
      if(lod===0)bar(b,p(lo,v,-.163),p(hi,v,-.163),.019,white)
   }
   if(!lod&&k>0)edge.grid(1,n,(u,v)=>p(k/ribs+.009*(u-.5),v,.015),white)
 }
 for(const side of [0,1]){
    const f=(t,y)=>p(side,side?t:1-t,y)
    for(let k=0;k<n;k++)edge.face(f(k/n,-.058),f((k+1)/n,-.058),f((k+1)/n,.023),f(k/n,.023),pale)
    if(lod<2)edge.grid(1,n,(u,v)=>p(side?1-.025+u*.025:.025*u,v,.023),pale)
 }
 if(!lod){
   for(let k=0;k<3;k++)lineRun(b,samples(4,t=>p(t,k*.38+.12,-.075)),.026,white)
   for(let k=1;k<4;k++)edge.grid(1,n,(u,v)=>p(k/4+.018*(u-.5),v,-.072),white,true)
 }
}

function booths(b,i,lod){
 const [,,,,,base,trim]=kiosks[i]
 const g=new Panels(b)
 b.solid(0,0,3.773,3.573,1.329,0,'market.counter')
 b.solid(0,0,4.112,4.176,.925,2.329,'market.canopy')
 b.box(0,kioskFloor*.5,0,3.816,kioskFloor,3.633,carbon,'metal')
 b.anchor('light',0,2.35,.21,0,{fixture:'canopy',color:0xffdb8f,power:3.5,reach:3.32})
 for(const s of signs){
   const f=b.at(0,0,0,s>0?0:pi)
   frontCase(f,i,lod,base,trim,s<0)
   for(const side of signs){
     const tip=[3.347,3.181,3.047][i%3]+i*.021
     f.box(side*1.684,tip*.5,1.345,.135,tip,.118,pale,'paint')
     if(lod<2){
        f.box(side*1.687,.426,1.341,.166,.731,.162,base,'metal')
        bar(f,[side*1.688,2.286,1.342],[side*1.943,2.951+i*.021,2.132],.044,silver)
     }
   }
   f.box(0,2.586,1.698,3.493,.429,.124,base,'paint')
   if(lod===2)continue
   board(f,'k'+i,0,2.567,1.776,1.968,.391)
   f.box(0,2.341,1.691,3.467,.096,.195,white,'paint')
   f.box(0,2.277,1.698,3.157,.029,.035,0xffecb2,'lit')
   if(lod===1)continue
   for(const side of signs){
     bar(f,[side*1.64,2.719,1.329],[side*1.616,2.678,1.693],.043,steel)
     for(let j=0;j<3;j++)f.box(side*(1.193+j*.181),2.574,1.769,.059,.288,.041,trim,'paint',0,-.42*side)
     const lamp=f.at(side*1.431,2.173,1.293)
     lamp.box(0,.371,0,.024,.756,.024,ink,'metal')
     lamp.rod(0,0,0,.083,.091,trim,'coat')
     lamp.put('globe',0,-.052,0,.123,.143,.123,0xffe0a3,'lit')
   }
 }
 if(lod<2){
   const staffed=!!duty[i]
   if(staffed){
      // Clear central service bay, product shelves on the side walls. The
      // elevated menu rail keeps both the cashier's sightline and hands free.
      b.box(0,2.336,0,2.981,.637,.127,base,'paint')
      for(const side of signs)bar(b,[side*1.292,2.526,0],[side*1.292,3.318+i*.021,0],.033,silver)
      for(const side of signs){
         const x=side*1.352
         b.box(x,.67,0,.361,1.098,1.349,base,'paint')
         b.box(x,1.234,0,.405,.087,1.397,honey,'wood')
         b.box(side*1.523,1.684,0,.064,.814,1.261,base,'metal')
         if(!lod)for(let k=-2;k<3;k++){
            b.box(x,1.387,.221*k,.18,.222,.165,k%2?trim:white,'paint')
            b.box(x,1.512,.221*k,.197,.043,.18,steel,'metal')
         }
      }
   }else b.box(0,1.134,0,2.485,1.997,.158,base,'paint')
   for(const s of signs){
     const f=b.at(0,0,0,s>0?0:pi)
     if(staffed){
       badge(f,'m'+i,0,2.353,.118,1.991,.419,carbon)
       if(!lod)f.box(0,2.912,1.301,3.483,.127,.157,porcelain,'paint')
       continue
     }
     badge(f,'m'+i,0,1.844,.132,1.739,.408,carbon)
     f.box(0,1.391,.173,2.481,.057,.36,honey,'wood')
     f.box(0,1.032,.383,2.453,.053,.322,pale,'paint')
     if(!lod){
       for(let t=0;t<4;t++){
         const x=(t-1.5)*.427
         f.box(x,1.175,.336,.146,.23,.153,t%3===0?trim:white,'paint')
         f.box(x,1.303,.336,.156,.035,.168,steel,'metal')
       }
       f.box(0,2.912,1.301,3.483,.127,.157,porcelain,'paint')
     }
   }
   for(const s of signs){
     const f=b.at(s*1.664,0,0,s*pi/2)
     f.box(0,2.654,.02,2.791,.201,.099,base,'paint')
     f.box(0,.414,.02,2.788,.56,.086,base,'paint')
     if(!lod){
        for(const side of signs)f.box(side*1.146,1.7,.028,.058,2.166,.074,silver,'metal')
        f.box(0,.317,.07,2.431,.064,.046,trim,'paint')
        f.box(0,1.358,.01,.202,2.016,.091,steel,'metal')
        badge(f,'m'+i,0,1.757,.096,1.827,.428,white)
     }
   }
 }
 roof(g,i,lod,base,trim)
 g.close()
}

function beacon(b,lod,tall){
 const y=tall?4.862:3.72
 b.solid(0,0,1.477,1.477,.47,0,'bollard')
 b.solid(0,0,tall?.658:.458,tall?.658:.473,y+.59,.365,'lamp')
 if(tall)b.anchor('light',0,y+.11,0,0,{fixture:'street',color:0xffca73,power:8.3,reach:6.3})
 b.rod(0,.121,0,.868,.242,silver,'metal',0,0,!lod)
 b.rod(0,.376,0,.653,.286,white,'paint',0,0,!lod)
 b.rod(0,.518+y*.415,0,.237,.079+y*.836,deep,'metal')
 if(tall){
    b.rod(0,y-.331,0,.582,.194,white,'paint')
    b.rod(0,y+.079,0,.382,.739,0xffb053,'lit',0,0,!lod)
    b.rod(0,y+.554,0,.54,.214,rose,'paint')
    b.rod(0,y+.745,0,.266,.318,white,'paint')
    b.rod(0,y+.99,0,.077,.629,silver,'metal')
    if(!lod){
      for(let i=0;i<6;i++){
        const f=b.at(0,0,0,i*pi/3)
        f.rod(0,y+.056,.396,.028,.784,white,'paint')
        bar(f,[0,y-1.056,.22],[0,y-.446,.471],.029,silver)
      }
      for(let k=0;k<4;k++)b.rod(0,.94+k*.792,0,.261,.398,white,'paint')
      b.put('ball',0,y+1.355,0,.196,.196,.196,rose,'lit')
    }
 }else{
   b.box(0,2.053,0,.435,3.431,.283,white,'paint')
   b.box(0,y+.036,0,.784,.084,.37,orange,'paint')
   if(lod<2)for(const s of signs){
     const f=b.at(0,0,0,s<0?pi:0)
     f.box(0,1.968,.248,.327,2.722,.045,pale,'paint')
     for(let i=0;i<19;i++)f.box(.038, .775+i*.137,.281,i%5?.157:.31,.04,.029,i%5?deep:rose,'paint')
   }
 }
}
const kiosk=/^海棠彩棚(10|[1-9])$/
export function wharf(b,item,lod){
 const i=kiosk.exec(item.name)
 if(i)booths(b.at(item.x,0,item.z),+i[1]-1,lod)
 else if(item.name==='海棠引航灯'||item.name==='潮高标尺')
   beacon(b.at(item.x,0,item.z),lod,item.name==='海棠引航灯')
 else return false
 return true
}
