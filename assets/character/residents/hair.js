import * as T from 'three'
import {coif} from './coif.js'
import {pin,sunhat} from './millinery.js'
import {TAU,V,Q,pm,blend,ease,ramp,saturate,gauss,paintTone,ink,metal,lens,fiber,navy,cream,gold,resin,leather} from './tailor.js'
const centre=V(0,1.636,-.014),up=V(0,1,0),front=V(0,0,1)
const N='head'
function hairPoint(b,node,pos,colour,tangent,normal,x,t,rank,seed,tip,fringe,width,ao,bulk=.72){
 const band=gauss(t-.379,.131)*(.468+.41*Math.cos(x*8.11+seed*6.42))
 b.vert(pos.x,pos.y,pos.z,colour,node,fiber,Math.max(0,band)*.67,.68)
 if(!b.full)return
 const T=1.798-pos.y
 b.strands.push(x,t,rank+seed,.0,tangent.x,tangent.y,tangent.z,.0,
   normal.x,normal.y,normal.z,bulk,
   seed*4.18,t,.081*t+T*3.231,.019*Math.sin(seed*14.+t*3.12),
   fringe,tip,ao,width)
}
function scalp(b){
 const p=b.p,n=b.size(44,21,13),h=b.size(15,7,5)
 const short=p.short,cap=p.courier
 const pos=V(),normal=V(),dir=V()
 let last
 const tight=cap?.929:p.tied?.953:short?.969:.958
 for(let j=0;j<=h;j++){
   const first=b.xyz.length/3
   for(let i=0;i<n;i++){
     const a=i/n*TAU,x=Math.sin(a),z=Math.cos(a)
     const hairline=ramp(.284,.911,z)
     const neck=(short?1.552:1.495)+(.069+(short?-.046:0))*ramp(-.78,.121,z)+.0057*Math.cos(7*a)
     const peak=(short?1.674:1.657)+(p.id===4?.012:0)+.0057*Math.sin(9.3*a+p.id)
     const bottom=cap?ease(neck,1.696,hairline):ease(neck,peak,hairline)
     const alpha=Math.acos(Math.max(-.996,Math.min(.905,(bottom-centre.y)/(.1395*tight))))
     const ay=.0003+(1.-j/h)*alpha
     const d=Math.sin(ay)*tight,r=Math.cos(ay)
     const swirl=.0014*Math.sin(a*17+.636*r)+.00096*Math.cos(a*7+r*2)
     pos.set(x*(.1212+swirl)*d,r*.1395*tight,z*(.1386+swirl)*d).add(centre)
     normal.copy(pos).sub(centre).normalize()
     dir.set(x*r,-Math.sin(ay),z*r).normalize()
     const tone=.237+.354*ramp(-.19,.86,r)+.047*Math.cos(a*12.3+r)
     const pigment=blend(p.root,p.hair,tone)
     hairPoint(b,N,pos,pigment,dir,normal,0,1.-j/h,0,.461,0,0,2.09,.249,.943)
   }
   if(j)b.join(last,first,n)
   else{
     const k=b.xyz.length/3
     for(let i=0;i<n;i++){
       const a=i*TAU/n,at=3*(first+i)
       pos.fromArray(b.xyz,at).lerp(centre,.364)
       normal.copy(pos).sub(centre).normalize()
       hairPoint(b,N,pos,p.root,dir,normal,0,1.,0,.581,0,0,1.55,.431)
     }
     b.join(k,first,n)
   }
   last=first
 }
}
// A strand is swept through stations [x, y, z, half-width]. Its broad side
// follows the skull tangent. A transported frame preserves comb direction
// around the temple. Closed cross-sections keep profile silhouettes smooth.
function lock(b,path,opts={}){
 const {group='fringe',index=0,s=1,accent=0,thin=false,thickness=1}=opts
 if(b.small&&thin||b.lod===1&&thin&&index%3)return
 const p=b.p
 const inner=group==='under'
 const n=thin?b.size(5,4,3):b.size(inner?7:group==='back'?8:10,inner?4:5,4)
 const m=inner?b.size(13,6,4):thin?b.size(14,6,4):b.size(group==='fringe'?24:path.length>4?21:17,path.length>4?8:7,4)
 const key=Math.abs(Math.sin(41*index+12*s+p.key*2.114)*913.31)%1
 const curve=new T.CatmullRomCurve3(path.map(row=>V(...row)))
 const axis=V(),edge=V(),ridge=V(),radial=V(),prior=V(),pos=V(),q=V(),normal=V(),side=V()
 const knot=group==='knot'
 const isTail=group==='tail',sideLock=group==='wing',bang=group==='fringe',back=group==='back'
 const base=blend(p.hair,p.root,Math.max(0,.299-.196*accent))
 const end=blend(p.hair,p.tips,.117+.141*key)
 const guide=[]
 for(let j=0;j<=m;j++){
   curve.getPoint(j/m,q)
   // Reserve clearance for each guide on the domed scalp. This preserves
   // a continuous root where multiple layers emerge in the same parting.
   if(!isTail&&!knot&&q.y>1.574){
     const F=side.subVectors(q,centre)
     const distance=Math.hypot(F.x/.122,F.y/.143,F.z/.141)
     const clearance=(inner?.97:1.004)+key*.018+(thin?.017:0)
     if(distance<clearance&&distance>.001){
       const amount=(clearance/distance-1.)*ramp(1.574,1.63,q.y)
       q.addScaledVector(F,amount)
     }
   }
   if(p.courier&&!isTail)q.lerp(centre,.084*ramp(1.604,1.679,q.y))
   if(p.sailor)q.lerp(centre,.064*ramp(1.611,1.713,q.y))
   guide.push(q.clone())
 }
 // Tangents must come from the final constrained path. Reusing the
 // incoming curve tangent here can fold the ribbon at the hairline.
 let last
 for(let j=0;j<=m;j++){
   const t=j/m,span=t*(path.length-1),i=Math.min(path.length-2,Math.floor(span)),v=span-i
   q.copy(guide[j])
   axis.subVectors(guide[Math.min(j+1,m)],guide[Math.max(0,j-1)]).normalize()
   const w0=path[i][3],w1=path[i+1][3]
   const w=Math.max(.000087,ease(w0,w1,v)+.5*v*(1-v)*((1-v)*(w0-path[Math.max(0,i-1)][3])+v*(w1-path[Math.min(path.length-1,i+2)][3])))
   radial.subVectors(q,centre)
   radial.y*=.147+.853*ramp(1.561,1.648,q.y)
   if(isTail)radial.set(s*.47,.111,-1.)
   if(knot)radial.set(q.x,q.y-1.596,q.z+.187)
   radial.normalize()
   edge.crossVectors(axis,radial)
   if(edge.lengthSq()<.031&&j>0)edge.copy(prior)
   if(edge.lengthSq()<.001)edge.crossVectors(axis,Math.abs(axis.y)>.84?front:up)
   edge.normalize()
   if(j){
     prior.addScaledVector(axis,-prior.dot(axis)).normalize()
     if(prior.dot(edge)<0)edge.negate()
     edge.lerp(prior,.593).normalize()
   }
   prior.copy(edge)
   ridge.crossVectors(edge,axis).normalize()
   let node=N
   const phase=ramp(.173,.876,t)
   if(knot)node=[N,'lock',.207]
   else if(isTail)node=t<.446?[N,'lock',ramp(0,.446,t)]:['lock','tail',ramp(.446,.941,t)]
   else if(sideLock)node=t<.59?[N,'fringe'+s,ramp(.193,.59,t)]:['fringe'+s,'tip'+s,ramp(.59,.943,t)]
   else if(bang)node=[N,'fringe'+s,ramp(.48,.988,t)*.36]
   else if(back)node=[N,'sweep'+s,phase]
   const depth=Math.max(.0001,Math.min(w*.389,.00064+w*(bang?.256:.226)))*thickness
   const tip=ramp(.546,1.,t)
   const dye=blend(base,end,.244+.263*t+.436*tip)
   const first=b.xyz.length/3
   for(let k=0;k<n;k++){
     const a=k/n*TAU,x=Math.sin(a),z=Math.cos(a)
     const wave=.076*Math.sin(13*x+key*6.7)+.036*Math.cos(x*6.1+key*.633)
     const d=depth*(Math.sign(z)*Math.abs(z)**.724+wave)
     pos.copy(q).addScaledVector(edge,x*w).addScaledVector(ridge,d)
     normal.copy(radial).addScaledVector(edge,x*.256).addScaledVector(ridge,.131*z).normalize()
     const tone=1.+.11*accent+.059*Math.sin(key*12.56)+.06*z-.122*x*x
     const shine=tone*(.826+.196*ramp(.0,.333,t))
     const col=paintTone(dye,shine)
     const occlusion=.12*(1-t)+.057*x*x+(z<0?.113:0)+(inner?.126:thin?0:.019)
     const layer=1
     hairPoint(b,node,pos,col,axis,normal,x,t,layer,key,tip*.276,bang?1.:sideLock?.3:0,
        Math.max(.163,w*25),occlusion,bang?.693:thin?.897:.832)
   }
   if(j)b.join(last,first,n)
   last=first
 }
}

