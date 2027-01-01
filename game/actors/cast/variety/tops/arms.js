import {pi,tau,mix,clamp,ramp,bell,profile,skin,grid,ring,tint,signs,stroke} from '../../tops/cut.js'
import {armWeight} from '../../tops/sleeves.js'

// Raglan, short and fitted sleeves share the same wrist axis. A watch or
// a knitted return rests on the flexion joint and the palm turns inside.
function hinge(d,side){
 const {F,index,kit}=d
 const {hand:h,elbow:e}=kit.spec
 const [x,y,z]=h,ax=x-e[0],ay=y-e[1],az=z-e[2]
 const len=Math.hypot(ax,ay,az),flat=Math.hypot(ax,ay)
 const nx=ax/len,ny=ay/len,nz=az/len
 const ux=ay/flat,uy=-ax/flat
 const vx=uy*nz,vy=-ux*nz,vz=flat/len
 const span=index===1?(F?20.9:22.8):index===2?(F?31.9:33.6):(F?27.6:29.4)
 const start=F?1.15:2.62,base=F?16.88:17.24
 function point(a,t,r){
   const u=r*Math.sin(a),v=r*Math.cos(a),s=start-(1-t)*span
   return [side*(x+s*nx+ux*u+vx*v),y+s*ny+uy*u+vy*v,z+s*nz+vz*v]
 }
 function weight(t){return skin('elbow'+side,'cuff'+side,ramp(.012,.91,t))}
 return {point,base,span,weight,stop:point(0,.185,0)[1]}
}
function wrist(d,side,axis,label){
 const {index,main,accent,size,lod,piece}=d
 const sport=index===1
 const {base,point,weight}=axis
 const b=piece('cuff '+label,sport?2:1)
 const n=size(sport?40:52,28,12)
 const finish=sport?.208:.33
 const rows=lod===0?[[0,-7.4],[.035,.25],[.078,.74],[.15,.34],[.37,.32],[.62,.29],[.81,.28],[.92,.64],
       [.978,.46],[1,.02],[.985,-.97],[.87,-1.43],[.71,-1.7],[.56,-2.17],[finish,-3.6]]:
    lod===1?[[0,-7.4],[.08,.61],[.51,.31],[.912,.6],[1,-.18],[.863,-1.29],[.69,-1.73],[finish,-3.55]]:
    [[0,-7.4],[.093,.38],[.48,.28],[.96,.36],[1,-.55],[.83,-1.1],[.68,-1.56],[finish,-3.15]]
 const fibre=sport?accent:main
 const radius=(t,h)=>base+(1-t)*(sport?-.39:1.36)+h
 ring(b,n,rows.length-1,(a,v,i,j)=>{
    const [t,h]=rows[j],stripe=!sport&&lod!==2&&i%2&&h>=0
    const p=point(a,t,radius(t,h+(stripe?.31:0)))
    const k=h<=-1.4?.24:h<0?.48:t<.1?.61:stripe?1:.77
    return [p,tint(fibre,k*(1+.14*Math.cos(a))),weight(t)]
 },side<0)
 // A stitched square closes the return inside the arm. Its perimeter
 // reuses the ring's vertices. There is no pole under the bent wrist.
 const zero=b.count-n,m=n/4,ink=tint(fibre,.14)
 const [end,h]=rows.at(-1),w=weight(end),r=radius(end,h)
 let prev
 for(let j=0;j<=m;j++){
    const row=[]
    for(let i=0;i<=m;i++){
       const u=i*2-m,v=j*2-m,k=Math.max(Math.abs(u),Math.abs(v))
       const a=k===0?0:pi*.25*(v===k?u/k+1:u===k?3-v/k:v===-k?5-u/k:7+v/k)
       if(k===m)row.push(zero+Math.round(a*n/tau)%n)
       else row.push(b.v(...point(a,end,r*k/m),ink,w,{uv:[i/m,j/m],edge:0}))
    }
    if(prev)for(let i=0;i<m;i++){
       if(side>0)b.q(prev[i+1],row[i+1],row[i],prev[i])
       else b.q(prev[i],row[i],row[i+1],prev[i+1])
    }
    prev=row
 }
 if(lod===2)return
 const stripe=sport?null:piece('wrist tape '+label,2,'detail')
 if(!sport)for(const h of index===2?[.18]:[.17,.29]){
    ring(stripe,n,1,(a,v)=>{
       const t=h+v*(index===2?.091:.065)
       return [point(a,t,radius(t,lod===1?1.04:.91)),accent,weight(t)]
    },side<0)
 }else{
    const watch=piece('watch '+label,0,'metal')
    if(side===1){
       for(const [delta,span,c]of [[0,.77,0xc39357],[.86,.62,0xffdf9b],[1.34,.54,0x27293a]]){
          grid(watch,6,4,(u,v)=>{
            const a=.69+span*(u-.5)*1.34,t=.51+span*(v-.5)*.9
            return [point(a,t,base+delta+1.28),c,weight(t)]
          })
       }
       if(!lod)for(const angle of [-1.02,1.31])stroke(watch,4,(v,u)=>{
           const a=.69+.21*v*Math.cos(angle)+u*.06,t=.51+.15*v*Math.sin(angle)
           return [point(a,t,base+3.05),weight(t)]
       },0xfff4ca)
    }else{
       for(const h of [.222,.68])ring(watch,24,1,(a,v)=>{
           const t=h+.071*v
           return [point(a,t,base+.93),0xeab969,weight(t)]
       },true)
    }
 }
}

