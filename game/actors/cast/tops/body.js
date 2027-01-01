import {pi,mix,clamp,ramp,bell,spot,profile,torso,grid,ring,stroke,tint,signs,skin} from './cut.js'

// Each section is [image row, half width, front, back, depth axis,
// half opening]. The last two rails of an open shell are the zipper
// tracks and are also used by the collar, tape, teeth and waist rib.
const ruby=profile([
 [190,24,24,-21,3,19],[199,34,27,-27,3,20],[203,44,28,-28,3,21],
 [207,59,29,-29,3,21],[210,67,31,-30,3,20.3],[215,72,34,-31,4,20],
 [220,74,37,-32,5,20.5],[229,72.8,44,-35,7,24.2],[242,69,52,-38,10,31],
 [254,65,64,-40,12,35.4],[267,64.5,69.1,-39,14,36.4],[278,62.4,67.7,-37,14,34.8],
 [295,58.7,64.2,-36,14,30.6],[310,59.5,64.8,-35,14,29.7],[322,61,65,-36,14,29.1],
 [329,60,65,-37.4,14,28.8],[334,57,65,-38.8,14,28],[338,55.1,65,-40,14,28.2],
 [350,55.4,66.1,-44.7,14,28.4],[356,54.8,66.2,-44.9,14,28.4]
])
const tide=profile([
 [157,41,46,-23,7,29],[168,46,41,-24,7,25],[173,53,43,-27,8,23],
 [179,65,46,-29,9,22],[186,83,50,-32,10,21.3],[194,98,55,-35,11,20.4],
 [206,98,61,-39,11,20.1],[222,91,67,-43,12,20.2],[235,85,71.7,-44,13,20.4],
 [252,82,75.1,-43,14,20.4],[279,78.5,78.7,-41,15,20.6],[302,77.9,80.3,-39,15,20.7],
 [326,77.6,82.6,-38.7,16,21.1],[343,79.6,84,-38,17,21.6],[355,77.7,85.4,-37.6,18,21.8],
 [375,83,87.6,-41,19,22.3],[390,88,90.2,-45,20,23.7],[401,85,91,-46,21,24.2],
 [413,80.3,91,-44.1,21,24.7],[419,80.7,91,-44.2,21,25],[436,82.7,90.8,-46.3,21,25.7],
 [440,82.1,90,-46.4,21,25.7]
])
const knit=profile([
 [182,21.7,28,-16.3,6],[187,21.8,28.1,-16.3,6],[201,22.5,29.1,-17,6],
 [207,25,30.6,-17,6],[218,34,39,-21,8],[231,44,49.3,-26,12],
 [246,52,64,-30,14],[256,57,75,-32,16],[267,58.5,79.4,-32.4,16],
 [274,58.5,79.3,-32.2,16],[285,55,76.8,-31,15],[297,52,72.4,-31,15],
 [309,51.7,69.8,-32,14],[328,51.5,69.6,-34,14],[341,49.7,68.4,-35,13.5],
 [344,47.7,67.05,-35,13.5],[346,46.75,66.4,-35,13.5],[352,45.1,63,-34,13.5]
])
const tee=profile([
 [160,29,32,-22,5],[171,30.3,35,-23,6],[180,35.4,40,-23,7],[187,47,47,-26,9],
 [198,60,53,-31,10],[217,71,61,-35,11],[242,73,70.6,-36,12],
 [258,73,73,-36,13],[314,71,77,-32,14],[355,71,78,-32,14],[381,72,81.4,-34,15],
 [410,73,82,-35,16],[425,75.5,82.7,-41.2,13.5],[434,76.4,83.4,-42.4,13.5],
 [442,78.6,83,-43.55,13.5],[454,81.4,80,-43.4,13.5]
])
const palette={
 f:{base:0xcc5159,cream:0xffefdf,string:0x642839,knit:0x772f42,light:0xfffcf0,seam:0x713140},
 m:{base:0x367e96,cream:0xf9f2fa,string:0x202336,knit:0x32718b,light:0xf7f2fc,seam:0x202137}
}
const shadowFold=(y,target,h)=>bell((y-target)/h)-.69*bell((y-target-h*1.15)/(h*.93))
function folds(F,x,y,z,a,side){
 const u=Math.abs(x),c=Math.cos(a)
 const front=ramp(-.14,.56,c),back=ramp(-.06,-.56,c)
 let h=0
 if(F){
   h+=front*(.91*spot(u-51,y-291+.17*(u-50),12,7.7)
      +1.47*spot(u-58,y-323+.49*(u-56),9,4.6)
      -.88*spot(u-47,y-319+.15*(u-50),12,4.9)
      -1.43*spot(u-54,y-308+.52*(u-55),8,7.3))
   h+=back*(2.67*shadowFold(y,315+.64*(x+33),9.2)*bell((x+32)/20)
      +2.83*shadowFold(y,318+.64*(x-3),9.1)*bell((x-7)/25)
      +2.79*shadowFold(y,315+.78*(x-40),8.2)*bell((x-38)/21)
      -1.56*spot(x+43,y-297+.58*(x+43),20,6.8))
   h+=2.13*Math.sin(a*15.3+side*.45+.17*(y-328))*bell((y-327)/7.7)*ramp(0,.25,Math.sin(a))
   return h*ramp(335,327,y)
 }
 h+=front*(-2.3*spot(u-64-.18*(y-293),y-282,4.5,42)
   -2.36*spot(u-72+.086*(y-251),y-245,5,33)
   -1.3*spot(u-36+.045*(y-337),y-348,2.9,56)
   +1.36*spot(u-59-.11*(y-307),y-290,6.8,36)
   +2.42*shadowFold(y,395-.55*(u-69),7.4)*bell((u-69)/19)
   -2.4*spot(u-47,y-405+.64*(u-48),9.2,4.7))
 h+=back*(3.27*shadowFold(y,372+1.92*(x-42),14.6)*bell((x-43)/20)
   +3.12*shadowFold(y,351+1.09*(x+26),10.4)*bell((x+24)/32)
   +2.7*shadowFold(y,366+1.61*(x+61),8.7)*bell((x+55)/23)
   -2.2*spot(x-4,y-402,24,5.5)
   -2.3*spot(x+31,y-399+.51*(x+31),17,5))
 h+=1.87*Math.sin(14*a+.142*y+side*.32)*bell((y-405)/11.1)*ramp(0,.37,Math.sin(a))
 return h*ramp(416,404,y)*ramp(191,218,y)
}
export function draft(kit){
 const {F}=kit,C=F?palette.f:palette.m
 const body=F?ruby:tide,inside=F?knit:tee
 const start=u=>F?200+19.7*bell(u/.083)+5.9*ramp(.52,1,u):168.25+26.5*bell(u/.133)+2.5*ramp(.55,1,u)
 const startRib=u=>F?331.2+2.6*bell((u-.42)/.15)+1.2*Math.sin(u*pi*3.4):412.5+3.8*ramp(.51,.96,u)
 const end=u=>F?351.02+.96*ramp(.18,.53,u):434.35+4*ramp(.48,.96,u)
 // The yoke joins at the arm seam. At the back the two sides of the
 // windbreaker meet at a V and the bomber joins on a shallow curve.
 const yoke=u=>F?221.8+40.8*Math.sin(clamp(u/.443)*pi*.5)**1.72
   -27.3*Math.sin(clamp((u-.443)/.456)*pi*.5)**1.65
   :u<.306?250.2-18.8*Math.sin(u/.306*pi*.5)**1.07:
     u<.461?231.4+3.5*ramp(.306,.461,u):
     u<.602?234.9-3.5*ramp(.461,.602,u):
     231.4+30.5*(1-Math.cos((u-.602)/.398*pi*.49))**.67
 const band=u=>F?0:23.65+3.7*ramp(.62,1,u)
 function sample(side,u,y,offset=0){
    const [radius,f,b,z0,gap]=body(y),a0=Math.asin(clamp(gap/radius,.001,.997))
    const a=mix(a0,pi,u),s=Math.sin(a),c=Math.cos(a)
    let x=s*radius*side,z=z0+(c>0?(f-z0)*(c/Math.cos(a0))**.88:(z0-b)*c)
    const drape=folds(F,x,y,z,a,side)
    const travel=offset+drape
    x+=side*s*travel;z+=c*travel
    const under=ramp(F?37:60,F?62:83,Math.abs(x))*bell((y-(F?276:283))/(F?47:78))
    const aoshade=F?.25*bell((y-293)/14)*ramp(-.27,.72,c):.09*bell((y-414)/9)
    const seamShade=(cx,cy,span,slope,depth)=>{
       const t=(x-cx)/span
       if(Math.abs(t)>=1)return 0
       const v=y-cy-slope*t,cut=depth*(1-t*t)
       const soft=(F?9.5:14.5)*(kit.lod+1)**.65
       return ramp(-soft,2.7,v)*ramp(cut+soft,cut-2.8,v)*ramp(1,.52,Math.abs(t))
    }
    const shaded=ramp(-.08,-.61,c)*(F?
       .32*seamShade(32,305,21,19.2,11)+.36*seamShade(4,307,24,23,9.2)+.26*seamShade(-36,311,19,17,10):
       .29*seamShade(-38,355,29,39,13)+.28*seamShade(22,356,25,41,17)+.33*seamShade(59,353,16,47,20)
       +.27*seamShade(11,398,33,-3,11.8))
    const k=(F?.97:.965)-under*.251-aoshade+.118*drape-shaded*.8+.064*bell((y-(F?254:263))/35)
             -.232*bell(u/.026)-.18*bell((y-startRib(u)-2)/3.5)
             -.22*ramp(52,74,Math.abs(x))*bell((y-(F?262:237))/(F?39:47))
    const weight=torso(F,y)
    return {p:[x,y,z],w:weight,k,a,side}
 }
 function inner(side,u,y){
    const [radius,f,b,z0]=inside(y)
    const a=pi*u,c=Math.cos(a),s=Math.sin(a)
    let x=side*radius*s
    let z=z0+(c>0?(f-z0)*c**.86:(z0-b)*c)
    const front=ramp(.27,.9,c)
    const rib=F?.5+.5*Math.cos(2*pi*(x+.23*Math.sin(y*.042)+.038*x*Math.sin(y*.058))/9.6):0
    const h=F?.22*(rib-.5):front*(1.54*shadowFold(y,204-.6*x,5.6)*bell(x/16)
       +2.27*shadowFold(y,365-1.08*x,8.2)*bell((x-2)/15)
       -2.06*shadowFold(y,379+.41*x,6.1)*bell((x+4)/16)
       +1.35*shadowFold(y,395+.46*x,5.6)*bell((x+11)/14)
       +1.1*shadowFold(y,425+.13*x,4.1)*bell(x/31))
    z+=h*c
    const shade=F?1-.233*bell((y-294)/12)-.125*bell((y-342)/6)-.153*rib-.137*bell((y-207)/4.2)
      :.849-.16*bell((y-183)/7.2)+h*.096-.29*bell((y-435)/5.5)-.181*spot(x-2,y-364+1.04*x,15,7.8)
    const k=shade-(F?.062:.128)*ramp(F?12:3,F?37:21,Math.abs(x))
    return {p:[x,y,z],w:skin('neck',torso(F,y),ramp(F?194:174,F?217:194,y)),k}
 }
 function innerHem(a){
    return F?352:450.7-2.9*Math.cos(a)-2.5*Math.sin(a)**2+1.1*Math.sin(3*a)
 }
 function throat(a){return F?184.1+1.65*Math.cos(a):171.6+9.3*Math.cos(a)}
 return {F,C,body,inside,start,startRib,end,yoke,band,sample,inner,innerHem,throat}
}

