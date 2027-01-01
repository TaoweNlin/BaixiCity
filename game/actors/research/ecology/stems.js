// Authored in metres. A packet is one small patch of cut or wild turf,
// a tuft of seed grass, a flower patch, or three full rows of young rice.
// Vertices use the same UV height in all three representations. This is
// important for stems and inflorescences to stay attached in a gust.
import {Vector3} from 'three'
import {PlantMesh} from '../../../pipeline/botany.js'
import {seeded} from '../../../library/kit.js'
import {mix,clamp,rand,TAU,blend,tint} from './site.js'
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const radial=(a,len,h=0)=>V(Math.sin(a)*len,h,Math.cos(a)*len)
const table=new Map()
export const packetKinds=['grass','feather','bloom','rice','fern']
const counts={grass:6,feather:3,bloom:4,rice:4,fern:3}
const baseU=.0625
const UP=V(0,1,0)
function add(dst,P,N,u,v,C){
 dst.point(P,N,u,clamp(v),C[0],C[1],C[2])
}
function pair(dst,i){
 dst.F.push(i,i+1,i+2,i+1,i+3,i+2)
}
function ribbon(dst,origin,angle,h,spread,width,base,tip,quality=0,bend=.14,turn=.34,offset=0){
 const dir=radial(angle,1),side=radial(angle+Math.PI*.5,1)
 const n=quality===0?3:quality===1?2:1
 const start=dst.P.length/3
 const lateral=turn*h*.279
 for(let j=0;j<=n;j++){
    const t=j===n?1:n===3?(j?.247+j*.216:0.):j*.567
    const out=spread*(.227+.773*t)*t
    const mid=origin.clone().addScaledVector(dir,out).addScaledVector(side,lateral*t*t)
    mid.y+=h*t*(1.-bend*t*t)
    const w=width*(.76+.67*Math.sin(t*Math.PI))*(1.-.48*t)
    const N=dir.clone().multiplyScalar(.72-.36*t).addScaledVector(side,.336*turn)
    N.y=.539+.51*t;N.normalize()
    const col=blend(base,tip,.191*t+.809*Math.sqrt(t))
    const v=offset+(1.-offset)*t
    if(j===n){
       add(dst,mid,N,baseU,v,col)
       const i=start+2*j
       dst.F.push(i-2,i-1,i)
    }else{
       const B=side.clone().addScaledVector(dir,.419*t*turn).normalize()
       add(dst,mid.clone().addScaledVector(B,-w),N.clone().addScaledVector(B,-.272).normalize(),.009,v,col)
       add(dst,mid.clone().addScaledVector(B,w),N.clone().addScaledVector(B,.254).normalize(),.115,v,tint(col,.973,1.,.976))
       if(j)pair(dst,start+2*j-2)
    }
 }
}
function shoot(dst,O,A,B,width,colour,bright,ratio=1,angle=0,turn=.412){
 const side=radial(angle+1.57,width),N=radial(angle,.54,.846).normalize()
 const j=dst.P.length/3
 for(const [k,v,c,w] of [[O,.0,colour,.87],[A,ratio*.55,blend(colour,bright,.646),1],[B,ratio,bright,.811]]){
    add(dst,k.clone().addScaledVector(side,-w),N,.024,v,c)
    add(dst,k.clone().addScaledVector(side,w),N,.095,v,c)
 }
 pair(dst,j);pair(dst,j+2)
}
function spray(dst,pos,yaw,w,h,slot,base,tip,bent=false,tilt=.0,fan=.0){
 const side=radial(yaw+Math.PI*.5,.5*w),front=radial(yaw,1)
 const k=dst.P.length/3
 const rows=bent?[0,.529,1]:[0,1]
 for(const t of rows){
   const widen=1.-.131*(1-t)
   const p=pos.clone().addScaledVector(front,(t*t*.109+.051*t)*h+fan*t*(.454+.546*t))
   p.y+=h*t;p.addScaledVector(side,tilt*t*t)
   const col=blend(base,tip,t**.716)
   for(const s of [-1,1]){
      const n=front.clone().multiplyScalar(.331).addScaledVector(side,s*.761)
      n.y=.77+t*.154;n.normalize()
      add(dst,p.clone().addScaledVector(side,s*widen),n,(slot+(s>0?.987:.013))/8,t,col)
   }
 }
 pair(dst,k);if(bent)pair(dst,k+2)
}
function grass(dst,lod,variant,r){
 const high=variant%3===0,wet=variant===1||variant===5
 const n=10+(variant%2)*3
 const low=wet?[.037,.112,.069]:[.058,.149,.057]
 const middle=wet?[.067,.213,.102]:[.132,.294,.117]
 const peak=wet?[.223,.441,.167]:[.353,.511,.161]
 const H=high?.398:.333
 const yaw=r()*TAU
 // Keep the planted silhouette under the stalks. Folded cards are nested
 // inside the 3-D crown rather than assembled into a single four-way cross.
 const patch=seeded(4621+variant*513)
 const cards=lod===2?3:lod===1?6:5
 for(let i=0;i<cards;i++){
   const outer=i>1
   const a=yaw+i*2.127+patch()*.628
   const x=lod===2?.139:outer?.327:.173
   const o=radial(a,x*rand(patch,.62,1.07),-.027)
   const h=H*(lod===2?1.199:lod===1?1.089:.712)*rand(patch,.786,1.083)
   const slot=lod===2&&i!==1?7:outer&&i%3?(wet?3:1):7
   const reach=lod===2?.315+.074*Math.sin(i*2.54+variant):lod===1?.188:.079
   spray(dst,o,a+1.86,lod===2?.974:outer?.722:.942,h,slot,tint(low,lod===2?1.27:1.40),
    blend(middle,peak,lod===2?.394:lod===1?.436:.51),lod===1,(patch()-.5)*.49,reach)
 }
 if(lod===2)return
 for(let i=0;i<n;i++){
    const a=i*2.39996+yaw
    const rad=Math.sqrt((i+.23)/n)*.519
    const origin=radial(a,rad,-.031)
    const h=H*rand(r,.616,1.182)
    const c=blend(middle,peak,r()*.91)
    const B=rand(r,-.49,.51)
    const quantity=lod?1:8+(i+variant)%4
    for(let j=0;j<quantity;j++){
       const angle=a+j*2.391+rand(r,-.23,.23)
       const q=radial(angle,r()*.086).add(origin)
       const gap=r()
       const d=h*(.105+.274*gap)
       const m=rand(r,.74,.979)
       const red=tint(c,m+.046,m,m-.072)
       ribbon(dst,q,angle,h*(1.04-.287*gap),d,rand(r,.00418,.00988),low,red,lod?2:0,
           .031+.117*gap,rand(r,-.47,.45)+B)
    }
    if(!lod)for(let j=0;j<4;j++){
       const azimuth=a+j*1.761
       const v=radial(azimuth,rand(r,.074,.131)).add(origin)
       ribbon(dst,v,azimuth-.324,rand(r,.124,.217),rand(r,.061,.149),
         rand(r,.0052,.0121),low,blend(middle,c,.3),1,.141,rand(r,-.54,.62))
    }
 }
}
// Small ellipsoidal spikelets lean away from the rachis. Every second
// spikelet carries a visible awn, and each tip shares its stem's phase.
function kernel(dst,origin,angle,w,h,tip,swing,v,detail){
 const axis=radial(angle,swing,h),end=origin.clone().add(axis)
 const mid=origin.clone().addScaledVector(axis,.47)
 const side=radial(angle+Math.PI*.49,w),normal=radial(angle,.45,.817).normalize()
 const j=dst.P.length/3
 add(dst,origin,normal,.024,v,tint(tip,.814,.85,.7))
 add(dst,mid.clone().sub(side),normal,.031,v,tip)
 add(dst,mid.clone().add(side),normal,.098,v,tint(tip,.879,.951,.897))
 add(dst,end,normal,.067,v,tip)
 dst.F.push(j,j+1,j+2,j+1,j+3,j+2)
 if(detail){
    const edge=end.clone().addScaledVector(axis,.564)
    add(dst,edge,normal,.079,v,tip)
    dst.F.push(j+2,j+3,j+4)
 }
}
function spike(dst,r,o,angle,H,tan,rice=false,lod=0){
 const along=radial(angle,1)
 const fall=rice?rand(r,.214,.347):rand(r,.026,.118)
 const outward=rice?H*rand(r,.148,.212):H*rand(r,.035,.092)
 const choose=f=>{
    const extension=H*.067*f+outward*f*f
    const p=o.clone().addScaledVector(along,extension)
    p.y+=H*f*(1.-fall*f*f)
    return p
 }
 const low=rice?[.093,.178,.036]:[.088,.184,.054]
 const blade=blend(tan,[.291,.461,.089],.737)
 const shoulder=choose(.743)
 shoot(dst,o,choose(.389),shoulder,rice?.0041:.0036,low,blade,.754,angle)
 const color=blend(tan,[.919,.729,.176],rice?.358:.062)
 const j=dst.P.length/3
 const n=rice?9:7
 for(let i=0;i<n;i++){
    const q=i/(n-1)
    let p=choose(.743+.257*q)
    const v=.754+.246*q
    const side=radial(angle+1.57,.00293)
    const bright=tint(color,.873+.12*q)
    add(dst,p.clone().sub(side),UP,.041,v,bright)
    add(dst,p.clone().add(side),UP,.074,v,bright)
    if(i)pair(dst,j+2*i-2)
 }
 if(lod)return
 for(let i=0;i<(rice?19:14);i++){
    const q=(i+.51)/(rice?19:14)
    const p=choose(.743+.244*q),a=angle+(i%2?1.51:-1.46)+rand(r,-.39,.39)
    const width=(rice?.00538:.00428)*(1-.422*q)
    const length=(rice?.021:.028)*rand(r,.814,1.263)
    const drop=rice?mix(-.82,-.39,q):mix(.51,.704,q)
    kernel(dst,p,a,width,drop*length,tint(color,rand(r,.858,1.149)),.529*length,.754+.246*q,i%3!==0)
 }
}
function feather(dst,lod,variant,r){
 const tan=variant===0?[.821,.693,.382]:variant===1?[.868,.803,.611]:[.793,.55,.276]
 const low=[.068,.129,.046],end=[.347,.434,.087]
 const a=r()*TAU
 const h=rand(r,.508,.783)
 for(let i=0;i<(lod===0?0:lod===1?3:2);i++){
    const yaw=a+i*2.156
    spray(dst,radial(yaw,.057,-.018),yaw,.687,h*1.092,2,low,tan,lod===1,.221)
 }
 if(lod)return
 for(let i=0;i<9;i++){
   const t=a+2.399*i,sample=radial(t,rand(r,.039,.19),-.027)
   spike(dst,r,sample,t,h*rand(r,.788,1.179),tan)
   for(let j=0;j<3;j++){
     ribbon(dst,sample,t+j*1.867,rand(r,.231,.473),rand(r,.068,.231),
       rand(r,.0086,.0131),low,tint(end,rand(r,.84,1.27)),0,.241,rand(r,-.715,.715))
   }
 }
}
// A late-summer panicle. The glumes narrow at both ends and lean off
// alternating branchlets. Heavy spikes turn down while the flag leaf arcs
// past the joint, giving the crop a different silhouette from meadow grass.
function grain(dst,r,start,angle,h,fade,gold,awn){
 const tip=start.clone().add(radial(angle,.011*fade,-h))
 const n=radial(angle,.68,.732)
 const B=radial(angle+1.571,.00426*fade)
 const a=start.clone().lerp(tip,.338)
 const b=start.clone().lerp(tip,.729)
 const mid=dst.P.length/3
 const base=tint(gold,.791,.716,.714),lit=blend(gold,[1.,.854,.519],.322)
 add(dst,start,n,.042,1,base)
 add(dst,a.clone().add(B),n,.017,1,gold)
 add(dst,a.clone().addScaledVector(B,-.84),n,.101,1,lit)
 add(dst,b.clone().addScaledVector(B,.831),n,.028,1,gold)
 add(dst,b.clone().addScaledVector(B,-.917),n,.087,1,lit)
 add(dst,tip,n,.076,1,base)
 dst.F.push(mid,mid+1,mid+2,mid+1,mid+2,mid+3,mid+2,mid+3,mid+4,mid+3,mid+4,mid+5)
 if(awn){
    const p=tip.clone().add(radial(angle,.008,-h*.831))
    add(dst,p,n,.0625,1,lit)
    dst.F.push(mid+3,mid+5,mid+6)
 }
}
function panicle(dst,r,o,angle,H,tan,lod=0){
 const along=radial(angle,1),side=radial(angle+1.57,1)
 const bow=rand(r,.14,.229),sway=rand(r,-.048,.066)
 const seed=rand(r,.87,1.056)
 const anchor=o.clone().addScaledVector(along,rand(r,.058,.126))
 anchor.y+=H*.819
 const low=[.114,.171,.051],straw=[.424,.366,.084]
 const a=o.clone().lerp(anchor,.5).addScaledVector(along,-.027)
 shoot(dst,o,a,anchor,.0031,low,straw,1,angle)
 const ear=u=>{
    const p=anchor.clone().addScaledVector(along,bow*u*(.718+.282*u))
    p.addScaledVector(side,sway*u*u)
    p.y+=seed*(.102*Math.sin(u*2.529)-.126*u*u)
    return p
 }
 const n=lod?4:7
 let first=dst.P.length/3
 for(let i=0;i<n;i++){
    const t=i/(n-1),q=ear(t),s=radial(angle+1.57,.00271-.00123*t)
    const dye=blend(straw,tan,t)
    add(dst,q.clone().sub(s),UP,.019,1,dye)
    add(dst,q.clone().add(s),UP,.091,1,tint(dye,.857))
    if(i)pair(dst,first+2*i-2)
 }
 if(lod)return
 for(let i=0;i<8;i++){
    const u=i/8+.067
    const p=ear(u)
    const s=i%2?-1:1
    const w=rand(r,.014,.041)*(1.-.5*u)
    const lateral=angle+s*rand(r,.648,1.73)
    const end=p.clone().add(radial(lateral,w,-.014-.014*r()))
    const mid=p.clone().lerp(end,.5).addScaledVector(UP,.004)
    const j=dst.P.length/3
    add(dst,p,UP,.031,1,tan)
    add(dst,end,UP,.081,1,tan)
    add(dst,p.clone().addScaledVector(UP,-.0027),UP,.069,1,straw)
    dst.F.push(j,j+1,j+2)
    const k=1.-.264*u
    const dye=tint(tan,rand(r,.881,1.06))
    grain(dst,r,end,lateral+.186*s,.018*seed,k,dye,r()>.35)
    grain(dst,r,mid,lateral-.954*s,.016*seed,k*.92,tint(dye,.974,.836,.787),false)
    if(i%2===0)grain(dst,r,p,lateral+.732*s,.019*seed,k*.836,dye,true)
 }
}
function rice(dst,lod,variant,r){
 const h=.851+(variant%3)*.039
 const low=[.117,.168,.051],top=[.471,.364,.093],tan=[.877,.519,.136]
 const crown=[.682,.391,.079]
 for(let j=-1;j<=1;j++){
    const row=.316*j
    if(lod){
       const w=lod===1?1.056:1.116
       const middle=blend(crown,top,.731)
       const m=rand(r,.937,1.136)
       spray(dst,V(row,-.027,0),1.541+(j%2)*.226,w,h*1.039,6,low,tint(middle,m),lod===1,.11*j)
       if(j||lod===1)spray(dst,V(0,-.032,row),-.126+.187*j,w,h*(j?1.058:1.014),6,low,j?middle:top,lod===1,-.072*j)
       if(lod===1)panicle(dst,r,V(row,-.024,rand(r,-.239,.251)),TAU*r(),h*.953,tan,1)
       continue
    }
    for(let i=-1;i<=1;i++){
       const p=V(row+rand(r,-.022,.021),-.032,i*.319+rand(r,-.033,.033))
       const a=r()*TAU
       const height=rand(r,.918,1.061)*h
       for(let k=0;k<11;k++){
          const d=k*2.392+a,t=r()
          const start=radial(d,rand(r,.0,.036)).add(p)
          const hue=blend(top,[.276,.352,.081],r()*.826)
          ribbon(dst,start,d,height*(.719+.297*t),.114+.236*t,.007+r()*.0051,
           low,tint(hue,rand(r,.774,1.129)),0,.082+t*.31,rand(r,-.58,.59))
       }
       for(let k=0;k<(i===0&&j===0?3:2);k++){
          const angle=k*2.786+a
          const base=radial(angle,.029).add(p)
          panicle(dst,r,base,angle,height*rand(r,.889,1.048),tint(tan,rand(r,.794,1.13)))
       }
    }
 }
}

