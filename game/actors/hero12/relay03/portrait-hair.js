import {CatmullRomCurve3,Quaternion,Vector3} from 'three'
import {clamp,smoothstep as ramp,lerp} from '@arcforge2/core'
import {gathers,framing} from './portrait-locks.js'

const v=(...a)=>new Vector3(...a)
const gauss=x=>Math.exp(-x*x)
const tau=2*Math.PI
const shape=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))

// Each lock is a skinned solid. Transport the wide axis down the bend and
// only roll it back to the line of the comb when the section permits it.
// Keep the four secondary chains, with separate arc lengths per lock.
function makeGuide([aim,exposure,...stops]){
 const axis=v(...aim).normalize(),last=stops.length-1
 const path=new CatmullRomCurve3(stops.map(([x,y,z])=>v(x,y,z)),false,'catmullrom',.49)
 const rotation=new Quaternion()
 let prevT,prevU
 return t=>{
   const u=path.getUtoTmapping(t),idx=Math.min(last-1,Math.floor(last*u)),a=last*u-idx
   const width=k=>Math.max(.067,shape(stops[Math.max(idx-1,0)][k],stops[idx][k],
      stops[idx+1][k],stops[Math.min(last,idx+2)][k],a))
   const origin=path.getPoint(u),T=path.getTangent(u)
   const ideal=v().crossVectors(axis,T)
   const length=ideal.length()
   ideal.normalize()
   const U=prevT?prevU.clone().applyQuaternion(rotation.setFromUnitVectors(prevT,T)):ideal.clone()
   if(U.dot(ideal)<0)ideal.negate()
   U.lerp(ideal,.28*ramp(.26,.85,length)).normalize()
   const N=v().crossVectors(T,U).normalize()
   prevT=T;prevU=U
   return {origin,T,U,N,w:width(3),d:width(4),exposure}
 }
}

// Use a low-value mass at the tie and a separate teal ramp at the ends.
// The accents vary with lock, not with screen coordinates.
function paintTail(g,i,t,b,light,seed,id){
 const {fiber,chart,comb,color:c}=g.attributes
 const current=gauss((b-.23*Math.sin(seed*21+3*t))/.63)
 const fringe=[61,62,63,70,75].includes(id)
 const shadow=[57,59,65,69,73].includes(id)
 const length=id===63||id===70?.54:1
 const end=ramp(.38-.05*Math.cos(id*2.35),.86,t*length)
 const crown=gauss((t-.181+Math.sin(b*5+id)*.015)/.049)
 const rim=ramp(.53,.996,Math.abs(b))
 const glint=.54+.46*current
 const strand=1+.103*Math.sin(5*seed+5*t+6*b)*current
 const shadowing=(.554+.446*light)*strand*(1-.34*rim)
 const blue=.72+.28*light
 const root=(.88+.27*current+.21*crown)*blue
 const lift=glint*end*(.78+.22*light)
 const sky=gauss((t-.098)/.097)*(.48+.52*current)
 const gleam=(fringe?.91:.58)*crown*current
 c.setXYZ(i,
   (.026*root+.011*sky+.011*gleam-.017*end)*shadowing,
   (.046*root+.051*sky+.106*gleam+.347*lift)*shadowing,
   (.202*root+.097*sky+.162*gleam+.548*lift)*shadowing)
 const ao=clamp(.136+.141*rim+.16*(1-light)+.135*(1-ramp(.01,.31,t))+
   .122*gauss((t-.474)/.268)+.067*(shadow?1:0)-.115*end,.025,.61)
 comb.setXYZW(i,0,(.61*end+.012)*(.78+.22*light),ao,.18+.16*light)
 fiber.setXY(i,b,t);chart.setY(i,t)
}

