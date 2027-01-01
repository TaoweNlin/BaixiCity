import {P,T,sin,cos,plus,pearl,satin,tube,white,bronze} from './form.js'

// Large reliefs are made from metal or glazed ceramic. Only the smaller,
// pedestrian-level enamel stamps are taken from the print sheet.
export function emblem(m,w,s,y,brand,reach=.432){
 const {id,accent,light,dark}=brand,{b,lod}=m
 const q=w.base(b,s,reach,y)
 const f=w.frame(s),o=w.pos(s,reach,y)
 const at=(u,v,t=.0)=>[o[0]+u*f.u-t*f.v,o[1]+v,o[2]+u*f.v+t*f.u]
 const g=m.page(pearl)
 const triangle=(a,b,c,col)=>{
    const d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    if(d>0)g.tri(at(...a),at(...b),at(...c),col)
    else g.tri(at(...a),at(...c),at(...b),col)
 }
 const seam=(a,b,col,r=.035)=>m.pipe(at(...a),at(...b),r,col,satin,lod?4:6)
 if(id===4||id===3||id===5){
   const wide=id===3?3.136:2.461
   q.box(0,0,-.09,wide,2.436,reach*.756,dark,'coat')
   if(!lod)for(const k of [-1,1]){
     q.box(0,1.19*k,.111,wide+.087,.084,.132,light,'brass')
     q.box(wide*.49*k,0,.107,.062,2.384,.118,light,'metal')
   }
   if(id===4){
     const L=[-.989,.217,.183],R=[.989,.217,.183],capL=[-.531,.772,.157],capR=[.531,.772,.157]
     const c=[0,.217,.859],b=[0,-.934,.165],p=[0,.772,.426]
     triangle(L,capL,c,0x2addfa)
     triangle(capL,p,c,0xeefff8)
     triangle(p,capR,c,0x3db7da)
     triangle(capR,c,R,0xffebbd)
     triangle(L,c,b,0xd4fffe)
     triangle(c,R,b,0x139de4)
     if(!lod)for(const pair of [[capL,p],[p,capR],[capR,R],[R,b],[L,b],[capL,L],[c,b],[c,R],[c,L]])seam(...pair,accent,.043)
   }else if(id===3){
     const tail=[-1.423,.665,.341],nose=[1.437,.846,.225],bottom=[-.326,-.88,.287]
     const wing=[.583,-.515,.815],mid=[-.101,.173,.22],keel=[-.511,-.054,.706]
     triangle(tail,mid,keel,light);triangle(tail,keel,bottom,0x44d4da)
     triangle(keel,nose,mid,0xff82b4);triangle(mid,nose,wing,accent)
     triangle(keel,wing,nose,0xfff3bc);triangle(keel,wing,bottom,0xff5699)
     if(!lod)for(const pair of [[tail,keel],[keel,nose],[nose,wing],[keel,bottom]])seam(...pair,white,.041)
   }else{
     for(const side of [-1,1]){
        const top=[side*.906,.768,.239],tip=[0,.532,.638],low=[side*.906,-.526,.259],spine=[0,-.827,.641]
        triangle(top,tip,low,0xffe6a4)
        triangle(tip,low,spine,white)
        seam(low,top,accent,.051)
        seam(low,spine,accent,.066)
        if(!lod)for(let j=0;j<4;j++){
         const y=.36-j*.232
         seam([.117*side,y,.617],[.744*side,y+.166,.368],0xb66e32,.023)
        }
     }
   }
   return
 }
 q.put('ring',0,0,.07,2.657,2.657,3.6,accent,'metal')
 q.rod(0,0,-.095,1.295,.356,dark,'coat',P*.5,0,true)
 if(lod)return
 if(id===0){
    for(const k of [-1,1])q.put('ball',.306*k,-.129,.233,1.047,1.129,.474,accent,'coat')
    q.put('ball',.246,.584,.187,.757,.319,.136,0x8bd657,'coat',0,0,.397)
    seam([-.092,.297,.451],[.082,.626,.367],bronze,.069)
 }else if(id===1){
    q.put('ball',0,.166,.317,1.174,1.08,.507,white,'coat')
    for(const k of [-1,1])q.put('ball',k*.539,.018,.262,.743,.744,.382,white,'coat')
    q.box(0,-.304,.284,1.437,.469,.391,white,'coat')
    for(let j=-1;j<=1;j++)q.box(j*.349,-.355,.473,.106,.422,.128,accent,'metal')
 }else if(id===2){
    q.put('ring',.47,-.126,.327,.593,.57,1.583,light,'brass')
    q.rod(-.141,-.226,.261,.538,.667,white,'coat',0,0,true)
    q.rod(-.141,-.579,.336,.699,.077,accent,'coat',0,0,true)
    for(let i=-1;i<=1;i++){
       let p=at(i*.224-.164,.303,.287)
       for(let j=1;j<=6;j++){
          const v=at(i*.224-.164+.056*sin(T*j/6),.303+.076*j,.308)
          m.pipe(p,v,.041,light,tube,5)
          p=v
       }
    }
 }else{
   q.box(0,0,.19,1.806,.938,.304,white,'coat')
   for(const k of [-1,1])q.box(.428*k,.042,.344,.677,.645,.132,accent,'coat')
   q.put('ring',.57,-.246,.255,.627,.98,1.476,light,'brass')
 }
}