function forearm(d,side,axis,label){
 const {F,kit,piece,size}=d
 const b=piece('forearm '+label,0,'skin')
 const {arm,elbow,hand}=kit.spec
 const start=F?249:239,stop=axis.stop,k=F?1:1.19
 const thickness=profile([[start,17.31,19.15],[elbow[1]-37,16.4,17.95],
   [elbow[1]-13,15.47,16.1],[elbow[1]+2,15.3,15.9],[elbow[1]+18,17.43,18.53],
   [elbow[1]+32,17.83,18.84],[elbow[1]+55,15.77,16.22],[stop,12.82,13.5]])
 ring(b,size(28,18,12),size(36,20,12),(a,t)=>{
    const y=mix(start,stop,t),s=Math.sin(a),c=Math.cos(a)
    const f=(y-elbow[1])/(hand[1]-elbow[1]),g=(y-arm[1])/(elbow[1]-arm[1])
    const elbowEase=ramp(-17,18,y-elbow[1])
    const middle=i=>mix(mix(arm[i],elbow[i],g),mix(elbow[i],hand[i],f),elbowEase)
    const [w,h]=thickness(y)
    const sizeK=mix(k,1,ramp(stop-45,stop,y))
    const r=w*sizeK*s,el=bell((y-elbow[1])/12)
    const p=[side*(middle(0)+r*.952),y-r*.317,middle(2)+c*h*sizeK-el*1.2]
    const inset=axis.point(a,.18,axis.base-3.06)
    for(let i=0;i<3;i++)p[i]=mix(p[i],inset[i],ramp(stop-19,stop,y))
    const dark=.25*bell((y-(F?284:292))/9)+.18*bell((y-stop+4)/8)+.085*ramp(.01,-.97,s)
        +.065*bell((y-elbow[1]-3.4*s)/4.1)*ramp(.06,.74,c)-.031*bell((y-elbow[1]-24)/17)
    return [p,[1.011-.28*dark,(F?.766:.724)-.75*dark-.056*el,(F?.677:.623)-.72*dark-.052*el],armWeight(kit,side,p[1],0,Math.abs(p[0]))]
 },side<0)
}
function cut(d,axis){
 const F=d.F,hood=d.index===2,short=d.index===1
 const start=F?207:187
 const cap=F?[[207,54,2,0,5],[211,57,12,.4,17],[219,60.3,17.3,-.4,24.7],
    [227,62.6,19.4,-.7,27.5],[239,65.6,21.34,-1.2,28.83]]:
   [[187,79.3,4,-.8,8.3],[193,84.7,13,-1.6,22],[199,84.8,18.34,-2,28],
    [209,85,21.3,-2.8,32.8],[226,87.5,25,-4.1,35.1]]
 let body
 if(short)body=F?[[254,72.7,23.6,-2.3,27.2],[264,76.7,25.4,-3.1,27.8],
     [271,79.8,27.1,-3.7,28],[278,82,24.4,-4,25.7],[286,85.1,22.95,-4.3,25.5]]:
    [[242,93,26.6,-4.9,33.5],[256,98,27.9,-5.3,32],[272,103.2,28.3,-5.8,31.66],
     [282,106,27.35,-6,29.35],[292,110.7,26.83,-6,27.7]]
 else if(hood)body=F?[[262,70.3,24.56,-2.7,30.55],[282,76,24.8,-3.7,29.4],
    [319,85.7,26.7,-6,29.66],[338,96,28.6,-7,30.6],[351,99.4,32.8,-9,32],
    [368,110.8,34.6,-9.1,34.7],[389,119.2,36.8,-9.8,35.7],
    [407,123.4,36.5,-8.1,35.6],[419,125.8,29.5,-3.6,31],[axis.stop,134,18,.3,18]]:
   [[249,93,28.2,-5,36.5],[297,104.12,29.3,-6,35.24],[322,112.7,31.6,-5.6,35.41],
    [334,117.2,34.5,-4.6,36.91],[351,124.5,34.6,-2.1,34.7],
    [380,135.34,37,-.8,37],[403,141.4,39.9,1.2,39.65],
    [417,144.8,35.5,2.2,35],[axis.stop,150.7,18.4,3.8,19.3]]
 else body=F?[[253,72.1,20.4,-2.6,24.6],[278,82.5,19.83,-3.9,22.85],
    [307,93.4,19.3,-5.2,20.97],[337,103.9,20.5,-5.9,21.84],
    [351,108.6,21.34,-4.1,22.2],[366,113.2,22.56,-3.1,23.68],
    [397,125.6,21.8,-.3,22.2],[419,134.1,21.4,2,21.7],[axis.stop,137.5,16.7,3.6,17]]:
   [[249,95.4,24.8,-3.8,29.5],[278,104.2,24.9,-4.8,27.7],[306,113.1,24,-5.66,25.1],
    [335,122.5,24.8,-5.6,24.4],[355,127.1,26.5,-3.7,27.71],
    [383,134.2,25.82,-1.2,26.13],[418,144.3,20.62,1.6,21.12],[axis.stop,150.7,17.8,3.8,18.05]]
 return {start,stop:body.at(-1)[0],arm:profile([...cap,...body])}
}