// Compute fibre tangents from both longitudinal neighbours so specular
// bands and animated turn highlights follow the newly combed surface.
function finishSection(g,first,rows,sides){
 const {position:p,normal:n,strandAxis:s}=g.attributes
 const a=v(),b=v(),axis=v(),circumference=v(),normal=v()
 for(let j=0;j<rows;j++)for(let k=0;k<sides;k++){
   const i=first+j*sides+k
   a.fromBufferAttribute(p,i-(j?sides:0))
   b.fromBufferAttribute(p,i+(j===rows-1?0:sides))
   axis.subVectors(b,a).normalize()
   a.fromBufferAttribute(p,i+(k===0?sides-1:-1))
   b.fromBufferAttribute(p,i+(k===sides-1?1-sides:1))
   circumference.subVectors(b,a)
   normal.crossVectors(circumference,axis).normalize()
   if(s)s.setXYZ(i,axis.x,axis.y,axis.z)
   n.setXYZ(i,normal.x,normal.y,normal.z)
 }
}
function shadeTemple(g,i,pos,t,b,exposure,seed){
 const {fiber,chart,comb,color:c,rootNormal:r}=g.attributes
 const n=v(pos.x,(pos.y-1671)*.89,(pos.z-22)*.84).normalize()
 r.setXYZW(i,n.x,n.y,n.z,.67)
 const centre=gauss((b-.16*Math.sin(t*3+seed*12))/.72)
 const glow=ramp(1586,1741,pos.y)
 const edge=ramp(.62,.999,Math.abs(b))
 const coverage=(.63+.37*exposure)*(.86+.27*centre)*(.665+.54*glow)
 const satin=gauss((pos.y-1810)/38)*gauss((seed-.4)/.76)*centre*ramp(9,76,Math.abs(pos.x))
 c.setXYZ(i,.031*coverage,.088*coverage+.16*satin,.252*coverage+.192*satin)
 fiber.setXY(i,b,t)
 comb.setXYZW(i,.064,.04,.123+.132*edge+.067*(1-glow),.36)
 chart.setY(i,t);chart.setZ(i,n.y);chart.setW(i,-.047)
}
// The tip lengths differ from the padded suit's original lock guides.
// Fit a monotone cubic blend down each chain. Short outer flyaways use
// only the top of their chain, so a hard turn cannot pull their roots
// into the lower part of the ponytail.
const tailBones=[
 [5,69,70,71,72,73,74,75],
 [5,76,77,78,79,80],
 [5,81,82,83,84,85,86]
]
function bindRow(g,first,count,lock,t){
 const chain=lock<65?0:lock<71?1:2
 const short=lock===63||lock===70
 const pins=tailBones[chain]
 const reach=short?2.12:lock===61||lock===62?5.09:
   lock===59?pins.length-.68:lock===71?4.8:pins.length-1.74
 const lead=lock===71?.94:short||lock===62||lock===65?.32:.56
 const u=t*reach+lead*Math.sin(Math.PI*t)
 const j=Math.floor(u),f=u-j
 const pin=k=>pins[clamp(k,0,pins.length-1)]
 const {skinIndex:idx,skinWeight:w}=g.attributes
 const follow=.04+.96*ramp(0,.112,t)
 const a=Math.round(65535*(1-f)**3/6),c=Math.round(65535*(1+3*f+3*f*f-3*f*f*f)*follow/6)
 const d=Math.round(65535*f*f*f*follow/6)
 const bones=[pin(j-1),pin(j),pin(j+1),pin(j+2)]
 const weights=[a,65535-a-c-d,c,d]
 for(let i=first;i<first+count;i++){
   idx.array.set(bones,i*4)
   w.array.set(weights,i*4)
 }
}

