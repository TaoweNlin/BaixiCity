import {pi,signs,samples,lineRun,rails,bar,white,pale,porcelain,silver,ink,carbon,steel,glass,
  foam,aqua,deep,blue,orange,lemon,turquoise,honey,cedar} from './envelope.js'
import {board,badge} from './art.js'

// The entrance datum is the point in the gameplay survey, not a guessed
// centroid. Registration uses the closest tangent, including chamfered bays.
export function entry(g){
 const d=g.door
 return d.f.at(d.shift,0,0)
}
export function portal(g,key,colour,span=6.8,canopy=1.48,y=3.49,sign=white){
 const b=entry(g),w=span,lod=g.lod
 const K=Math.min(1.73,w*.31),height=y-.1
 b.box(0,height*.5,.127,w,height,.26,ink,'coat')
 if(lod<2){
   for(const s of signs){
     b.box(s*(w*.5-.132),height*.5,.293,.26,height,.215,white,'paint')
     b.box(s*(K+.083),height*.48,.308,.127,height*.94,.151,silver,'metal')
     b.box(s*K*.5,1.413,.272,K-.093,2.742,.055,glass,'glass')
     b.box(s*K*.5,1.552,.311,K-.089,.093,.058,steel,'metal')
     const width=w*.5-K-.48
     if(width>.161){
       b.box(s*(K+.17+width*.5),height*.489,.276,width,height*.887,.041,blue,'glass')
       b.box(s*(K+.17+width*.5),height*.949,.279,width,.045,.037,0xffd8a5,'lit')
     }
     if(!lod){
       b.box(s*(w*.5-.209),1.76,.426,.038,3.07,.054,colour,'lit')
       b.box(s*K*.5,.25,.309,K-.088,.237,.053,steel,'metal')
       b.rod(s*.235,1.448,.398,.023,.798,pale,'metal')
       for(const y0 of [1.107,1.778])b.line([s*.235,y0,.298],[s*.235,y0,.4],.022,pale,'metal')
       for(let i=0;i<3;i++)b.box(s*K*.48,.992+.144*i,.31,.116,.046,.036,foam,'sign')
     }
   }
   b.box(0,2.866,.288,2*K+.27,.123,.24,silver,'metal')
   b.box(0,3.018,.329,2*K,.111,.052,colour,'lit')
   b.box(0,.034,.445,2*K,.068,.307,carbon,'rubber')
 }
 const depth=Math.max(.89,canopy)
 b.box(0,y,depth*.5,w+.71,.212,depth,sign,'paint')
 b.box(0,y+.099,depth-.056,w+.79,.166,.175,colour,'paint')
 b.box(0,y-.083,depth*.48,w+.33,.067,depth*.815,honey,lod?'paint':'wood')
 if(!lod){
   for(const side of signs){
     const x=side*(w*.5-.25)
     bar(b,[x,y-.011,depth-.16],[x,y+.739,.09],.038,silver)
     b.box(x,y-.113,depth*.51,.084,.03,depth*.77,0xfff2bc,'lit')
   }
   for(let i=0;i<7;i++)b.box(w*(i-3)/8,y-.12,depth*.69,.24,.039,.093,0xfff1ca,'lit')
 }
 if(key){
   const cw=Math.min(5.92,w*.913)
   badge(b,key,0,y+.146+cw*.125,depth-.17,cw,cw*.237,sign)
 }
}

export function canopy(b,lod,x,y,w,d,c,edge=white,fall=.428){
 const f=b.at(x,Math.max(y,4.066),0),H=Math.hypot(d,fall),angle=Math.atan(fall/d)
 if(lod===2){
   f.box(0,-fall*.5,d*.5,w,.117,H,c,'paint',0,0,angle)
   return
 }
 f.box(0,0,.115,w+.024,.223,.2,ink,'metal')
 f.box(0,-fall*.5,d*.5,w,.063,H,c,'canvas',0,0,angle)
 f.box(0,-fall-.088,d,w,.215,.075,c,'canvas')
 f.box(0,-fall-.184,d+.019,w,.038,.082,edge,'paint')
 if(!lod){
   const n=Math.max(3,Math.round(w/.733))
   for(let j=0;j<n;j++){
     const xx=(j+.5-n*.5)*w/n
     f.box(xx,-fall*.5+.03,d*.5+.027,.053,.033,H,edge,'paint',0,0,angle)
     f.box(xx,-fall-.084,d+.048,.053,.165,.036,edge,'paint')
   }
   for(const s of signs){
     const xx=s*(w*.5-.113)
     bar(f,[xx,-.824,.084],[xx,-fall-.084,d-.143],.031,pale)
     bar(f,[xx,-.066,.084],[xx,-fall-.062,d-.058],.034,steel)
   }
   f.box(0,-fall-.112,d-.139,w-.243,.054,.059,0xffeabd,'lit')
 }
}