export function shell(kit,d){
 const {part,size,lod,F}=kit,{C,sample,start,startRib,end,yoke,band}=d
 const shell=part('Top / cut panels','cloth'),tape=lod<2?part('Top / yoke seams','detail'):null
 const stripe=F?null:part('Top / white chevron','cloth')
 const n=size(36,23,11)
 for(const side of signs){
    const lay=(dst,lines,lo,hi,color)=>grid(dst,n,lines,(u,t)=>{
       const y=mix(lo(u),hi(u),t),r=sample(side,u,y)
       const light=(F&&color===C.cream?.964:1)*r.k
       return [r.p,tint(color,clamp(light,.47,1.28)),r.w]
    },side<0)
    lay(shell,size(14,8,4),start,yoke,F?C.cream:0x43435f)
    const lower=u=>yoke(u)+band(u)
    if(!F)lay(stripe,size(6,3,1),yoke,lower,C.cream)
    lay(shell,size(F?28:34,F?15:18,F?7:8),lower,startRib,C.base)
    if(lod<2){
      for(let yline of F?[yoke]:[yoke,lower]){
        stroke(tape,n,(u,t)=>{
          const r=sample(side,u,yline(u)+t*.84,.32)
          return [r.p,r.w]
        },F?0x8e3c46:0x354666,side>0)
      }
    }
    const edge=part('Top / waist '+(side<0?'R':'L'),'cloth')
    const ribCount=size(F?100:94,42,14)
    const ribShape=[[-.3,-.4],[.4,.52],[1.45,.62],[3,.19],[5,.17],[14,.18],[17,.44],[18.6,.42],[19,-.32],[18.2,-.86]]
    const choices=lod===0?ribShape:lod===1?[ribShape[0],ribShape[2],ribShape[4],ribShape[7],ribShape[9]]:[ribShape[0],ribShape[7],ribShape[9]]
    grid(edge,ribCount,choices.length-1,(u,v,i,j)=>{
       const [z,r]=choices[j],y=mix(startRib(u),end(u),z/19)
       const wave=F&&lod<2&&i%2
       const point=sample(side,u,y,r+(wave?.19:0))
       return [point.p,tint(C.knit,(wave?1.18:.868)*(j===0||j===choices.length-1?.53:1)),point.w]
    },side<0)
 }
}
export function underlayer(kit,d){
 const {part,size,F,lod}=kit,{inner,innerHem,throat}=d
 const b=part('Top / '+(F?'rib knit':'T-shirt'),'cloth')
 for(const s of signs){
   const bands=F?[throat,()=>205.5,()=>220,()=>257,()=>304,()=>341,innerHem]:[throat,()=>194,()=>245,()=>326,()=>417,()=>437,innerHem]
   const count=F?[3,3,10,10,8,4]:[5,6,7,18,8,5]
   for(let j=0;j<count.length;j++){
     grid(b,size(27,16,8),size(count[j],Math.max(2,Math.ceil(count[j]/2)),Math.max(1,Math.floor(count[j]/4))),(u,v)=>{
       const a=pi*u,y=mix(bands[j](a),bands[j+1](a),v)
       const q=inner(s,u,y)
       return [q.p,tint(F?0xfff3ea:0xfcf7ff,clamp(q.k,.46,1.15)),q.w]
     },s<0)
   }
 }
 const rib=part('Top / neck rib','cloth')
 const density=size(F?72:48,F?32:24,16)
 const upper=F?20.7:7.1
 const rails=lod===0?[[-1.25,-1.03],[-1.37,-.8],[-.73,.55],[.45,.71],[2.3,.52],[upper-2,.53],[upper-.82,.56],[upper,.24],[upper+.6,-.4]]
   :[[-1,-1.05],[-.8,.57],[upper-.4,.54],[upper+.4,-.25]]
 ring(rib,density,rails.length-1,(a,t,i,j)=>{
   const [o,amount]=rails[j],y=throat(a)+o
   const [x,f,b,m]=d.inside(y)
   const wave=F&&lod<2&&i%2
   const r=amount+(wave?.16:0),c=Math.cos(a)
   const z=m+(c>0?(f-m+r)*c**.86:(m-b+r)*c)
   const dark=j===0||j===rails.length-1
   return [[(x+r)*Math.sin(a),y,z],tint(F?0xffefe7:0xfaf5fc,dark?.65:wave?1.04:.85),skin('neck','chest',ramp(F?194:174,F?217:194,y))]
 })
 if(lod<2){
   const trim=part('Top / knit seams','detail')
   if(F){
      for(let k=-3;k<=3;k++){
         stroke(trim,size(40,20,8),(v,u)=>{
           const y=Math.abs(k)===3?239+55*v:206+137*v,[radius]=d.inside(y)
           const f=(y-206)/137
           const x=k*(9+.38*Math.sin(f*5.85)-1.1*bell(f/.15))+u*.67
           const a=Math.asin(clamp(Math.abs(x)/radius,0,.992))/pi
           const o=d.inner(x<0?-1:1,a,y);o.p[2]+=.44
           return [o.p,o.w]
         },0xe3c8c0)
      }
   }else for(const s of signs){
     stroke(trim,size(33,18,9),(u,v)=>{
        const angle=u*pi,o=inner(s,u,innerHem(angle)-2+v*.92)
        o.p[0]+=s*.47*Math.sin(angle);o.p[2]+=.47*Math.cos(angle)
        return [o.p,o.w]
     },0xbdb1c4,s>0)
   }
 }
}