// Smooth offsets in the bind frame. Each row is fitted once, then
// shared by all the vertices around that cross-section. The centre
// bundle stays well inside the flanking guides on both turns.
function fanOffset(v,id,t){
 v.set(0,0,0)
 if((id>=57&&id<=59)||id===64){
   v.x=10*ramp(.63,1,t)
   v.y=(id===64?-5:9)*ramp(.57,.98,t)
 }
 if(id>=66&&id<=69)v.x=18*ramp(.16,.48,t)
 if(id>=71&&id<=75){
   v.x=(id===75?7:14)*ramp(.046,.44,t)*ramp(.979,.72,t)
   if(id!==75)v.x+=(id===74?11:7)*ramp(.26,.74,t)
 }
 switch(id){
   case 57:
     v.x+=34*ramp(.53,.97,t)
     v.y+=36*ramp(.59,.98,t)+26*ramp(.55,.914,t)
     v.z=11*gauss((t-.61)/.28)
     break
   case 58:
     v.x+=23*ramp(.51,1,t)+19*ramp(.56,.92,t)
     v.y+=19*ramp(.63,.96,t)-16*ramp(.66,.98,t)
     v.z=11*ramp(.5,.84,t)+23*ramp(.59,.99,t)
     break
   case 59:
     v.y+=32*ramp(.64,.96,t)
     v.z=17*ramp(.48,.93,t)-13*gauss((t-.781)/.25)
     break
   case 60:v.x=22*ramp(.63,.95,t);v.z=62*ramp(.72,1,t);break
   case 62:v.z=17*gauss((t-.57)/.238)-3*gauss((t-.64)/.25);break
   case 64:v.y-=11*ramp(.54,.96,t);v.z=2.6*ramp(.55,.99,t)+3*ramp(.58,.99,t);break
   case 65:v.x=20*ramp(.56,1,t);v.z=4*ramp(.76,.99,t);break
   case 66:v.y=-1.5*ramp(.57,.98,t);v.z=9*ramp(.53,.92,t);break
   case 67:
     v.y=11*ramp(.72,1,t)-12*ramp(.64,.97,t)
     v.z=8*ramp(.74,1,t)+3*ramp(.68,.98,t)
     break
   case 68:v.y=14*ramp(.71,1,t);v.z=21*ramp(.64,1,t);break
   case 69:
     // Inner sweep: leave room for the shoulder when leaning into a seat.
     v.x-=10*ramp(.24,.71,t)
     v.y=12*ramp(.64,.96,t)
     v.z=13*gauss((t-.605)/.119)-22*gauss((t-.756)/.186)-2.5*ramp(.23,.71,t)
     break
   case 70:v.z=13*ramp(.48,.95,t);break
   case 71:
     v.x+=14*ramp(.77,1,t)
     v.y=9*ramp(.68,.98,t)
     v.z=46*ramp(.69,1,t)-8*ramp(.52,.98,t)
     break
   case 72:v.y=11*ramp(.74,1,t)+6*ramp(.56,.92,t);v.z=47*ramp(.52,1,t)+8*ramp(.66,.96,t);break
   case 73:
     v.x+=14*ramp(.5,.94,t)
     v.y=-20*ramp(.56,.98,t)
     v.z=-9*ramp(.62,.94,t)-17*ramp(.44,.94,t)
     break
   case 74:v.x+=16*ramp(.67,1,t);v.z=10*ramp(.6,1,t);break
   case 75:v.x+=8*ramp(.3,.7,t);v.y=-21*gauss((t-.59)/.28);v.z=49*gauss((t-.49)/.27);break
 }
}

export function combLock(g,lock,first,rows,sides){
 const pattern=gathers[lock]||framing[lock]
 if(!pattern)return false
 const guide=makeGuide(pattern)
 const {position:p,rootNormal:r,fiber}=g.attributes
 const origin=v(),radial=v(),offset=v(),seed=fiber.getZ(first)%1
 for(let j=0;j<rows;j++){
   const f=j/(rows-1),t=f+.879*(1-f)*ramp(.367,.90,f)
   const {origin:o,U,N,w,d,exposure}=guide(t)
   const tail=lock>=57&&lock<=75
   if(tail){
      bindRow(g,first+j*sides,sides,lock,t)
      fanOffset(offset,lock,t)
   }
   const taper=tail?1-.13*ramp(.38,.776,t)-.34*ramp(.71,.993,t):1
   const swell=1-.095*ramp(.26,.59,t)
   for(let k=0;k<sides;k++){
     const i=first+j*sides+k,h=k*tau/sides
     const x=Math.cos(h),y=Math.sin(h)
     const tip=ramp(.864,1,t)
     const radius=(1-.12*x*x)*d*y
     origin.copy(o).addScaledVector(U,x*(w*taper*swell+.39*tip)).addScaledVector(N,radius*taper*swell+y*(lock===69?.43:.33)*tip)
     if(!tail){
       if([35,37,38,39,41,43,45,53,54].includes(lock)){
         const side=Math.sign(o.x),fringe=ramp(1742,1660,o.y),weight=ramp(1694,1586,o.y)
         const short=lock===39||lock===45
         const reduction=fringe*.16
         origin.lerp(o,reduction)
         origin.z-=fringe*(short?10:3)
         origin.x+=side*fringe*(short?1.4:-1.6)
         if([53,54].includes(lock))origin.z-=22*fringe
         if(short||lock===53||lock===54)origin.x+=side*8.3*ramp(.3,.84,t)
         if([37,43,53,54].includes(lock)){
           origin.lerp(o,weight*.49)
           origin.y+=weight*13
           origin.x*=1-.078*fringe
         }
       }

       if(lock===50||lock===52){
          origin.x-=Math.sign(o.x)*3.5*gauss((o.y-1606)/41)
          origin.z+=gauss((o.y-1630)/28)*4
       }
       if(lock===36||lock===42){
          origin.x-=Math.sign(o.x)*4.8*gauss((o.y-1604)/44)
       }
       if(lock===55||lock===56){
         origin.x+=Math.sign(o.x)*gauss((t-.408)/.215)*12.6
         origin.z+=gauss((t-.42)/.24)*6.5
         origin.y+=gauss((t-.365)/.202)*6.2
       }
       p.setXYZ(i,origin.x*.001,origin.y*.001,origin.z*.001)
       shadeTemple(g,i,origin,t,x,exposure,seed)
       continue
     }
     const swing=Math.sin(t*Math.PI)**2*Math.sin(7.51*t+.11)
     if([57,58,59,60].includes(lock))origin.x+=swing*[0,-11,-8,-16][lock-57]
     const left=ramp(0,-50,origin.x)
     origin.x*=1-left*(.19*ramp(.09,.51,t)+.31*ramp(.46,.95,t))
     origin.x-=.035*origin.x*ramp(54,181,origin.x)
     origin.y+=ramp(1788,1845,origin.y)*.8

     origin.add(offset)
     p.setXYZ(i,.001*origin.x,.001*origin.y,.001*origin.z)
     radial.copy(U).multiplyScalar(x*.52).addScaledVector(N,y)
     radial.y+=.23-.22*t
     radial.normalize()
     r.setXYZW(i,radial.x,radial.y,radial.z,.654)
     paintTail(g,i,t,x,exposure,seed,lock)
   }
 }
 gaugeLock(g,lock,first,rows,sides)
 finishSection(g,first,rows,sides)
 return true
}

