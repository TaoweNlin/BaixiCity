// Building forms are fitted to surveyed lots. Every opaque setback and
// projecting structural bay survives beyond the detailed window batches.
import {articulate,chooseTower} from './highrise.js'
import {dye} from './mesh.js'
import {profiles,profileFor} from './profiles.js'
import {seed,min,max} from './region.js'
const cream=0xe1d6be,ink=0x273443
const cover=[0x53674e,0x456251,0x717b4f,0x677967,0x8e8b77]
const metal=[0x677e89,0x465465,0xa9a692,0x826e5f,0x887f81,0x9eb7ba,0x556b6b,0xaf9572]
const lens=[0x96eef5,0xffad76,0x8ec9f4,0xffcf83,0xfc9576,0x95dbfe,0xe7edc4,0xb6bfff]
const small=['flat','yard','porch','loft','yard','flat','court','roof']
const low=['porch','roof','yard','yard','porch','roof','flat']
const mid=['loft','terrace','lozenge','stripe','fluted','court','rib','interlock','pier','terrace','court','notch']
const tall=['lantern','lozenge','stack','stripe','interlock','pier','rib','flare','brace','arch','fluted','terrace','court','notch','interlock','brace','stripe']
const blocks=['cut','cut','brick','gallery','terrace','brick','loft','ribbon','atrium','gallery']
export function skylineType(q){
 const a=q.arcade?blocks:q.h<28?low:q.h<58?small:q.h<101?mid:tall
 return a[(q.seed>>>0)%a.length]
}
export function midrise(b,q){
 const {w,d,h,pal}=q,r=seed(q.seed^0xd77315af),t=skylineType(q)
 q.elevation=t
 const form=chooseTower(q)
 q.pitched=false;q.capInset=1
 const residential=q.stock?q.stock==='homes'||q.stock==='hotel':q.arcade||h<53||t==='court'||t==='terrace'&&h<115||t==='loft'&&h<91
 const mat=residential?2:1,profile=profiles[profileFor(q,mat)],pitch=profile[1]
 const regional=[0x6288a3,0x8c938e,0x689596,0xb4976d,0x956956,0x719399,0x80768c,0xb89167,0x638580,0x929fab,0x648194,0x847b77,0x536a82,0xa26856,0x69827b,0x666a7b][q.ward&15]
 const surface=residential?r.pick([regional,0xcbb8a4,0xdfcead,0x657685,0xdbc595,0xb07659,0xb4abaa,0xb0c0ca]):r.pick([regional,0x4f7c95,0x274665,0x445f7a,0x357a76,0x676a83,0x42454f,0x846548])
 const front=dye(q.stock?profile[6]:surface,.69+.41*r())
 const beam=r()<.72?profile[4]:metal[pal],colour=lens[pal]
 const light=dye(colour,.439+r()*.314)
 const rim=profile[5],paint=dye(beam,.59)
 const roof=dye(r.pick([0x959184,0x7c7f7a,0x64696c,0x646b70,0x50565b,0x778789,0x988879]),.731+r()*.409)
 const base=(x,y,z,W,end,D,colour,skin=-1,shape=0,top=roof,soffit=null)=>
    b.solid(x,y,z,W,end-y,D,colour,skin,shape,top,0,soffit)
 const edge=(x,y,z,W,D,e=.27,shape=0,tint=light)=>
    base(x,y,z,W,y+e,D,tint,-2,shape,tint)
 const ledge=(x,y,z,W,D,e=.47,shape=0,col=beam)=>
    base(x,y,z,W,y+e,D,col,-1,shape,col,ink)
 // The upper corners are cut back or stepped to cast daylight over the shops.
 if(q.arcade){
    const brick=t==='brick',glass=t==='atrium'
    const skirt=profiles[profileFor(q,3)][1]*2
    const shape=t==='cut'?.201:brick?.036:t==='gallery'?.137:.067
    const band=brick?r.pick([0x8d593d,0x7d5143,0xc28d5d]):r.pick([beam,0x617076,0xc5b498,cream])
    base(0,-1.732,0,w,skirt,d,paint,3,shape)
    ledge(0,skirt-.339,0,w+.36,d+.42,.481,shape,band)
    const upper=glass?(min(w,d)<12?8:12):t==='cut'?.307:t==='gallery'?.174:0
    if((t==='terrace'||t==='loft')&&h>skirt+7.86){
       const turn=skirt+pitch*Math.max(1,Math.floor((h-skirt)/pitch*.56))
       const offset=(q.seed&4?-.072:.072)*w
       base(0,skirt,0,w*.99,turn,d*.937,front,2,.041,r.pick(cover))
       const depth=max(6.79,d*.77)
       base(offset,turn,0,w*.803,h,depth,front,t==='loft'?1:2,.065)
       ledge(offset,h-.383,0,w*.811+.22,depth+.24,.366,.065,band)
       return
    }
    const W=w*(brick?.993:t==='gallery'?.903:.968),D=max(6.79,d*(t==='ribbon'?.835:t==='gallery'?.837:.964))
    base(0,skirt,0,W,h,D,front,glass?1:2,upper)
    ledge(0,h-.521,0,W+.402,D+.454,.501,upper,band)
    if(t==='gallery'||brick){
       for(const s of [-1,1]){
          base(W*.41*s,skirt-.361,0,.795,h-.032,d*.997,band,-1,0,band)
       }
    }else if(t==='ribbon'&&h>13.82){
       ledge(0,h-pitch*1.16,0,W+.39,d*.99,.387,0,rim)
    }
    if(glass)q.capInset=.69
    return
 }
 const high=h>51
 const limit=(value,lo,hi)=>min(hi,max(lo,value))
 const floor=y=>Math.round(y/pitch)*pitch
 const podium=high?floor(min(h*.236,10.14+r()*11.47)):0
 const start=podium||-1.174
 if(podium){
   const bevel=r()<.419?.173:.074
   base(0,-1.627,0,w,podium,d,paint,3,bevel)
   ledge(0,podium-1.574,0,w+.286,d+.241,.891,bevel,rim)
   if(h>81&&r()>.355)edge(0,podium-1.714,0,w+.297,d+.269,.164,bevel)
 }
 if(form){
    articulate(b,q,form,start)
    return
 }
 if(t==='yard'||t==='roof'||t==='flat'||t==='porch'){
   const corner=t==='yard'||t==='porch'
   const W=corner?w*.704:w,D=corner?d*.857:d
   const x=corner?-.124*w:0,z=corner?d*.058:0
   const pitched=t==='roof'&&min(w,d)>12.33&&h<45&&r()>.219
   const cap=pitched?min(3.64,d*.176,h*.214):0
   base(x,start,z,W,h-cap,D,front,mat)
   if(corner){
     base(w*.344,-1.056,-.202*d,.27*w,h*(.558+.241*r()),.486*d,rooftint(pal),3)
     ledge(x,h-.482,z,W+.276,D+.351,.472,0,beam)
   }else if(pitched){
     q.pitched=true
     const tint=r.pick([0x965339,0x536e82,0x495761,0x8c5442,0x67878c,0x925636])
     const a=b.ring(0,h-cap,0,w+.629,d+.502,0)
     const top=b.ring(0,h,0,w*.761,.451,0)
     b.skin(a,top,tint,-1);b.polygon(top,ink)
   }else if(t==='flat'){
     for(const s of [-1,1])base(s*w*.354,start,d*.492,w*.059,h,.611,rim)
   }
   return
 }
 const W=w*(high?.872:.939),D=d*(high?.846:.922)
 const zone=(f)=>limit(floor(start+(h-start)*f),start+pitch,h-pitch)
 const mirror=q.seed&16?1:-1
 const kit=(x,y,z,U,Y,V,shade=front,shape=0,covering=roof,mode=mat)=>base(x,y,z,U,Y,V,shade,mode,shape,covering)
 // Interlocking long and short plates share an internal spine. Work in
 // plan-length space, so slender sites use their larger dimension.
 if(t==='interlock'||t==='court'){
   const school=t==='court',swap=D>W
   const long=swap?D:W,deep=swap?W:D
   const make=(x,z,width,depth,y,Y,col,shape,cap,mode)=>{
     if(swap)kit(z,y,x,depth,Y,width,col,shape,cap,mode)
     else kit(x,y,z,width,Y,depth,col,shape,cap,mode)
   }
   const leader=school?.612:.534
   const x=(1-leader)*long*.5*mirror,z=-deep*.089
   const shade=school?.617:.812
   const split=zone(.611+r()*.201)
   make(x,z,long*leader,deep*.808,start,h,front,.081,roof,mat)
   const B=(1-leader)*long
   make(-leader*long*.5*mirror,deep*.122,B,deep*.699,start,split,dye(front,shade),.113,r.pick(cover),school?2:1)
   const y=zone(.339)
   make((.5-leader)*long*mirror,-deep*.027,long*.188,deep*.734,start,y,paint,.034,ink,1)
   if(school){
      const u=x+mirror*long*leader*.317
      if(swap)base(z,start,u,deep*.889,h-.18,long*.052,rim,-1,0,rim)
      else base(u,start,z,long*.052,h-.18,deep*.889,rim,-1,0,rim)
   }
   return
 }
 if(t==='pier'){
    const shoulder=zone(.721+r()*.062)
    kit(0,start,0,W,shoulder,D,front,.148,r.pick(cover))
    kit(0,shoulder,0,W*.741,h,D*.712,dye(front,.983),.125)
    for(const k of [-1,1])for(const s of [-1,1]){
      base(s*W*.381,start,k*D*.499,.926,shoulder-.134,.87,rim,-1,0,rim)
    }
    ledge(0,shoulder-1.452,0,W+.572,D+.492,.723,.147,beam)
    ledge(0,h-1.263,0,W*.741+.55,D*.712+.58,.726,.124,rim)
    return
 }
 if(t==='notch'){
    const lower=zone(.452+r()*.183)
    const upper=lower+pitch*(h>141?3:2)
    kit(0,start,0,W,lower,D,front,.118,cover[2])
    const span=mirror*W*.195
    kit(span,lower,0,W*.592,upper,D*.81,dye(front,.411),.063,ink)
    for(const k of [-1,1])base(-mirror*W*.401,lower,k*D*.384,.835,upper,.85,rim,-1,0,rim)
    ledge(0,lower-.73,0,W+.327,D+.341,.623,.116)
    ledge(0,upper-.577,0,W+.343,D+.312,.717,.116,ink)
    kit(0,upper,0,W*.974,h,D*.967,front,.118)
    edge(0,upper-.618,0,W+.413,D+.373,.137,.117)
    return
 }
 if(t==='stack'||t==='terrace'||t==='loft'){
   const runs=t==='stack'?4:t==='terrace'?3:2
   let y=start
   for(let j=0;j<runs;j++){
     const a=j/runs,Y=j===runs-1?h:zone((j+1)/runs)
     const flip=t==='stack'&&j%2===0?-1:1
     const x=flip*a*W*.144*mirror,z=a*D*.161
     const L=W*(1-a*.293),S=D*(1-a*.411)
     kit(x,y,z,L,Y,S,j%2&&t==='stack'?dye(front,.612):front,t==='loft'?0:.131,j===runs-1?roof:r.pick(cover))
     if(j>0&&t==='stack')ledge(x,y-.114,z,L+.496,S+.476,.511,.131,ink)
     if(t==='terrace')ledge(x,Y-.965,z,L+.657,S+.674,.581,.131,rim)
     if(t==='stack'&&j===runs-1)edge(x,y+.127,z,L+.614,S+.533,.262,.131)
     y=Y
   }
   return
 }
 if(t==='lozenge'||t==='fluted'){
   const round=t==='lozenge'
   const n=round?14:.329
   q.capInset=round?.682:.811
   const shoulder=zone(.842)
   kit(0,start,0,W,shoulder,D,front,n,beam)
   kit(0,shoulder,0,W*.914,h,D*.917,dye(front,.815),n)
   ledge(0,shoulder-1.046,0,W+.51,D+.49,.637,n,rim)
   edge(0,shoulder-.461,0,W+.526,D+.511,.218,n)
   return
 }
 if(t==='arch'||t==='flare'||t==='lantern'){
   const taper=t==='arch',flared=t==='flare'
   const shoulder=zone(flared?.508:.701)
   const A=b.ring(0,start,0,W*(flared?.893:1),D*(flared?.877:1),.211)
   const B=b.ring(0,shoulder,0,W*(flared?.746:.923),D*(flared?.778:.953),.211)
   const shift=taper?W*.127*mirror:0
   const capW=flared?W*.971:W*.647,capD=flared?D*.994:D*.678
   const C=b.ring(shift,h,-D*(flared?0:.072),capW,capD,.212)
   b.skin(A,B,front,1,pal*43);b.skin(B,C,dye(front,.813),1,pal*43);b.polygon(C,roof)
   if(taper){
     for(const s of [-1,1]){
       b.tube([mirror*W*.493,start,D*.309*s],[mirror*W*.457,h-.718,D*(.214*s-.072)],.446,rim,-1)
     }
   }else{
     ledge(shift,h-.966,flared?0:-D*.072,capW+.64,capD+.64,.762,.211,rim)
     if(!flared)edge(0,h-1.161,-D*.072,capW+.695,capD+.696,.213,.211)
   }
   return
 }
 kit(0,start,0,W,h,D,front)
 if(t==='rib'){
    for(const side of [-1,1])for(const j of [0,1,2]){
       const z=D*side*.494
       const x=(j-1)*W*.381
       base(x,start,z,W*(j===1?.092:.051),h,.914,beam,-1,0,beam)
    }
 }else if(t==='brace'){
    const runs=limit(Math.round((h-start)/(W*1.611)),2,5)
    const zz=D*.497,hor=W*.46
    for(const side of [-1,1]){
       const z=zz*side
       for(const s of [-1,1]){
          base(s*hor,start,z,.755,h,.838,beam,-1,0,rim)
          for(let j=0;j<runs;j++){
             const sign=j%2===0?s:-s
             const y=start+.525+(h-start-1.083)*j/runs
             const upper=start+.525+(h-start-1.083)*(j+1)/runs
             b.tube([sign*hor,y,z+side*.238],[-sign*hor,upper,z+side*.238],.421,s<0?rim:beam)
          }
       }
    }
 }else{
    const n=high?3:2
    for(let j=1;j<=n;j++){
       const y=j===n?h:zone(j/n)
       ledge(0,y-1.289,0,W+.526,D+.638,.973,0,rim)
       if(j===n&&h>78)edge(0,y-1.491,0,W+.592,D+.692,.251)
    }
 }
}
function rooftint(k){return [0x956450,0x577484,0x7f969d,0xc0ac9b][k%4]}