// Several small corollas in one drift, with paired leaves on leaning stems.
// A flower is a shallow cup, not a flat disc glued over the grass.
function corolla(dst,r,pos,R,yaw,angle,kind,petals=8){
 const top=radial(yaw,Math.sin(angle),Math.cos(angle))
 const across=radial(yaw+Math.PI*.5,1)
 const forward=V().crossVectors(top,across).normalize()
 const mid=[.957,.649,.131],hub=[.735,.331,.044]
 const C=[[.999,.971,.873],[.984,.641,.216],[.491,.524,.953],[.978,.543,.554]][kind]
 const tint0=blend(C,kind===2?[.522,.283,.561]:[.818,.418,.221],.414)
 const d=dst.P.length/3
 add(dst,pos.clone().addScaledVector(top,R*.237),top,.06,1,mid)
 for(let j=0;j<petals;j++){
    const a=(j+.4)*TAU/petals
    const p=pos.clone().addScaledVector(across,Math.cos(a)*.349*R).addScaledVector(forward,Math.sin(a)*.349*R).addScaledVector(top,R*.064)
    add(dst,p,top,.032,1,tint(hub,.847+r()*.263))
    dst.F.push(d,d+1+j,d+1+(j+1)%petals)
 }
 for(let i=0;i<petals;i++){
   const a=(i+r()*.063)*TAU/petals
   const axis=across.clone().multiplyScalar(Math.sin(a)).addScaledVector(forward,Math.cos(a))
   const side=V().crossVectors(top,axis)
   const length=R*(.881+.256*r())
   const width=R*(kind===2?.422:.271)
   const height=R*(.157+r()*.176)
   const j=dst.P.length/3
   const normal=top.clone().addScaledVector(axis,-.219).normalize()
   const P=(t,s,h)=>pos.clone().addScaledVector(axis,length*t).addScaledVector(top,height*h).addScaledVector(side,width*s)
   add(dst,P(.132,0,.253),top,.061,1,tint0)
   add(dst,P(.641,-1,.543),normal,.037,1,tint(C,.947))
   add(dst,P(.667,1,.558),normal,.099,1,C)
   add(dst,P(.922,-.724,1),normal,.045,1,C)
   add(dst,P(.979,.576,.893),normal,.074,1,C)
   add(dst,P(1.021,-.121,.841),normal,.062,1,C)
   dst.F.push(j,j+1,j+2,j+1,j+2,j+3,j+2,j+3,j+4,j+3,j+4,j+5)
 }
}
function bloom(dst,lod,variant,r){
 const warm=[[.936,.917,.829],[1,.746,.232],[.704,.632,.965],[.926,.673,.664]][variant]
 const leaf=[.138,.274,.079],H=variant===2?.426:.368
 const a=TAU*r()
 if(lod){
   for(let j=0;j<(lod===1?3:2);j++){
      const angle=a+j*2.227
      spray(dst,radial(angle,.053,-.023),angle,.518,H*1.207,4,leaf,warm,lod===1,.071)
   }
   return
 }
 const n=variant===2?8:6
 for(let i=0;i<n;i++){
   const t=i*2.39996+a,rad=rand(r,.091,.247),s=radial(t,rad,-.03)
   const h=H*(.83+r()*.312)+.046*(1.-Math.abs(i/n-.412))
   const mid=s.clone().add(radial(t+.61,.022,h*.463))
   const head=s.clone().add(radial(t,.059,h))
   shoot(dst,s,mid,head,.00295,leaf,[.213,.402,.108],1,t)
   for(let j=0;j<4;j++){
      const point=mid.clone().lerp(s,j*.267)
      const angle=t+j*2.713
      ribbon(dst,point,angle,.106,.086,.019,leaf,[.269,.453,.091],0,.493,.472,.43*(1-j*.223))
   }
   corolla(dst,r,head,.034+rand(r,-.006,.012),t+.361,rand(r,.317,1.3),variant,variant===2?5:9)
 }
}
function fern(dst,lod,variant,r){
 const base=[.043,.129,.057],leaf=[.183,.384,.118],tip=[.343,.524,.179]
 const a=r()*TAU
 if(lod){
    for(let i=0;i<(lod===1?4:2);i++)spray(dst,V(0,-.031,0),a+i*1.918,.918,.491,3,base,tip,lod===1,.363)
    return
 }
 for(let i=0;i<7;i++){
   const t=i*2.396+a
   const root=radial(t,.031,-.017)
   const length=rand(r,.211,.437)
   const h=rand(r,.333,.556)
   const on=u=>root.clone().add(radial(t,length*u,h*u*(1.-.502*u)))
   shoot(dst,root,on(.5),on(1),.0036,base,tip,1,t)
   for(let k=0;k<9;k++){
      const u=.245+.087*k
      const b=blend(base,leaf,u)
      for(const sign of [-1,1]){
         const p=on(u+.021*sign)
         ribbon(dst,p,t+sign*(.876+.471*(1-u)),.073,.117*(1.-.641*u),
            .0124*(1.-.496*u),b,blend(leaf,tip,u),1,.18+.531*u,.153*sign,u)
      }
   }
 }
}
const plant={grass,feather,rice,bloom,fern}
export function cookPacket(kind='grass',seed=0,lod=0){
 const bake=plant[kind]
 if(!bake)throw new RangeError('Unrecognised plant '+kind)
 const variant=Math.abs(seed|0)%counts[kind]
 lod=clamp(lod|0,0,2)
 const key=kind+'.'+variant+'.'+lod
 if(table.has(key))return table.get(key)
 const dst=new PlantMesh()
 bake(dst,lod,variant,seeded(7192+21397*variant))
 const geo=dst.toGeo('ecology/'+key,true)
 const bounds=kind==='rice'?[0,.412,0,1.02]:kind==='grass'?[0,.191,0,.991]:
   kind==='feather'?[0,.411,0,.836]:kind==='fern'?[0,.223,0,.849]:[0,.223,0,.714]
 const desc={id:'ecology/'+kind,seed:variant,part:'leaves',lod,bounds,resolve:level=>cookPacket(kind,variant,level)}
 Object.defineProperty(geo,'afGrowth',{value:desc})
 table.set(key,geo)
 return geo
}