// Use the original ribbon slot for two 33x8 woven sections with pointed
// ends. The orange tape on the right follows the bow spring. The other
// follows the left clumps, avoiding an unattached tip through the hair.
const ribbons=[
 [[-1,0,0],1,[-31,1775,-80,9.2,2],[-65,1770,-117,12.1,2.3],[-87,1743,-150,13.2,2.7],
   [-99,1699,-185,14,2.6],[-106,1641,-227,14.4,2.7],[-106,1602,-270,12.6,2.5],
   [-99,1585,-306,8.3,2],[-87,1581,-335,4.9,1.2],[-78,1584,-352,.12,.08]],
 [[1,0,0],1,[50,1786,-73,9.6,2],[92,1768,-117,11,2.4],[125,1724,-154,13.9,2.4],
   [151,1679,-191,13.4,2.3],[162,1635,-225,13.7,2.2],[161,1606,-261,11.6,1.9],
   [163,1588,-295,7.8,1.5],[161,1581,-331,4,1.1],[156,1584,-352,.12,.08]]
]
const pins=[[5,87,88,89,90,91],[5,81,82,83,84,85,86]]
function ribbonWeights(g,i,t,side){
 const bones=pins[side],{skinWeight:w,skinIndex:index}=g.attributes
 // The outside ribbon stops short of the simulated ponytail tip.
 // Share more of the fifth link along the return curve to retain a
 // positive fold angle when a lateral landing reverses chain velocity.
 const progress=t*(bones.length-.36)-(side===1?1.23*ramp(.39,.984,t):0)
 const j=Math.floor(progress),f=progress-j
 const a=Math.round(127.5*(1-f)**2),b=Math.round(127.5*f*f*ramp(0,.114,t))
 const pin=k=>bones[clamp(k,0,bones.length-1)]
 index.setXYZW(i,pin(j-1),pin(j),pin(j+1),0)
 w.array.set([a,255-a-b,b,0],i*4)
}
export function silkTie(g){
 const {position:p,color:c,finish}=g.attributes
 const first=57688,rows=33,sides=8
 const pos=v(),order=[]
 for(let side=0;side<2;side++){
   const guide=makeGuide(ribbons[side])
   const start=first+side*265
   for(let j=0;j<rows;j++){
     const t=j/rows
     const {origin:o,U,N,w,d}=guide(t)
     for(let k=0;k<sides;k++){
       const i=start+j*sides+k,h=tau*k/sides
       const x=Math.cos(h),y=Math.sin(h),edge=ramp(.75,1,Math.abs(x))
       pos.copy(o).addScaledVector(U,x*w).addScaledVector(N,y*d)
       p.setXYZ(i,pos.x*.001,pos.y*.001,pos.z*.001)
       c.setXYZ(i,1-.17*edge,.249+.159*t+.045*x-.103*edge,.02+.021*t)
       finish.setXYZW(i,.718,.461,.044,.41*(1-ramp(0,.17,t)))
       ribbonWeights(g,i,t,side)
       const a=i,b=start+j*sides+(k+1)%sides
       if(j===rows-1)order.push(a,b,start+264)
       else order.push(a,b,a+sides,b,b+sides,a+sides)
     }
   }
   for(let k=1;k<sides-1;k++)order.push(start,start+k+1,start+k)
   const tip=start+264
   const {origin}=guide(1)
   p.setXYZ(tip,.001*origin.x,.001*origin.y,.001*origin.z)
   c.setXYZ(tip,1,.398,.039)
   ribbonWeights(g,tip,1,side)
   finishSection(g,start,rows,sides)
   g.attributes.normal.copyAt(tip,g.attributes.normal,tip-1)
 }
 const old=g.index.array,ids=[]
 for(let i=0;i<old.length;i+=3){
   if(old[i]<first||old[i]>=first+530)ids.push(old[i],old[i+1],old[i+2])
 }
 g.setIndex(ids.concat(order))
}