export function screen(f,lod,key,x,y,z,w,h,colour=white){
 f.box(x,y,z,w+.282,h+.244,.181,colour,'paint')
 f.box(x,y,z+.105,w+.105,h+.111,.059,ink,'metal')
 board(f,key,x,y,z+.153,w,h)
 if(lod<2){
   for(const s of signs){
     f.box(x+s*w*.46,y,z*.475,.193,h*.79,z+.033,carbon,'metal')
     f.box(x+s*(w*.5+.117),y,z+.095,.025,h-.089,.025,foam,'lit')
   }
 }
}

// Exposed fluted fins and bulkhead bays alternate with the existing game
// curtain glass. Air-handling grilles are confined to the service elevation.
export function fins(f,lod,x,y,width,height,depth=.257,colour=white,spacing=.46,sign=1){
 f.box(x,y,.06,width,height,.134,carbon,'ribs')
 if(lod===2)return
 const n=Math.max(2,Math.round(width/spacing/(lod===1?2:1)))
 for(let j=0;j<n;j++)f.box(x+width*((j+.5)/n-.5),y,.102+.43*depth,lod?.12:.092,height+.013,depth,colour,'paint',sign*.31)
 if(!lod){
   for(const s of signs)f.box(x,y+s*(height*.5-.059),depth*.42,width,.12,.81*depth,silver,'metal')
 }
}
export function shutter(f,lod,x,w,h){
 f.box(x,h*.5,.086,w,h,.223,steel,'ribs')
 if(lod===2)return
 for(const s of signs){
   f.box(x+s*w*.5,h*.5,.217,.125,h,.263,carbon,'metal')
   if(!lod)for(let i=1;i<=4;i++)f.box(x+s*w*.5,i*.25,.364,.119,.106,.036,lemon,'paint')
 }
 f.box(x,h,.26,w+.187,.26,.419,white,'paint')
 if(!lod){
   for(let j=0;j<14;j++)f.box(x,.127+j*(h-.24)/14,.21,w-.143,.025,.044,silver,'metal')
   f.box(x,1.64,.237,w*.64,.223,.064,ink,'glass')
   for(const k of signs)f.box(x+k*w*.189,1.64,.281,.044,.232,.038,silver,'metal')
   f.box(x,.118,.286,w,.194,.164,carbon,'rubber')
 }
}

export function sill(g,y,thick=.29,depth=.41,col=white,accent=null){
 g.lip(y,y+thick,depth,col,'paint')
 if(g.lod<2)g.lip(y-.089,y-.015,depth*.63,steel,'metal')
 if(g.lod===0&&accent)g.lip(y+.031,y+.065,depth+.026,accent,'lit',depth-.016)
}

// A continuous folded wave, mapped along an outline rather than a straight
// mesh decal. The return and soffit are real facets at every station.
export function ribbon(g,fn,thick,out,colour,face=colour){
 const k=g.mat('paint')
 const a=g.rim(out),c=g.rim(.004)
 for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length,n=Math.max(1,Math.ceil(g.sides[i].L/(g.lod===2?4:g.lod?2:1.09)))
   const at=(r,u,dh=0)=>{
     const x=r[i][0]+u*(r[j][0]-r[i][0]),z=r[i][1]+u*(r[j][1]-r[i][1])
     return [x,fn(g.loop[i][0]+u*(g.loop[j][0]-g.loop[i][0]),g.loop[i][1]+u*(g.loop[j][1]-g.loop[i][1]))+dh,z]
   }
   for(let t=0;t<n;t++){
     const lo=t/n,hi=(t+1)/n
     const p=at(a,lo),q=at(a,hi),r=at(a,hi,thick),s=at(a,lo,thick)
     k.face(p,q,r,s,face)
     if(g.lod<2){
       k.face(at(c,lo),at(c,hi),q,p,colour)
       k.face(s,r,at(c,hi,thick),at(c,lo,thick),colour)
     }
   }
 }
}

export function mullions(g,y,Y,module,deep=.236,colour=porcelain){
 rails(g,y,Y,module,deep,colour)
 if(!g.lod)for(const s of g.sides){
   if(s.L<=2.4)continue
   s.f.box(0,Y-.17,.082,s.L-.07,.086,.176,steel,'metal')
   s.f.box(0,y+.218,.077,s.L-.101,.048,.165,silver,'metal')
 }
}

export function reception(g,x,y,z,w=4,side=0){
 if(g.lod)return
 const b=g.b.at(x,y,z,side)
 for(const s of signs){
   const f=b.at(w*.47*s,0,0)
   f.rod(0,.23,0,.307,.46,pale,'ceramic')
   f.rod(0,.468,0,.302,.023,cedar,'wood')
   for(let i=0;i<6;i++){
     const angle=i*pi/3
     f.plant(Math.cos(angle)*.145,.68,.16*Math.sin(angle),.24,.42,.23,i%2?0x3d9454:0x81bd53,angle)
   }
 }
}