function sleeve(d,side){
 const {F,kit,index,lod,size,piece,main,accent}=d
 const short=index===1,hood=index===2
 const label=side<0?'R':'L',axis=hinge(d,side)
 const {start,stop,arm}=cut(d,axis)
 const b=piece('sleeve '+label,1)
 function sample(a,y,extra=0){
   const [x,w,z,depth]=arm(y),s=Math.sin(a),c=Math.cos(a)
   const plane=ramp(start+15,start+64,y)
   const width=(F?.331:.268)*w
   const h=y-s*width*plane
   const crease=(where,tilt,span,angle=0)=>{
     const k=(y-where-tilt*s-angle*c)/span
     return bell(k)-.68*bell(k-1.24)
   }
   const front=ramp(-.6,.74,c)
   const back=1-front
   const tuck=short?1.42*crease(stop-22,6,5,3)*front-.91*crease(stop-32,-5,4)*back:
     (front*(2.17*crease(315,12,7)-2.66*crease(343,-9,7)+2.7*crease(374,11,9)
       -3.32*crease(399,-15,7))+back*(1.85*crease(333,-10,7)-2.29*crease(390,14,9)))
       *(hood?1:.62)+Math.sin(10*a+.121*y)*1.61*bell((y-stop+9)/8)
   const k=tuck*ramp(stop,stop-8,y)
   const p=[side*(x+s*(w+extra+k*.69)),h,z+c*(depth+extra+k*.67)]
   if(hood&&F){
     // On a full sleeve the extra ease belongs on the outside. Take in
     // the underarm next to the hip without flattening the outer pleats.
     const tuck=ramp(326,371,y)*ramp(stop,stop-15,y)*ramp(.02,-.91,s)
     p[0]+=side*8.15*tuck
     p[2]+=2.35*tuck*ramp(.1,-.65,c)
   }
   if(!short&&y>stop-11){
     const inner=axis.point(a,.185,axis.base-2.47)
     for(let i=0;i<3;i++)p[i]=mix(p[i],inner[i],ramp(stop-11,stop,y))
   }
   const shade=1.014+.097*c-.254*ramp(-.38,-1,s)+.142*k-.24*bell((y-stop)/6)
      -.166*bell((y-(short?stop-16:329)+8*s)/8)*front
   const dy=p[1]-kit.spec.elbow[1]
   const above=hood&&!F?p[1]-.237*dy*bell(dy/43):p[1]
   return [p,armWeight(kit,side,above,ramp(-.1,-1,s),Math.abs(p[0])),clamp(shade,.38,1.29)]
 }
 const n=size(36,22,12)
 const heights=[start,start+4,start+9,start+15,start+22,start+32]
 const rows=size(short?13:39,short?9:23,short?5:12)
 const last=heights.at(-1)
 for(let j=1;j<=rows;j++)heights.push(mix(last,stop,j/rows))
 if(short)heights.push(stop)
 ring(b,n,heights.length-1,(a,v,i,j)=>{
   const [p,w,k]=sample(a,heights[j],short&&j===heights.length-1?-13.6:0)
   return [p,tint(main,k),w]
 },side<0)
 if(lod<2){
   const stitching=piece('sleeve topstitch '+label,1,'detail')
   for(const back of [false,true]){
      stroke(stitching,size(19,11,6),(t,u)=>{
         const y=start+8.3+(short?40.5:49.2)*t
         const a=.61-1.42*t+u*.036
         const [p,w]=sample(back?pi-a:a,y,.71)
         return [p,w]
      },tint(main,.55),(side<0)!==back)
   }
 }
 const piping=piece('sleeve binding '+label,2,'detail')
 if(short){
   const rails=lod?[[0,-.45],[1,.91],[10,1],[11,-.11]]:
     [[0,-.15],[.64,.88],[1.8,1.18],[2.8,.76],[8.6,.89],[10.1,1.12],[11.7,.55],[12,-1.05],[11.1,-3.5]]
   ring(piping,n,rails.length-1,(a,t,i,j)=>{
     const [y,r]=rails[j],[p,w,k]=sample(a,stop-11.5+y,r)
     return [p,tint(accent,k*(j&&j<rails.length-1?1:.48)),w]
   },side<0)
   forearm(d,side,axis,label)
 }else if(hood){
    for(const dy of [0,7.3]){
      ring(piping,n,1,(a,t)=>{
        const y=(F?276:267)+dy+t*(dy?2.3:5.2)-7.2*Math.sin(a)
        const [p,w,k]=sample(a,y,lod===2?1.42:.87)
        return [p,tint(accent,k),w]
      },side<0)
    }
 }else{
    const q=F?298:307
    ring(piping,n,1,(a,t)=>{
       const [p,w,k]=sample(a,q+2.46*t-.91*Math.cos(a),lod===2?1.67:.65)
       return [p,tint(accent,k*.86),w]
    },side<0)
 }
 wrist(d,side,axis,label)
}
export function arms(d){for(const s of signs)sleeve(d,s)}