export function frameHead(g,id,i,t){
 const {position:p,color:c,rootNormal:r,chart,comb}=g.attributes
 const x=1000*p.getX(i),y=1000*p.getY(i),z=1000*p.getZ(i)
 const u=Math.abs(x),sign=Math.sign(x)
 const crown=ramp(1661,1813,y),front=ramp(-20,109,z)
 const bang=id>=2&&id<11,nape=id>=11&&id<35
 const rear=ramp(35,-65,z)
 const loose=ramp(.32,.97,t)
 const height=crown*(5.8+.8*front)
 const contour=ramp(1610,1710,y)*ramp(1814,1755,y)
 let dx=x*(.031*contour+.036*crown),dy=height,dz=14.7*front+1.41*crown-15.2*crown*front
 if(id===0)dz-=9.3*gauss((y-1642)/35)*gauss(x/41)*ramp(0,-41,z)
 if(bang){
   // Sweep the upper fringe as a unit. Keep the lower edges apart above
   // each lash and preserve the two small brow openings in front view.
   const bottom=ramp(.758,.98,t),tail=ramp(.73,1,t)
   dz+=ramp(.66,.86,t)*gauss((u-37)/36)*7
   dy-=gauss((y-1716)/44)*7.3
   switch(id){
     case 2:dx+=13.7*tail-6.1*bottom;dy-=1.4*tail;dz+=7.5*loose-12.9*tail;break
     case 3:
       dx+=6.6*bottom-13*tail-2.4*ramp(.64,.89,t)
       dy-=.5*tail;dz+=7.5*loose-9.5*tail
       break
     case 4:dx+=4*(loose+tail);dy+=8*loose+2.5*tail;dz-=6.2*tail;break
     case 5:
       dx+=7*loose+4.3*tail-10.3*ramp(.55,.855,t)
       dy+=6*loose-1.5*tail;dz+=7*loose+4.7*bottom
       break
     case 6:{
       const sliver=ramp(.37,1,t)
       dx+=8.8*sliver-8*loose;dy+=38*loose-27*sliver
       dz+=11*sliver-17*loose-4.8*ramp(.26,.53,t)
       break
     }
     case 7:
       dx+=5*loose+2*tail-14.8*ramp(.62,1,t)-5.8*gauss((t-.882)/.069)
       dy+=9*loose+8.5*tail;dz+=7.5*loose-7.2*tail
       break
     case 8:
       dx+=.022*(54-x)*ramp(.52,.805,t)-3*loose-11.3*tail
       dy+=5*loose+3.5*tail;dz+=10*loose+3.4*tail
       break
     case 9:
       dx+=3.8*gauss((t-.792)/.127)-4*loose-6.48*gauss((t-.854)/.127)-5.6*gauss((t-.738)/.113)
       dx+=ramp(.863,1,t)*(.92-.13*x)
       dy+=6*loose-1.2*tail;dz-=7.2*tail
       break
     case 10:dx-=12*(loose+tail);dy+=2*loose+6.2*tail;dz+=5.6*ramp(.46,.78,t)+5.7*tail;break
   }
 }
 if(nape){
   const fade=ramp(1710,1545,y)
   dy+=fade*(7+26*rear)
   dx-=sign*fade*(5+14*rear)
   dz-=fade*rear*7
   if(id===13||id===24){dx-=sign*fade*16;dy+=fade*8}
 }
 p.setXYZ(i,.001*(x+dx),.001*(y+dy),.001*(z+dz))
 const tip=ramp(.44,.89,t)
 const reflect=ramp(.3,.94,r.getY(i))
 c.setXYZ(i,c.getX(i)*1.41+.0022,c.getY(i)*(.85+.062*reflect),
   c.getZ(i)*(1.31+.066*tip)+.017)
 comb.setW(i,comb.getW(i)*.61)
 comb.setZ(i,comb.getZ(i)*.78)
 // Keep the painted reflection in the plane of the same combed ring.
 // A high spot on each side of a softened V follows the turning fringe.
 const strand=g.attributes.fiber.getX(i),cut=1-Math.abs(strand)
 const bandY=1741+6.8*Math.sin(id*1.44)-4.1*(u/117)**2
 const jagged=5.6*Math.sin(7.5*strand+id*.99)-6.1*gauss((strand-.53)/.24)-4.4*gauss((strand+.76)/.27)
 const h=y-bandY+.79*jagged
 const light=gauss(h/9.1)*front*ramp(.085,.42,cut)
 const bark=.76+.25*gauss((strand-.25)/.54)
 const under=.89+.11*cut
 const wash=gauss((y-1746)/55)*front
 const edge=gauss((h+2)/33)
 c.setXYZ(i,(c.getX(i)*1.14+.0044)*under+.006*light,
    c.getY(i)*bark+.132*light+.011*wash,
    c.getZ(i)*(.86+.16*cut)+.179*light+.019*edge)
 if(bang){
   const softTip=ramp(.792,1,t)*ramp(1668,1652,y+dy)
   c.setXYZ(i,c.getX(i)+.022*softTip,c.getY(i)+.006*softTip,c.getZ(i)+.005*softTip)
   chart.setW(i,.406-chart.getZ(i)+h*.0115)
   comb.setW(i,.226+.093*Math.cos(id*1.72))
 }else chart.setW(i,chart.getW(i)-.033*front+(1-2*cut)*.041)
}

