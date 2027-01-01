// A bouquet is cut in a vertical, unrotated frame around a 36 mm handle.
// Each stem group has one bending station above the binding. There are no
// camera-facing surfaces, material instances per flower or downloaded maps.
import * as T from 'three'
import {Tailor,V,Q,up,blend,paintTone,ramp,ease,TAU,cream,metal,ink,stretch,
  shell,woven,velour} from './tailor.js'
const schemes=[null,
  {paper:0xe4a990,shade:0xad5563,flap:0xf6d1b0,veil:0xffead3,band:0xa42244,shine:0xff7b8a,
    foil:0xf9c975,leaf:0x497461,bright:0xadc47a,tags:0xfffaef},
  {paper:0xc78443,shade:0x89482c,flap:0xf2b957,veil:0xfff0b8,band:0x126475,shine:0x59c9b3,
    foil:0xffde8a,leaf:0x4f7534,bright:0xbac644,tags:0xfff1cc},
  {paper:0x8f9ccf,shade:0x554983,flap:0xd3ccec,veil:0xf8f1ff,band:0x3b4270,shine:0xae82d6,
    foil:0xe6cf94,leaf:0x437668,bright:0x87bc9b,tags:0xfff1e1}
]
export const bouquetBones=['wrap','head0','head1','head2','head3','bowL','bowR']
const slots=Object.fromEntries(bouquetBones.map((key,i)=>[key,{i}]))
const main='wrap'
const gold=0xeac16f,shadeLeaf=0x23463f,stalk=0x5f8641
const sides=[-1,1],a0=2.39996322972865
const cover=(u,v)=>Math.max(0,Math.sin(Math.PI*u))**v
function basis(at,direction){
 const normal=direction.clone().normalize()
 const turn=new T.Quaternion().setFromUnitVectors(up,normal)
 const X=V(1,0,0).applyQuaternion(turn),Z=V(0,0,1).applyQuaternion(turn)
 const point=(x,y,z)=>[at.x+x*X.x+y*normal.x+z*Z.x,
    at.y+x*X.y+y*normal.y+z*Z.y,at.z+x*X.z+y*normal.z+z*Z.z]
 const radial=(r,y,a)=>point(Math.sin(a)*r,y,Math.cos(a)*r)
 return {at,normal,turn,point,radial}
}
function spray(b,key,dye,from,to,radius=.0022){
 b.tube(key,dye,[[...from,radius],[...to,radius*.689]],b.size(6,4,3),woven)
}
function plant(b,index,x,y,z,az=0){
 const key='head'+(index%4)
 const foot=V(.019*x,.056,.018*z),at=V(x,y,z)
 const aim=V(4.72*x+Math.sin(az)*.151,1.,.19+4.31*z+Math.cos(az)*.147)
 if(!b.small){
    b.tube(key,stalk,[[...foot,.0036,.0036,main],[x*.51,.159,z*.49,.0029],[x,y,z,.002]],b.size(6,4),woven)
 }
 return {key,...basis(at,aim)}
}
function sepals(b,stem,R){
 if(!b.full)return
 for(let i=0;i<5;i++){
   const a=i*TAU/5+R
   b.patch(stem.key,shadeLeaf,2,3,(u,v)=>{
      const r=R*(.036+.531*v)
      const x=a+(u-.5)*.836*(1-.997*v)
      return [...stem.radial(r,R*(-.313+.338*v+.024*Math.sin(Math.PI*u)),x),
        blend(shadeLeaf,stalk,v*.72)]
   })
 }
}
function rose(b,stem,R,seed,palette){
 const [base,mid,lip]=palette
 const key=stem.key
 sepals(b,stem,R)
 // Successive whorls fold in opposite directions. A higher middle and
 // curled-back lip distinguish a loose garden rose from a flat daisy.
 const whorls=b.full?
   [[6,.985,.342,.855],[5,.794,.566,.863],[5,.583,.697,.784],[4,.396,.848,.786],[3,.251,.884,.741]]:
   b.small?[[5,.971,.437,.887]]:[[5,.969,.43,.852],[4,.693,.683,.812],[3,.381,.827,.757]]
 for(let n=0;n<whorls.length;n++){
   const [N,spread,height,span]=whorls[n]
   for(let j=0;j<N;j++){
      const angle=seed+a0*n+TAU*j/N+.093*Math.cos(j+seed*3.1)
      const variance=.966+.083*Math.sin(seed*5.1+j*7.+n**2)
      const tone=blend(mid,lip,(.152+.119*Math.sin(j*.988+n))*(1.-.076*n))
      const shape=(u,v)=>{
         const t=2*u-1,centre=cover(u,.71),open=ramp(.76,1.,v)
         const width=span*(.461+.647*v-.116*v*v)
         const skew=.159*Math.sin((j+1.71)*2.193)-.121*n
         const a=angle-t*width+skew*(v-.17)+.212*(1.-v)
         const belly=.144*Math.sin(Math.PI*v)
         const fold=.978-.238*t*t-.106*t+.047*Math.sin(3.*Math.PI*u+seed)
         const radius=R*spread*(.194+v*(.604+.102*centre)+belly+.188*open*(1.-.13*n))*fold
         const lower=-.144+(.083*n)
         const rim=height*(.66+.34*centre)+.056*t*variance
         const y=R*(ease(lower,rim,v)*variance-.082*open*(.65+.35*centre)
            +.027*Math.sin(seed+3*TAU*u+v)*v*v)
         const depth=.09+.71*Math.sqrt(v)+.094*centre
         let color=blend(base,tone,depth)
         color.lerp(b.dye(lip),(.034+.427*open+.124*centre*v)*(1.-.113*n))
         color.multiplyScalar(.884+.147*centre+.101*Math.cos(3.68*angle))
         return [...stem.radial(radius,y,a),color]
      }
      b.patch(key,mid,b.size(7,4,3),b.size(5,2,2),shape,stretch)
   }
 }
 if(b.small){
   b.oval(key,mid,stem.point(.0,.42*R,0),[R*.627,R*.351,R*.589],stem.turn,stretch,.83,6,3)
 }else{
   b.oval(key,blend(base,mid,.41),stem.point(0,R*.413,0),[R*.254,R*.21,R*.25],stem.turn,stretch,.94,b.size(12,6),b.size(6,4))
   b.patch(key,mid,b.size(32,12),3,(u,v)=>{
      const a=seed-u*2.37*TAU
      const r=R*(.023+.222*u)*(.709+.291*v)
      return [...stem.radial(r,R*(.399+.488*v-.091*u+.031*Math.sin(a)),a),
         blend(base,lip,.741*v*v)]
   },stretch)
 }
}
function sun(b,stem,R,seed,small=false){
 const key=stem.key
 const disk=small?.302:.475
 const tones=small?[0xd19e50,0xffe7ad,0xfffcde]:[0x9c4616,0xff9c13,0xffdf51]
 const layers=b.full&&!small?2:1
 sepals(b,stem,R)
 for(let layer=0;layer<layers;layer++){
    const N=small?b.size(11,8,5):b.size(24,16,10)
    for(let i=0;i<N;i++){
       const a=i*TAU/N+seed+layer*.424
       const end=(1.043+.098*Math.cos(i*5.412+seed))*(layer?.821:1)
       const rise=(layer?.193:.038)+.174*Math.sin(i*3.718+seed)
       const width=(small?.171:.104)*(1+.089*Math.cos(i))*b.size(1.,1.27,1.693)
       b.patch(key,tones[1],small?b.size(3,2,2):b.size(5,3,2),small?b.size(3,2,2):b.size(4,2,2),(u,v)=>{
         const edge=2*u-1,x=width*(.116+.91*cover(v,small?.411:.668))*edge
         const r=R*(disk*.645+v*(end-disk*.645)-edge*edge*v*v*.068)
         const y=R*(.021+rise*v+.057*Math.sin(v*Math.PI)+.032*edge*edge-.019*Math.sin(3.*Math.PI*u)+.025*layer)
         const angle=a-x/(r/R+.062)+.083*v*v*Math.cos(i*seed)
         const shade=blend(tones[0],tones[1],ramp(.0,.494,v))
         shade.lerp(b.dye(tones[2]),.077+.862*v+.052*Math.sin(a))
         shade.multiplyScalar(.901+.118*Math.sin(3*Math.PI*u))
         return [...stem.radial(r,y,angle),shade]
       },stretch)
    }
 }
 const heart=small?0xf2a11d:0x613622
 b.oval(key,heart,stem.point(0,R*.023,0),[R*disk,R*.151,R*disk],stem.turn,woven,1,
   small?8:b.size(23,12,9),small?4:b.size(7,5,4))
 if(small||!b.full)return
 const dots=83
 for(let i=0;i<dots;i++){
    const a=i*a0+seed
    const r=Math.sqrt((i+.66)/dots),outer=r>.752
    const y=R*(.024+.148*Math.sqrt(1.-r*r))
    const fill=outer?blend(0x9f4315,0xffb22f,.62+.267*Math.sin(i*3.171)):blend(0x3c2421,0xa15a25,.344+.241*Math.sin(i))
    const at=stem.radial(r*R*disk,y+.022*R,a)
    b.oval(key,fill,at,[R*.036,R*(outer?.055:.034),R*.039],stem.turn,woven,.967,5,3)
 }
}
function lilac(b,stem,R,seed,hue){
 const {key}=stem
 const low=0x4f477f,ice=0xf6efed
 const count=b.size(31,14,6)
 for(let i=0;i<count;i++){
    const a=a0*i+seed
    const f=i/count,y=.996-1.316*f
    const c=Math.sqrt(Math.max(.0,1.-y*y))
    const n=V(c*Math.sin(a),y,c*Math.cos(a)).applyQuaternion(stem.turn)
    const h=R*(.809+.042*Math.sin(7.6*i))
    const base=stem.at.clone().addScaledVector(n,h)
    const bud=basis(base,n)
    const size=R*(b.size(.387,.525,.69)+.051*Math.sin(i*.719))
    const center=blend(hue,0x7995ea,.347+.332*Math.sin(i*2.71))
    const edge=blend(center,ice,.371+.237*Math.sin(i*.737))
    for(let j=0;j<4;j++){
      const angle=a+j*TAU/4+.208*Math.sin(i*j)
      b.patch(key,center,b.size(4,2,2),b.size(3,2,1),(u,v)=>{
         const aperture=(2*u-1)*(.432+.519*cover(v,.493))
         const len=(.034+.937*v)*(1.-.661*(u-.5)**2)
         const h=size*(.043+.318*v+.16*(u-.5)**2+.017*Math.sin(i))
         const dye=blend(low,center,.331+.613*Math.sqrt(v))
         dye.lerp(edge,v*v*.856+.084*cover(u,.423))
         return [...bud.radial(size*len,h,angle-aperture),dye]
      },stretch)
    }
    if(b.full)b.oval(key,0xffefa3,bud.point(0,size*.13,0),[.0039,.0032,.0039],bud.turn,woven,.74,5,3)
 }
}
function dianthus(b,stem,R,seed){
 const key=stem.key
 const lime=0xb99e6b,ivory=0xfff4db
 sepals(b,stem,R)
 const count=b.size(7,5,4)
 for(let j=0;j<count;j++){
    const a=j*TAU/count+seed
    b.patch(key,ivory,b.size(6,3,2),b.size(5,3,1),(u,v)=>{
       const edge=(2*u-1)**2
       const r=R*(.07+.951*v**1.315)*(1.-.333*edge*v)*(.978+.083*Math.cos(3.87*j))
       const h=R*(.727*Math.sin(v*1.794)-.228*edge*v+.064*Math.sin(12*u+seed+j)*v**3)
       return [...stem.radial(r,h,a+(.5-u)*1.171),
         blend(lime,ivory,ramp(.0,.923,v)*.733+.211*Math.sin(Math.PI*u)+.047*Math.cos(4.618*j))]
    },stretch)
 }
 if(!b.full)return
 for(let j=0;j<6;j++){
   const tip=stem.radial(R*.213,R*(.459+.089*Math.sin(j)),j*a0)
   spray(b,key,0xa79747,stem.at,tip,.00114)
   b.oval(key,j?0xe5ab35:0xb9d867,tip,[.002,.0028,.002],stem.turn,woven,.74,5,3)
 }
}
function gyps(b,key,at,q,n){
 const R=.0066+.0036*Math.cos(n*1.72)**2
 if(!b.full){b.oval(key,cream,at,[R,R,R],null,stretch,.73,4,2);return}
 const stem=basis(at,q)
 for(let j=0;j<5;j++){
    const a=TAU*j/5+n
    // Each floret is five small overlapping, cupped fans.
    const base=b.vert(...stem.point(0,0,0),0xe6d192,key)
    for(const k of [0,1,2,3]){
       const f=k/3
       const t=a+.723-f*1.446
       const l=R*(k===0||k===3?.714:1.)
       b.vert(...stem.radial(l,l*(.4+.261*Math.cos(n)),t),j%2?cream:0xfffcf1,key)
       if(k)b.index.push(base,base+k,base+k+1)
    }
 }
}
function fronds(b,key,base,tip,scheme,symmetry,width,curl,oval=false){
 const v=V().subVectors(tip,base),len=v.length()
 if(len<1.e-4)return
 const face=V(symmetry,1.,.744+Math.cos(2.39*symmetry))
 const across=V().crossVectors(v,face).normalize(),normal=V().crossVectors(across,v).normalize()
 const leaf=(u,t)=>{
    const hump=cover(t,oval?.427:.746),x=2*u-1
    const margin=b.full&& !oval?1.+.038*Math.sin(t*58):1
    const add=width*x*hump*margin
    const angle=1.31*t+symmetry
    const rise=width*(.293*x*x*hump+.573*curl*Math.sin(Math.PI*t))
    const q=base.clone().addScaledVector(v,t)
    q.addScaledVector(across,add*Math.cos(angle*.39)+curl*.229*hump*width)
    q.addScaledVector(normal,add*Math.sin(angle*.39)+rise)
    return q
 }
 b.patch(key,scheme.leaf,b.size(4,2,2),b.size(oval?6:12,4,2),(u,t)=>{
    const glow=.164+.116*Math.cos(symmetry+t)+.456*t-.167*cover(t,.793)*Math.cos(3*u)
    const tone=blend(shadeLeaf,scheme.leaf,.327+.577*Math.sqrt(t))
    tone.lerp(b.dye(scheme.bright),.599*glow+(oval?.119:0))
    return [...leaf(u,t),tone]
 },woven)
 if(!b.full||len<.047)return
 const knots=Array.from({length:7},(_,i)=>{
    const f=i/7+.038
    const q=leaf(.5,f).addScaledVector(normal,.0008)
    return [...q,.00098*(1.-f)+.00014]
 })
 b.line(key,blend(scheme.leaf,scheme.bright,.647),knots,.00074,woven,3)
}
// Lower leaves part around flower faces. Retain the stem on the rear
// side of a tilted corolla, including its upward motion when carried.
function underPetals(b,begin,centers){
 for(let i=begin;i<b.xyz.length;i+=3){
    const x=b.xyz[i],z=b.xyz[i+2],y=b.xyz[i+1]
    if(y<.182)continue
    let next=y
    for(const [cx,cy,cz,r] of centers){
       const dx=x-cx,dz=z-cz,q=(dx*dx+dz*dz)/(r*r)
       if(q>1.361)continue
       const plane=cy-4.61*cx*dx-(.207+4.13*cz)*dz-.021
       const clamp=ramp(1.361,.529,q)
       next=ease(next,Math.min(next,plane),clamp)
    }
    b.xyz[i+1]=next
 }
}
function garnish(b,type,p,centers){
 if(!b.small){
    for(let i=0;i<9;i++){
       const a=TAU*i/9
       const hue=blend(shadeLeaf,p.leaf,.312+.071*(i%5))
       b.patch('head'+(i%4),hue,b.size(5,3),b.size(5,2),(u,v)=>{
          const angle=a+(.5-u)*(.82+.126*v)
          const r=v*(.139-.017*Math.abs(2*u-1))
          const y=.146+v*(.049-.017*Math.cos(a)+.008*Math.cos(2*a))+.011*Math.sin(u*Math.PI)
          return [Math.sin(angle)*r,y,Math.cos(angle)*r,blend(shadeLeaf,hue,.28+.691*v)]
       })
    }
 }
 const begin=b.xyz.length
 const leaves=b.size(12,8,5)
 for(let j=0;j<leaves;j++){
   const a=(j+.133)*TAU/leaves+.137*Math.sin(j*2.197)
   const s=Math.sin(a),c=Math.cos(a)
   const key='head'+(j%4)
   const height=.264+.044*Math.cos(j*2.87)-.038*c
   const l=.173+.029*Math.sin(j*3.71)
   fronds(b,key,V(.044*s,.11,.042*c),V(l*s,height,l*c),p,1.732*j,.025+.014*Math.sin(j*2.631)**2,.634,j%3===0)
 }
 underPetals(b,begin,centers)
 if(b.small)return
 for(const [k,a0] of (type===1?[.861,1.907,3.512,4.773,6.023]:type===2?[.812,1.796,3.289,5.511]:[.759,1.906,2.581,3.73,4.938]).entries()){
    const key='head'+(k%4)
    const n=b.size(7,3)
    const x=Math.sin(a0),z=Math.cos(a0)
    const y=.283-.039*z+.018*Math.sin(k*3.71)
    const foot=V(.036*x,.123,.036*z),end=V(.175*x,y,.17*z)
    spray(b,key,stalk,foot,end,.0022)
    for(let j=0;j<n;j++){
      const t=j/n
      const a=a0+j*2.387
      const r=.022+.012*Math.sin(j*2.16)
      const base=foot.clone().lerp(end,.401+.537*t)
      const bud=base.clone().add(V(Math.sin(a)*r,.024+.021*t,Math.cos(a)*r))
      spray(b,key,p.leaf,base,bud,.00119)
      gyps(b,key,bud,V(.4*Math.sin(a),.641,.26+.6*Math.cos(a)),j+k*9)
      if(j%2===0){
         const point=base.clone().add(V(-.048*Math.sin(a),.029,.053*Math.cos(a)))
         const occupied=centers.some(([x,y,z,r])=>point.y>y-.076&&
             ((point.x-x)**2+(point.z-z)**2<r*r*1.86||(base.x-x)**2+(base.z-z)**2<r*r*1.421))
         if(!occupied)fronds(b,key,base,point,p,a,.015,-.631,true)
      }
      if(b.full&&type===1){
         const from=base.clone().lerp(bud,.782)
         const tip=from.clone().add(V(.013*Math.sin(a+.81),.012,.027*Math.cos(a+.81)))
         spray(b,key,stalk,from,tip,.00084)
         gyps(b,key,tip,V(.291,.611,.427),j*3.331+k)
      }
    }
 }
}
function flowers(b,type,p){
 const centers=[]
 if(type===1){
    const warm=[0x95213b,0xe33b55,0xffb1a2],peach=[0xc7604e,0xff987a,0xffecbc]
    const roses=[
       [.001,.286,.0,.062,warm],[-.081,.253,.061,.055,peach],[.035,.243,.104,.061,warm],
       [.112,.249,.021,.056,peach],[-.107,.239,-.055,.052,warm],
       [.014,.264,-.09,.054,peach],[.077,.221,-.069,.036,warm]
    ]
    for(const [j,[x,y,z,r,dye]] of roses.entries()){
       rose(b,plant(b,j,x,y,z,j*a0),r,j*1.832+.217,dye)
       centers.push([x,y,z,r*.901])
    }
 }else if(type===2){
    for(const [j,[x,y,z,r]] of [[.018,.294,.016,.081],[-.098,.24,.029,.072],[.104,.231,.048,.066]].entries()){
       sun(b,plant(b,j,x,y,z,j*a0),r,.142+1.394*j)
       centers.push([x,y,z,r*.856])
    }
    for(const [i,a] of [.06,.601,2.128,2.844,3.557,4.079,5.817].entries()){
       const x=Math.sin(a)*.136,z=Math.cos(a)*.134
       sun(b,plant(b,i,x,.251-.321*z,z),.031+.011*Math.cos(i*.806)**2,a,true)
       centers.push([x,.251-.321*z,z,.035])
    }
 }else{
    lilac(b,plant(b,0,-.057,.257,.016),.082,.638,0x9279d3)
    lilac(b,plant(b,1,.079,.244,-.034),.077,2.01,0x9782de)
    for(const [i,[x,y,z,r]] of [[.035,.248,.103,.05],[.0,.302,-.083,.047],
       [-.122,.229,-.058,.045],[.114,.224,.057,.041],[-.082,.213,.115,.036]].entries()){
      dianthus(b,plant(b,i,x,y,z),r,1.933*i)
      centers.push([x,y,z,r*.98])
    }
 }
 garnish(b,type,p,centers)
}
function binding(b,p){
 b.loft(main,shadeLeaf,[[.079,.012,.012],[.112,.017,.017],[.132,.039,.039],[.134,.02,.02],[.133,.0007,.0007]],b.size(16,9,5),woven)
 // Angled cut ends emerge below a pale tissue wrap. The handle itself
 // stays straight so switching grips never drives a finger into a twig.
 b.loft(main,p.paper,[
    [-.131,.027,.026],[-.118,.021,.021],[-.105,.017,.017],
    [.052,.017,.017],[.082,.017,.017],[.1,.021,.021]
 ],b.size(23,12,7),woven)
 b.loft(main,p.band,[[-.111,.0194,.0194],[-.105,.018,.018],
    [.084,.018,.018],[.096,.0305,.0305],[.105,.0361,.0361]],b.size(20,10,6),stretch)
 if(b.small)return
 for(let k=0;k<b.size(10,5);k++){
    const a=k*a0,l=.005+.013*Math.sin(2.833*k)**2
    const x=Math.sin(a)*l,z=Math.cos(a)*l
    const h=-.16-.013*Math.cos(1.3*k)
    const r=.004+.00147*Math.sin(2.114*k)**2
    b.tube(main,blend(p.leaf,p.bright,.11+.33*Math.sin(k)**2),[
       [x,h-.0004,z,.0014,.0014,main,p.bright],[x,h,z,r,r,main,p.bright],
       [x,h+.0021,z,r,r],[x*.698,-.124,z*.697,r,r]
    ],b.size(7,4))
 }
 if(b.full){
    for(const y of [-.124,-.114,.081]){
      const r=y<-.119?.0248:y<0?.0208:.0187
      b.loft(main,p.foil,[[y,r,r],[y+.0022,r,r]],21,metal)
    }
    b.path(main,p.foil,[[-.027,-.129,.002],[-.019,-.131,.018],[.003,-.131,.027],[.021,-.129,.017]],.00148,metal,9,4)
 }
}
// A common cone keeps the diagonal cuts concentric. The top outline
// tilts down toward the viewer. Each sheet is its own folded skin.
const opening=.102
const rise=a=>.136-.031*Math.cos(a)
const sidewall=t=>.022+.157*t*(.883+.117*t)
function sleeve(b,p){
 const lining=(u,v)=>{
    const a=TAU*u
    const t=.018+v*(.993+.064*Math.sin(7*a+.17)+.034*Math.sin(3*a)+.024*Math.cos(a*13.3))
    const r=sidewall(t)-.0061+t*(.005*Math.cos(a*7)+.0011*Math.sin(15*a))
    const y=opening+rise(a)*t
    const dye=blend(p.flap,p.veil,.569+.257*Math.cos(7.*a)+.127*v)
    return [r*Math.sin(a),y,r*Math.cos(a),dye]
 }
 b.patch(main,p.veil,b.size(110,34,16),b.size(8,4,2),lining,woven)
 for(const [i,angle] of [2.412,3.916,1.074,5.17].entries()){
    const front=i>1
    const side=i%2===1?1:-1
    const paper=(u,v,shell=0)=>{
       const x=2*u-1
       const a=angle+x*1.133+side*.183*(1.-v)
       const top=(front?.926:.969)-.197*x*x+.092*x*side+.021*Math.sin(u*9+.1*i)
       const t=.006+v*top
       const crease=.0031*Math.cos(9.86*u+.458*v)+.0017*Math.sin(2.517*u-t)
       const w=front?.0048:.0008
       const r=sidewall(t)+w+shell+crease*t+.0029*ramp(.916,1.,u)
       const y=opening+rise(a)*t
       const stock=front?p.paper:p.flap
       const shine=ramp(.007,.17,u)*ramp(1,.954,u)
       const ink=blend(p.shade,stock,.46+.396*v+.121*shine-.091*side)
       ink.multiplyScalar(.869+.122*shine+.109*Math.cos(9.243*u-.81*v))
       return [Math.sin(a)*r,y,Math.cos(a)*r,ink]
    }
    b.patch(main,p.paper,b.size(22,10,5),b.size(8,3,2),(u,v)=>paper(u,v),woven)
    if(!b.full)continue
    const trim=(tint,lo,hi)=>{
       b.patch(main,tint,23,1,(u,v)=>{
          const q=paper(u,ease(lo,hi,v),.0015)
          q[3]=tint
          return q
       },woven)
    }
    trim(p.veil,.969,1.004)
    trim(p.foil,.943,.951)
    b.line(main,p.flap,Array.from({length:10},(_,j)=>paper(.013,.069+j*.1023,.0012).slice(0,3)),.00121,woven,4)
 }
 // The frontmost sheet folds over the seam of the preceding one.
 for(const s of sides){
    const fold=(u,v,push=0)=>{
       const a=s*ease(-.861+.672*v,1.801,u)
       const t=v*(.418+.658*u-.338*u*u+.069*s*(u-.4))
       const y=opening+rise(a)*t
       const r=sidewall(t)+.0111+.0025*s+push+.0023*Math.sin(u*8.3-.77*v)
       const dye=blend(p.paper,p.flap,.39+.23*s+.262*u)
       dye.multiplyScalar(.673+.31*v+.072*Math.cos(7.91*u-.611*v))
       return [Math.sin(a)*r,y,Math.cos(a)*r,dye]
    }
    b.patch(main,p.flap,b.size(23,8,4),b.size(9,4,2),(u,v)=>fold(u,v),woven)
    if(!b.full)continue
    for(const [tone,lo,hi] of [[p.veil,.927,1.004],[p.band,.89,.906]]){
       b.patch(main,tone,23,1,(u,v)=>{
          const q=fold(u,ease(lo,hi,v),.0014)
          q[3]=tone
          return q
       },woven)
    }
    b.line(main,p.foil,Array.from({length:9},(_,i)=>fold(.001,i/8,.0017).slice(0,3)),.00144,metal,4)
 }
 const tail=(u,v,h=0)=>{
    const a=TAU*u
    const y=ease(.092,.127,v)
    const t=(y-opening)/rise(a),r=sidewall(t)+.0193+v*.0029+h
    const dye=blend(p.band,p.shine,.104+.138*v+.043*Math.sin(u*21))
    return [Math.sin(a)*r,y,Math.cos(a)*r,dye]
 }
 b.patch(main,p.band,b.size(44,14,8),b.size(3,2,1),(u,v)=>tail(u,v),stretch)
 if(!b.full)return
 for(const t of [.817,.884])b.line(main,p.foil,Array.from({length:46},
    (_,i)=>tail(i/45,t,.0011).slice(0,3)),.00071,metal,3)
}
function contact(b,begin){
 // Keep the plant cluster inside the paper while it traverses the neck.
 // Weighting increases only when the branch clears the mouth, so the
 // independent spring of each stem cannot slice through a paper fold.
 for(let i=begin;i<b.xyz.length;i+=3){
    const x=b.xyz[i],z=b.xyz[i+2],y=b.xyz[i+1]
    const t=(y-opening)/rise(Math.atan2(x,z))
    if(t>1.29)continue
    const r=Math.hypot(x,z),limit=.0098+.1236*Math.max(0,t)+.119*ramp(.902,1.257,t)
    if(r>limit){
       const lift=r-limit
       const q=(limit+lift*.007/(lift+.007))/r
       b.xyz[i]=x*q;b.xyz[i+2]=z*q
    }
    const j=(i/3)*4
    if(b.j[j]===0)continue
    b.j[j+1]=0
    b.w[j]=ramp(.603,1.276,t)
    b.w[j+1]=1-b.w[j]
 }
}
function ribbon(b,p){
 const knot=[.0,.124,.082]
 const twist=Q(.184,.147,.123)
 b.oval(main,p.band,knot,[.021,.016,.013],twist,stretch,.5,b.size(12,7,5),b.size(6,4,3))
 if(b.small)return
 for(const s of sides){
   const loop=(u,v)=>{
      const a=TAU*v,d=u-.5
      const len=.013+.034*(1.-Math.cos(a))
      const x=s*(len+.003*Math.cos(a*2)+d*.013*Math.sin(a))
      const y=.122+.015*Math.sin(a)+.019*(1.-Math.cos(a))+d*(.021+.013*(1.-Math.cos(a)))+s*.004
      const z=.084+.014*Math.sin(a-.743)+.033*len+.013*d*Math.cos(a)+1.143*(y-.124)
      const ink=blend(p.band,p.shine,.157+.122*Math.cos(a*2.1)+.096*Math.sin(6.72*u+a))
      return [x,y,z,ink]
   }
   b.patch(main,p.band,b.size(5,3),b.size(23,10),loop,stretch)
   const key=s>0?'bowL':'bowR'
   const tail=(u,v)=>{
       const d=u-.5
       const x=s*(.013+.072*v-.014*Math.sin(6.148*v)+.036*d*Math.cos(3.711*v+.45*s))
       const y=.124-.149*v-.014*v*s+.011*(Math.abs(2*d)-.5)*ramp(.871,1,v)+.013*d
       const z=.085+.022*Math.sin(3.148*v)+.021*d*Math.sin(4.817*v+.731*s)
       return [x,y,z,blend(p.band,p.shine,.13+.087*Math.sin(2.73+v*5.51)+.131*Math.sin(u*5.4))]
   }
   b.patch(key,p.band,b.size(5,2),b.size(13,6),tail,stretch)
   if(!b.full)continue
   const trim=(fn,node,n,dye,u,scale)=>{
      const points=Array.from({length:n+1},(_,j)=>fn(u,j/n).slice(0,3))
      b.line(node,dye,points,scale,stretch,3)
   }
   trim(loop,main,23,p.foil,.013,.00112)
   trim(loop,main,23,p.shine,.989,.00076)
   trim(tail,key,13,p.foil,.944,.00091)
 }
 if(!b.full)return
 b.oval(main,p.foil,[0,.124,.095],[.009,.009,.0031],Q(.0,.12,.785),metal,.346,9,4)
 b.oval(main,p.band,[0,.124,.098],[.0054,.0054,.0027],Q(.0,.12,.785),stretch,.318,8,4)
 // A printed paper seal follows the taper of the outer fold. A flat
 // tag would either float along the seam or sink into the wrapping.
 const seal=(x,y,d=.0007)=>{
    const a=.78+x*.336+.129*y
    const h=.153+y*.029-.004*x
    const t=(h-opening)/rise(a)
    const r=sidewall(t)+.0165+d
    return [Math.sin(a)*r,h,Math.cos(a)*r]
 }
 const card=(dye,w,h,thick)=>b.patch(main,dye,9,6,(u,v)=>{
    const bevel=Math.max(0,Math.abs(v-.5)-.39)*1.01
    return seal((u-.5)*(w-bevel),(v-.5)*h,thick)
 },woven)
 card(p.band,1.096,1.121,.0009)
 card(p.tags,1.,1.,.00134)
 const petal=(a,dye)=>{
    b.patch(main,dye,6,1,(u,v)=>{
       const x=.067*v*Math.sin(u*TAU)
       const y=.087+.094*v*Math.cos(u*TAU)
       return seal(x*Math.cos(a)+y*Math.sin(a),.12+y*Math.cos(a)-x*Math.sin(a),.00193)
    },ink)
 }
 for(let i=0;i<5;i++)petal(i*TAU/5,i===1?p.band:p.shade)
 for(const [i,width] of [.29,.17].entries()){
    b.patch(main,p.band,7,1,(u,v)=>seal((u*2-1)*width,-.189-.122*i+v*.032,.00191),ink)
 }
}
export function cutBouquet(type,lod){
 const p=schemes[type]
 if(!p)throw Error('Unknown bouquet '+type)
 const b=new Tailor({fit:'bouquet.'+type,lod,detail:!lod},slots,'street')
 binding(b,p)
 sleeve(b,p)
 const start=b.xyz.length
 flowers(b,type,p)
 contact(b,start)
 ribbon(b,p)
 return b.seal()
}