// Tresses at the ear are anchored to the jaw first. The tip chain is only
// used for the loose length below the ear, so the ear never detaches.
function sides(b){
 const p=b.p,short=p.short
 for(const s of pm){
   const sign=s*(p.id===4?-1:1)
   const lift=.011*Math.sin(s*1.612+p.key)
   if(short){
     for(let i=0;i<3;i++){
       const z=.05-i*.036,x=.096+i*.008
       const end=[1.563,1.578,1.574][i]+.006*Math.cos(i+s)
       lock(b,[[s*.014,1.768,-.02,.004],[s*.081,1.736,z*.87,.029],
         [s*.113,1.68,z,.032],[s*.117,1.646,z+.014,.023],[s*.113,1.629+(i?0:-.013),z+.006,.016],
         [s*x,end,z-.013,.00021]],{s,index:17+i,group:'wing'})
     }
     if(b.full)lock(b,[[s*.093,1.699,.037,.001],[s*.111,1.641,.062,.0043],[s*.096,1.586,.066,.00024]],{s,index:21,group:'wing',thin:true})
     continue
   }
   const loose=!p.bob&&!p.tied
   const end=p.bob?1.451:loose?1.326:1.49
   const z=loose?.135:.092
   const arc=[
    [s*.011,1.772,-.02,.004],[s*.078,1.74,.047,.027],[s*.11,1.68,.061,.031],
    [s*.112,1.603,.068,.025],[s*.106,1.551,.083,.019],
    [s*.104,1.526,.093,.011],[s*.089,1.486+lift,.105,.00018]]
   lock(b,arc,{s,index:12,group:'wing',accent:.287})
   lock(b,[[s*.079,1.732,.044,.003],[s*.093,1.676,.091,.011],[s*.098,1.616,.088,.014],
     [s*.094,1.56,.084,.008],[s*.078,1.512+lift,.089,.00017]],{s,index:13,group:'wing',thin:true})
   for(let i=0;i<(p.tied?1:3);i++){
     const shift=.022*i,tail=(i-1)*.008
     const path=[[s*.016,1.775,-.023,.006],[s*.091,1.732,.03-shift,.021],
        [s*.118,1.669,.048-shift,.026],[s*.128,1.583,.048-shift,.023],
        [s*(.128+tail),1.528,.051-shift,.019]]
     if(loose)path.push([s*(.124+tail),1.441,.117-shift,.018],[s*(.133+tail),1.378,.142-shift,.013])
     else path.push([s*(.119+tail),1.492,.069-shift,.012])
     path.push([s*(loose?.113:.112)+s*tail,end+lift+.012*Math.sin(i*2.79+sign),z-shift,.00019])
     lock(b,path,{s,index:14+i,group:'wing',accent:-.171*i})
   }
   if(b.full){
     lock(b,[[s*.062,1.727,.05,.002],[s*.116,1.661,.065,.004],[s*.142,1.596,.046,.0048],
       [s*.141,1.543,.068,.004],[s*.131,1.495+lift,.093,.00021]],{s,index:18,group:'wing',thin:true,accent:.56})
     lock(b,[[s*.116,1.616,.071,.001],[s*.111,1.579,.093,.0025],[s*.106,1.542,.091,.0024],
       [s*.091,1.516+lift,.099,.00013]],{s,index:19,group:'wing',thin:true,accent:.616})
   }
 }
}
function nape(b){
 const p=b.p,short=p.short,loose=!short&&!p.bob&&!p.tied
 const count=b.size(short?16:19,11,7)
 for(let j=0;j<count;j++){
   const k=p.id*.739+j*2.398
   const t=(j+.199*Math.sin(k))/(count-1)
   const margin=short?.207:p.tied?-.074:-.116
   const angle=margin+(Math.PI-2*margin)*t
   const z=Math.sin(angle),x=Math.cos(angle),s=x>0?1:-1
   const turn=angle+.136*Math.sin(2.58*k)+(short?.107:.028)*Math.cos(k*.311)
   const tx=Math.cos(turn),tz=Math.sin(turn)
   const d=short?1.527:p.tied?1.512:p.bob?1.424:1.212
   const fall=.023*Math.sin(k)+.031*Math.cos(k*1.69)
   const width=(short?.025:.0239)*(.963+.163*Math.sin(k*2.196))*(b.size(1,1.342,1.947))
   const wobble=.0047*Math.cos(1.137*k)
   const path=[
     [x*.012,1.775,-.023,.004],
     [.044*x-.014*z,1.767+wobble,-.014-.064*z,width*.529],
     [.093*x-.011*z,1.728,-.012-.113*z,width*.934],
     [.119*x,1.671+wobble,-.015-.138*z,width],
     [.126*x,1.59+wobble,-.017-.132*z,width*.977]
   ]
   if(short){
     const toe=turn+.051*Math.sin(1.706*k)
     const part=ease(angle,turn,.665)
     path[4][0]=.126*Math.cos(ease(angle,turn,.284))
     path[4][2]=-.017-.132*Math.sin(ease(angle,turn,.284))
     path.push([.12*Math.cos(part),1.568+fall*.17,-.014-.122*Math.sin(part),width*.881])
     path.push([.114*tx,1.55+fall*.221+.006*(1-z),-.019-.106*tz,width*.532])
     path.push([.101*Math.cos(toe),d+fall*.316+.017*(1.-z),-.022-.097*Math.sin(toe),.00011])
   }else if(p.tied){
     path.push([.076*x,1.559+fall*.118,-.099-.042*z,width*.556],[.017*x,1.566,-.154,.00027])
   }else{
     path.push([.129*tx,1.507+fall*.22,-.021-.121*tz,width*.937])
     if(loose)path.push([.146*tx,1.379+fall*.261,-.062-.133*tz,width*.763],
       [.155*tx,1.307+fall*.513,-.071-.127*tz,width*.476])
     else path.push([.123*tx,1.467+fall*.48,-.009-.109*tz,width*.563])
     path.push([.116*tx+.012*Math.sin(k),d+.012+fall*(loose?1.:.552),-(loose?.074:.004)-.087*tz,.00024])
   }
   lock(b,path,{s,index:j+51,group:'back',accent:.438*Math.sin(9.13*k)})
   if(b.full&&j%2===0){
     const fine=path.slice(1).map(([x,y,q,w],i)=>[x*1.056,y+.005*Math.sin(k)*i/5,q*1.056,w*.316])
     lock(b,fine,{s,index:j+94,group:'back',thin:true,accent:.533*Math.sin(k)})
   }
 }
 if(!p.tied||p.trench)return
 for(let i=-3;i<=3;i++){
   if(b.small&&i%2)continue
   const s=i<0?-1:1,x=i*.0144
   const phase=Math.sin(i*4.19+p.seed),wave=Math.cos(5.579*i+.213*p.seed)
   const z=.011*phase
   const end=p.clerk?1.341:p.courier?1.467:1.228
   const length=1.593-end,span=length*(1.+.093*phase+.063*wave)
   const path=[]
   // Loose ends curl back toward the shoulders under gravity. Stagger
   // both their depths and lengths, keeping the tie clear of the helmet.
   for(let j=0;j<=9;j++){
      const u=j/9,arc=Math.sin(u*Math.PI),fall=1.-Math.cos(u*Math.PI*.5)
      const x0=x*(.336+.766*arc+.369*u)+.0094*wave*arc+.016*phase*u*u
      const depth=-.139-.065*Math.sin(Math.PI*.751*u)-.015*ramp(.091,.751,u)
      const bend=.015*Math.sin(4.392*u+.723*phase)+.026*fall*fall
      const w=[.011,.015,.019,.024,.026,.024,.02,.015,.0096,.00016][j]
      path.push([x0,1.594-span*fall+.0091*arc,depth+z*arc+bend,w])
   }
   lock(b,path,{index:73+i,s,group:'tail',accent:.314*phase})
   if(b.full&&i%2){
     const fine=path.slice(1).map(([a,y,z,w],j)=>[a*1.128+s*.004,
       y-.013*(j/8)**2,z-.013*(.74+.26*Math.sin(j)),w*.193])
     lock(b,fine,{index:93+i,s,group:'tail',accent:.614*wave,thin:true})
   }
 }
}
function pins({trim:t,body:b}){
 const p=b.p
 if(p.glasses){
   const colour=p.feminine?0xb97c58:0x352b3b
   for(const s of pm){
     const ring=[]
     const count=t.size(36,21,11)
     for(let j=0;j<=count;j++){
       const a=j/count*TAU
       const x=Math.sin(a),y=Math.cos(a)
       const pow=x=>Math.sign(x)*Math.abs(x)**(p.feminine?.928:.731)
       ring.push([s*(.044+.035*pow(x)),1.596+.024*pow(y)+x*.0018,.124-.013*x-.005*x*x])
     }
     t.line(N,colour,ring,t.full?.00146:.00184,ink,t.size(6,4,3))
     t.path(N,colour,[[s*.077,1.603,.11],[s*.104,1.606,.067],[s*.119,1.595,.014],[s*.111,1.584,-.017]],.00164,ink,t.size(16,8,4),4)
     if(t.full)t.oval(N,gold,[s*.082,1.603,.104],[.0034,.0021,.0041],null,metal,.73,8,5)
   }
   t.path(N,colour,[[-.01,1.603,.133],[0,1.606,.134],[.01,1.603,.133]],.00141,ink,t.size(8,4,3),4)
 }
 if(p.feminine&&!p.courier&&!p.sailor&&!p.trench&&p.key!==3&&b.lod<2){
   const s=p.key===7?1:-1
   for(let i=0;i<2;i++){
     const y=1.659-i*.009
     t.path(N,i?gold:cream,[[.071*s,y,.114],[s*.087,y-.005,.105],[s*.105,y-.003,.089]],.00218,metal,9,5,.25)
   }
 }
 if(p.tied&&!p.trench){
    const anchor=[N,'lock',.229]
    b.oval(anchor,p.accent,[0,1.588,-.165],[.041,.024,.018],Q(.318),resin,.677,b.size(16,9,6),b.size(8,5,3))
    if(b.full){
       const bar=[[-.031,1.59,-.177],[-.021,1.603,-.182],[0,1.608,-.184],[.019,1.604,-.182],[.031,1.589,-.176]]
       t.path(anchor,gold,bar,.00189,metal,13,5)
    }
 }
}
function chignon(parts){
 const b=parts.hair
 const total=b.full?8:5
 for(let i=0;i<total;i++){
   const path=[]
   const root=TAU*i/total
   for(let j=0;j<8;j++){
     const t=j/7,phi=root+1.276*t
     const radius=.006+.054*Math.sin(t*Math.PI)
     const height=.023+.007*Math.cos(root*.963)
     const x=radius*1.143*Math.cos(phi)
     const y=1.595+radius*Math.sin(phi)
     const z=-.139-.085*ramp(.02,1,t)-.011*Math.sin(phi)*Math.sin(t*Math.PI)
     path.push([x,y,z,height*(.214+.806*Math.sin(t*Math.PI)**.73)*(b.full?1:1.42)])
   }
   lock(b,path,{s:i%2?1:-1,index:167+i,group:'knot',accent:.306*Math.cos(root),thickness:1.573})
 }
 if(b.full){
    for(const s of pm){
       const path=[[.112*s,1.632,-.035,.003],[.108*s,1.591,-.084,.011],
        [.087*s,1.568,-.134,.014],[.053*s,1.547,-.17,.0098],[.016*s,1.54,-.201,.0002]]
       lock(b,path,{s,index:185+s,group:'knot',accent:.374,thin:true})
    }
 }
 pin(parts)
}
export function locks(parts){
 const b=parts.hair
 scalp(b)
 if(!b.p.courier)coif(b,lock)
 if(!b.p.courier||b.p.feminine)sides(b)
 nape(b)
 if(b.p.trench)chignon(parts)
 if(b.p.sailor)sunhat(parts)
 pins(parts)
}