// The native fringe and nape caps were quantised to fractions of a mm.
// Recover the two radial components of each end ring instead of leaving
// pairs of coincident points on the cut. Preserve the centre and winding.
export function finishLock(g,start,rows,sides,id){
 const a=g.attributes.position,P=new Vector3(),u=new Vector3(),v=new Vector3(),c=new Vector3()
 const step=2*Math.PI/sides
 for(const j of [0,rows-1]){
   const k=start+j*sides
   c.set(0,0,0);u.set(0,0,0);v.set(0,0,0)
   for(let n=0;n<sides;n++){
     P.fromBufferAttribute(a,k+n)
     c.add(P);u.addScaledVector(P,Math.cos(n*step));v.addScaledVector(P,Math.sin(n*step))
   }
   c.multiplyScalar(1/sides);u.multiplyScalar(2/sides);v.multiplyScalar(2/sides)
   if(j===0&&id===4){
     const a1=k+sides
     u.set(0,0,0);v.set(0,0,0)
     for(let n=0;n<sides;n++){
       P.fromBufferAttribute(a,a1+n)
       u.addScaledVector(P,Math.cos(n*step));v.addScaledVector(P,Math.sin(n*step))
     }
     u.multiplyScalar(.67/sides);v.multiplyScalar(.67/sides)
   }
   if(u.length()<.00054)u.setLength(.00054)
   if(v.length()<.00039&&!(j===0&&id===4))v.setLength(.00039)
   for(let n=0;n<sides;n++){
     P.copy(c).addScaledVector(u,Math.cos(n*step)).addScaledVector(v,Math.sin(n*step))
     a.setXYZ(k+n,P.x,P.y,P.z)
   }
 }

 // Space rings progressively closer to the cut. Keep the geometric
 // tangent and all channels in the same parameter so the ink does not
 // slide over the reshaped tip.
 if(id===0)return
 const from=Math.floor((rows-1)*(id===2||id===4?.797:.61))
 const attr=['position','normal','color','fiber','strandAxis','rootNormal','comb','chart','uv'].map(name=>g.attributes[name]).filter(Boolean)
 const {skinIndex:idx,skinWeight:w}=g.attributes
 for(let j=from+1;j<rows-1;j++){
   const t=(j-from)/(rows-1-from)
   const progress=j+.86*(rows-1-j)*ramp(0,.91,t)
   const u=Math.floor(progress),f=progress-u
   for(let k=0;k<sides;k++){
     const i=start+j*sides+k,a=start+u*sides+k,b=a+sides
     for(const item of attr){
        const n=item.itemSize,x=item.array
        for(let l=0;l<n;l++)x[i*n+l]=lerp(x[a*n+l],x[b*n+l],f)
     }
     const influence=new Map()
     for(const h of [a,b])for(let l=0;l<4;l++){
        const id=idx.array[4*h+l],value=w.array[4*h+l]*(h===a?1-f:f)
        if(value>0)influence.set(id,(influence.get(id)||0)+value)
     }
     const sorted=[...influence.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4)
     let rest=65535
     for(let l=3;l>=0;l--){
         idx.array[4*i+l]=sorted[l]?.[0]||0
         const amount=l?Math.round(sorted[l]?.[1]||0):rest
         w.array[4*i+l]=amount;rest-=amount
     }
   }
 }
}

// Even out edge lengths at the root and at the taper. Each row keeps
// its original centre and the loop count is constant along the bundle.
export function gaugeLock(g,id,first,rows,sides){
 const p=g.attributes.position
 const ring=Array.from({length:sides},()=>v()),centre=v(),P=v()
 if(id===0){
    // The hidden scalp closure ends on three broad elliptical cuts.
    // Concentrating 52 edges on a single pole would pinch the surface.
    const end=[[42,19,-15.7],[30,15,-15.8],[20,11,-15.8]]
    for(let l=0;l<end.length;l++){
       const [wide,d,cz]=end[l]
       for(let n=0;n<sides;n++){
          const i=first+(rows-end.length+l)*sides+n
          const a=n*2*Math.PI/sides
          p.setX(i,.001*wide*Math.sin(a))
          p.setZ(i,.001*(cz+d*Math.cos(a)))
       }
    }
    return
 }

 const stretch=new Float64Array(rows)
 const dist=new Float64Array(sides+1)
 for(let pass=0;pass<4;pass++){
   for(let j=0;j<rows;j++){
     let longest=0
     const k=first+j*sides
     for(let n=0;n<sides;n++){
       const t=ring[n].fromBufferAttribute(p,k+n)
       if(j>0)longest=Math.max(longest,t.distanceTo(P.fromBufferAttribute(p,k+n-sides)))
       if(j<rows-1)longest=Math.max(longest,t.distanceTo(P.fromBufferAttribute(p,k+n+sides)))
     }
     let shortest=1
     for(let n=0;n<sides;n++){
       const d=ring[n].distanceTo(ring[(n+1)%sides])
       shortest=Math.min(shortest,d)
       dist[n+1]=d+dist[n]
     }
     const width=dist[sides]/sides
     if(pass===0&&longest>shortest*8.7){
       const a=ramp(8.7,16,longest/shortest)
       let next=1
       for(let n=1;n<sides;n++){
         const u=width*n
         while(next<sides&&dist[next]<u)next++
         const f=(u-dist[next-1])/Math.max(.0000001,dist[next]-dist[next-1])
         P.copy(ring[next-1]).lerp(ring[next%sides],f).lerp(ring[n],1-.73*a)
         p.setXYZ(k+n,P.x,P.y,P.z)
       }
     }

     stretch[j]=clamp(longest/(Math.max(shortest,width*.53)*7.6),1,1.69)
   }
   for(let j=0;j<rows;j++){
     const s=stretch[j]
     if(s<=1||pass===0)continue
     const k=first+j*sides
     centre.set(0,0,0)
     for(let n=0;n<sides;n++)centre.add(ring[n].fromBufferAttribute(p,k+n))
     centre.multiplyScalar(1/sides)
     for(let n=0;n<sides;n++){
       const v=ring[n].lerp(centre,1-s)
       p.setXYZ(k+n,v.x,v.y,v.z)
     }
   }
 }
}
