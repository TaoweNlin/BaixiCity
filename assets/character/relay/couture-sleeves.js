import {curves} from '@arcforge2/animation'
import {bell,patch,tone,normals,V} from './couture-tools.js'
import {smoothstep as ramp,lerp} from '@arcforge2/core'

// 44 vertices round each sleeve. Bands use duplicate rings to isolate
// colour boundaries. Evaluate both copies in the same pattern space.
function level(r){
  if(r<=14)return r
  if(r<19)return r-1
  if(r<39)return r-4
  if(r<50)return r-5
  if(r<52)return r-6
  return r-7
}
const TAU=Math.PI*2
const wrap=t=>t-44*Math.round(t/44)

// A ridge, a narrower valley and its reflected fill. Limit the effect
// to the side under tension, with the other side free to billow.
function folds(t,k,side){
  const right=side<0
  const a=k*TAU/44
  const outer=Math.sin(a),front=Math.cos(a)
  let lift=0,light=1
  const fold=(line,w,around,span,depth)=>{
    const delta=(t-line)/w
    const proximity=bell(wrap(k-around)/span)
    const trough=bell(delta)*proximity
    const ridge=bell((delta-1.24)/1.19)*proximity
    lift+=depth*(.42*ridge-trough)
    light+=depth*(.042*ridge-.089*trough)
  }
  if(t<16){
    fold(7.3+3.38*outer,1.62,-5,3.7,1.36)
    fold(11.2-3.7*front,1.38,17,4.1,1.28)
    lift-=1.8*bell((t-1.33)/2.5)
  }else if(t<45){
    const lag=right?-.8:.68
    fold(24.2+lag+2.63*outer,1.39,-3,6.4,2.85)
    fold(30.5-lag+2.24*front,1.57,10.5,5.7,2.92)
    fold(32.4+lag-3.15*outer,1.34,1.1,7,4.63)
    fold(33.8+lag+2.69*outer,1.42,23,7.54,4.18)
    fold(36.7+lag-1.71*front,1.92,-8.3,5.06,2.86)
    lift+=2.8*bell((t-30)/4.25)*Math.sin(a*3+.4*side)
  }else{
    const cuff=ramp(66.97,61,t)
    const lag=right?-.9:.74
    fold(49.5+lag+2.3*outer,1.70,1.2,7.61,3.37)
    fold(54.7-lag-2.71*outer,1.58,2.4,9.26,4.12)
    fold(56.6+lag-3.2*front,1.61,19.7,6.66,4.34)
    fold(60.3-2.27*outer,1.48,-2.8,7.34,3.71)
    fold(62.6+.91*Math.cos(a*4+lag),1.59,17,8.6,3.16)
    const pleat=bell((t-64.5)/3.4)*Math.cos(6*a+.59*side+(t-65)*.32)
    const swell=bell((t-61)/4.5)*Math.cos(3*a-.47*side)
    fold(56+lag+3.1*front,1.65,10.6,5.69,3.71)
    lift=(lift+2.4*pleat+1.79*swell)*cuff
    light+=.099*pleat+.036*swell
  }
  return [lift,light]
}

function sleeve(g,start,side){
  const {position:p,color:c,finish}=g.attributes
  const centre=V(),offset=V()
  for(let row=0;row<75;row++){
    const t=level(row),index=start+row*44
    centre.set(0,0,0)
    for(let i=index;i<index+44;i++)centre.add(offset.fromBufferAttribute(p,i))
    centre.multiplyScalar(1000/44)
    const inward=3.3*ramp(8,16,t)+7.4*bell((t-24.3)/6.2)
       +2.3*bell((t-43)/6.55)
    const centreX=centre.x-side*inward*ramp(65,52,t)
    const compress=1-.033*bell((t-34.5)/9.4)-.076*bell((t-45.3)/7)
        -.043*bell((t-58.6)/6.21)
    for(let k=0;k<44;k++){
      const i=index+k,a=k*TAU/44,front=Math.cos(a),outer=Math.sin(a)
      offset.fromBufferAttribute(p,i).multiplyScalar(1000).sub(centre)
      const [lift,light]=folds(t,k,side)
      const flare=Math.max(.8,1+lift/Math.max(22,offset.length()))
      const end=1-ramp(26,41,t)
      const elbow=ramp(21,34,t)*ramp(50,34,t)*ramp(.05,.96,outer)
      const tuck=7.9*bell((t-32.8)/4.13)*ramp(-.28,-1,outer)
      const chevron=19.2-1.37*side+9.7*Math.abs(front)
      const low=2.67*bell((t-62)/4.7)
      const x=centreX+offset.x*compress*flare+side*tuck
      const tape=1.13*bell((t-44)/1.02)-1.21*bell((t-45.4)/1.12)
      const y=centre.y+offset.y*compress*flare-elbow*chevron-2.1*ramp(8,16,t)*end+low+tape
      const z=centre.z+offset.z*(1-.028*bell((t-49)/6.7))*flare
      p.setXYZ(i,x*.001,y*.001,z*.001)
      if(t>46)shapeCuff(p,i,side,false)
      const contrast=light*(1-.126*bell((t-66)/1.55)-.087*bell((t-44.9)/1.15))
      const cap=1-.064*bell((t-14.5)/2.2)
      if(row<15){
        const penumbra=1-.17*ramp(-.39,-.91,outer)*ramp(3,13,t)
        tone(c,i,0xf4f1ff,.89,contrast*cap*penumbra)
      }else if(row<19){
        tone(c,i,0x363752,.94)
      }else if(row<21||row===50||row===51){
        tone(c,i,0xff9439,1)
      }else if(row<39&&side<0){
        const hot=bell((t-23.37)/4.34)*bell(wrap(k-3)/7.59)
        tone(c,i,0xff8938,.95,contrast*(.977+.156*hot-.14*bell((t-17.56)/1.28)))
      }else{
        const shade=1+.04*front-.108*bell((t-36)/12)
        tone(c,i,row<39?0x3d3f66:0x45486f,.79,contrast*shade)
      }
      finish.setX(i,.742)
      const aoc=.19*bell((t-10)/3)*bell(wrap(k-8)/4)+.216*bell((t-67)/2.1)
      finish.setW(i,.64*finish.getW(i)*ramp(3,24,t)+aoc)
    }
  }
  elbowPanel(p,start,side)
  const samples=taperPanel(g,start,side)
  relaxCuff(g,start)
  elbowSupport(g,start,side)
  normals(g,start,start+3300)
  seamNormals(g,start,samples)
}

// A softer enamel badge, with the original raised outer rim and split
// yellow dial. Scale around the disc itself so the sleeve remains fitted.
function badge(g,start,side){
  const {position:p,color:c}=g.attributes
  const origin=V(),v=V()
  for(let i=start;i<start+160;i++)origin.add(v.fromBufferAttribute(p,i))
  origin.multiplyScalar(1/160)
  const axis=V(-side*.438,.899,-.015).normalize()
  const centre=V(side*.123,1.398,.005)
  for(let n=0;n<928;n++){
    const i=start+n
    v.fromBufferAttribute(p,i).sub(origin).multiplyScalar(1.087).add(origin)
    v.sub(centre).applyAxisAngle(axis,-side*.285).add(centre)
    p.setXYZ(i,v.x+side*.00211,v.y-.0017,v.z+.0015)
    const hex=n<160?0x31334c:n<320?0x515170:n<480?0xffdf76:n<640?0xc48540:n<800?0xffde72:0xe69b3d
    tone(c,i,hex,.93)
  }
}

function cuff(g,start,side){
  const {color:c,finish}=g.attributes
  for(let n=0;n<1472;n++){
    const i=start+n
    shapeCuff(g.attributes.position,i,side,n>=1152&&n<1344)
    const hex=n<432?0x22223a:n<608?0x2d2b44:n<832?0x333950:n<896?0x272643:n<992?0x31344a:n<1152?0x1b1e33:n<1344?0x182039:0xff8836
    tone(c,i,hex,.91)
    if(n>=608&&n<1344)finish.setXYZ(i,.12,.47,.38)
  }
}
export function fitSleeves(g){
  for(let b=0;b<2;b++){
    const start=10731+b*5700,side=b?1:-1
    sleeve(g,start,side)
    badge(g,start+3300,side)
    cuff(g,start+4228,side)
  }
}

const forearm=[-1,1].map(side=>({
  axis:V(-side*137.2,214.2,-16.9).normalize(),
  wrist:V(side*368.9,988.3,24.3),delta:V()
}))

function shapeCuff(p,i,side,panel){
  const {axis,wrist,delta}=forearm[side>0?1:0]
  delta.fromBufferAttribute(p,i).multiplyScalar(1000).sub(wrist)
  const t=delta.dot(axis),weight=ramp(0,29,t)*ramp(212,117,t)
  const radius=1-weight*(.054+.073*bell((t-70)/21)+.026*bell((t-108)/22))
  const advance=weight*(3.5+10.1*ramp(49,108,t))
  delta.addScaledVector(axis,-t).multiplyScalar(radius)
  if(panel)delta.applyAxisAngle(axis,side*.12)
  delta.addScaledVector(axis,t+advance).add(wrist)
  p.setXYZ(i,delta.x*.001,delta.y*.001,delta.z*.001)
}
export function fitSleeveLamps(g,i){
  if(i>=232&&i<616){
    const side=i<424?-1:1,p=g.attributes.position
    shapeCuff(p,i,side,true)
    const {axis,wrist,delta}=forearm[side>0?1:0]
    delta.fromBufferAttribute(p,i).multiplyScalar(1000).sub(wrist)
    const t=delta.dot(axis)
    delta.addScaledVector(axis,-t).multiplyScalar(1.017).addScaledVector(axis,t-.135).add(wrist)
    p.setXYZ(i,delta.x*.001,delta.y*.001,delta.z*.001)
  }
}

// The old diagonal patch stacked ten tightly packed rings on the inner
// elbow. Space them along the sleeve rather than along world height, so
// that a lifted forearm cannot turn a textile row back through its neighbour.
function elbowPanel(p,start,side){
  const axis=V(side*.486,-.873,.035).normalize(),hinge=V(side*231.7,1202.5,7.4)
  const station=Array.from({length:75},(_,j)=>level(j))
  const index=Array.from({length:68},(_,level)=>station.indexOf(level))
  const rows=index.map(r=>Array.from({length:44},(_,k)=>V().fromBufferAttribute(p,start+r*44+k)
    .multiplyScalar(1000).sub(hinge)))
  for(let k=0;k<44;k++){
    const a=k*TAU/44,outer=Math.sin(a)
    const arrow=Math.max(0,1-Math.abs(wrap(k-8.52))/8.86)
    const begin=rows[24][k].dot(axis),end=rows[53][k].dot(axis)
    const tip=-15.2-19.4*arrow+1.5*Math.cos(a)
    const band=16.5-3.1*ramp(-.14,-.98,outer)-7.43*ramp(.01,.92,outer)**1.71
    const at=t=>t<34?lerp(begin,tip,(t-24)/10)
      :t<44?lerp(tip,band,(t-34)/10)
      :t===44?band:lerp(band+6.45,end,(t-45)/8)
    for(let row=0;row<75;row++){
      const t=station[row]
      if(t<=24||t>=53)continue
      const pt=rows[t][k].clone()
      const on=ramp(24,32,t)*ramp(53,46,t)
      const nearby=rows[t-1][k].clone().add(rows[t+1][k]).multiplyScalar(.5)
      pt.lerp(nearby,.51*on)
      const next=rows[t][(k+1)%44].clone().add(rows[t][(k+43)%44]).multiplyScalar(.5)
      pt.lerp(next,.381*on)
      pt.addScaledVector(axis,on*(at(t)-pt.dot(axis))).add(hinge)
      p.setXYZ(start+row*44+k,pt.x*.001,pt.y*.001,pt.z*.001)
    }
  }
}
// The two duplicate seams follow a single family of longitudinal curves.
// Re-sample both positions and binding along the cloth under the forearm.
function taperPanel(g,start,side){
  const {position:p,color:c,skinIndex:j,skinWeight:w,finish}=g.attributes
  const samples=Array.from({length:68},(_,i)=>new Float64Array(44).fill(i))
  const row=Array.from({length:68},(_,t)=>{
    let i=0
    while(level(i)!==t)i++
    return start+44*i
  })
  const rings=row.map(r=>Array.from({length:44},(_,k)=>{
    const i=r+k
    return {v:V().fromBufferAttribute(p,i).multiplyScalar(1000),
      bone:Array.from({length:4},(_,s)=>[j.getComponent(i,s),w.array[4*i+s]])}
  }))
  // Relax the sleeve before drawing the diagonal trim. Moving a colour
  // boundary across a sharp knuckle must not create a second silhouette.
  for(let pass=0;pass<12;pass++){
    const targets=[]
    for(let t=19;t<65;t++)for(let k=0;k<44;k++){
      const v=rings[t][k].v
      const a=rings[t-1][k].v,b=rings[t+1][k].v
      const c=rings[t][(k+43)%44].v,d=rings[t][(k+1)%44].v
      const w=.69*ramp(19,27,t)*ramp(65,58,t)
      const toward=a.clone().lerp(b,.5).lerp(c.clone().lerp(d,.5),.153)
      targets.push([v,v.clone().lerp(toward,w)])
    }
    for(const [v,t] of targets)v.copy(t)
  }
  const centres=rings.map(vs=>vs.reduce((s,v)=>s.add(v.v),V()).multiplyScalar(1/44))
  const bright=side<0
  const chevron=curves([[0,38.9],[2,42.7],[4.9,44.66],[6,44.2],[9.83,32.45],[11.72,34.65],
    [14.1,39.04],[18.3,44.2],[23,44.27],[33,46.7],[37,45.3],[38,44.2],[40,38.32],[42,34.1],[44,38.9]])
  const interp=(t,x,z,u,v)=>lerp(u,v,(t-x)/(z-x))
  for(let k=0;k<44;k++){
    const a=TAU*k/44,outer=Math.sin(a),front=Math.cos(a)
    const inside=ramp(.45,-.94,outer)
    const cap=13.58+1.39*inside+.49*front
    const stripe=47.43+1.47*inside-1.3*outer-1.019*front-2.79*bell(wrap(k-11)/4.5)
    const tip=Math.min(stripe-1.97,chevron(k)[0])
    const along=t=>t<10?t:t<14?interp(t,10,14,10,cap):t<=17?interp(t,14,17,cap,cap+3.77):
        t<=34?interp(t,17,34,cap+3.77,tip):
        t<=44?interp(t,34,44,tip,stripe):t===45?stripe+1.72:
        t<=64?interp(t,45,64,stripe+1.86,64):t
    for(let ri=0;ri<75;ri++){
      const t=level(ri),i=start+44*ri+k
      if(t<10||t>=67)continue
      const s=along(t),r0=Math.floor(s),u=s-r0
      samples[t][k]=s
      const x=rings[r0][k],b=rings[r0+1][k]
      const point=x.v.clone().lerp(b.v,u)
      const centre=centres[r0].clone().lerp(centres[r0+1],u)
      const prev=rings[r0][(k+43)%44].v.clone().lerp(rings[r0+1][(k+43)%44].v,u)
      const next=rings[r0][(k+1)%44].v.clone().lerp(rings[r0+1][(k+1)%44].v,u)
      const gather=bell((s-55)/6.1),tuck=bell((s-43)/3.5),bulk=bell((s-35)/4.42)
      const f=.88*ramp(31,48,s)*ramp(66,55,s)
      point.lerp(prev.add(next).multiplyScalar(.5),f*.53)
      const pleat=bell((s-57.6)/4.3)*Math.sin(3*a-.658*(s-58)+.81*side)
      const trough=bell((s-62.7)/3.64)*Math.sin(6*a+.68*side+.286*(s-64))
      const insideBend=bell((s-40.6)/5.41)*bell(wrap(k-32)/8.8)
      const puff=1+.057*gather+.065*tuck+.078*bulk+.025*pleat+.021*trough-.059*insideBend
      point.sub(centre).multiplyScalar(puff).add(centre)
      point.x+=side*(5.56*bell((s-57.5)/6.27)-5.14*bell((s-46.8)/4.1)+7.48*bulk
         +1.52*tuck+5.84*bell((s-21)/5.7)-5.3*bell((s-63.6)/2.6))
      point.y-=3.12*bell((s-57.6)/7.08)
      point.z+=10.2*bell((s-40)/11.3)*ramp(14,24,s)*ramp(62,53,s)
      const y=point.y
      const outside=5.37*bell((y-1280)/61)+1.11*bell((y-1198)/21)
         +10.44*bell((y-1148)/42)-4.64*bell((y-1096)/16)+3.8*bell((y-1127)/16)-3.5*bell((y-1151)/9.4)
      const inside=-7.1*bell((y-1280)/41)+8.18*bell((y-1223)/22)-11.2*bell((y-1188)/16)
         +8.5*bell((y-1134)/27)-3.48*bell((y-1080)/11)
      const correction=lerp(inside,outside,ramp(-.8,.74,outer))
      point.x+=side*correction*ramp(66,59,s)*ramp(14,23,s)
      p.setXYZ(i,point.x*.001,point.y*.001,point.z*.001)
      const weights=new Map()
      for(const [v,factor] of [[x,1-u],[b,u]])for(const [b,vw] of v.bone)
        if(vw>0)weights.set(b,(weights.get(b)||0)+factor*vw)
      const entries=[...weights].sort((a,b)=>b[1]-a[1])
      let left=255
      for(let n=3;n>=0;n--){
        j.setComponent(i,n,entries[n]?.[0]||0)
        const weight=n===0?left:Math.min(left,Math.round(entries[n]?.[1]||0))
        w.array[i*4+n]=weight;left-=weight
      }
      if(ri<22)continue
      const tape=ri===50||ri===51
      const base=bright&&ri<39?0xff8833:bright?0x45456e:0x403e68
      const [,light]=folds(s,k,side)
      const warm=bell((s-24)/5.9)*bell(wrap(k-.5)/5.8)
      const shade=(.987+.035*front+.143*warm-.061*bulk+.041*gather+.105*pleat+.042*trough-.133*insideBend)*light
      const foldShade=creaseLight(s,k,bright)
      tone(c,i,tape?0xff9c3e:base,1,tape?1:(.31*shade+.69*foldShade))
      finish.setW(i,.104*bell((s-66.3)/1.2)+.105*bell((s-44.9)/6.3))
    }
  }
  return samples
}
// Smooth only the cloth grain. The painted break, epaulette and wrist
// hardware keep their deliberately sharp material boundaries.
function seamNormals(g,start,samples){
  const n=g.attributes.normal
  const row=Array.from({length:68},()=>[])
  for(let i=0;i<75;i++)row[level(i)].push(i*44+start)
  const cells=row.map(q=>Array.from({length:44},(_,k)=>
     q.reduce((s,i)=>s.add(V().fromBufferAttribute(n,i+k)),V()).normalize()))
  const p=g.attributes.position
  const sample=(k,t)=>{
    let hi=1
    while(hi<67&&samples[hi][k]<t)hi++
    const lo=hi-1,u=(t-samples[lo][k])/(samples[hi][k]-samples[lo][k])
    return V().fromBufferAttribute(p,row[lo][0]+k).lerp(V().fromBufferAttribute(p,row[hi][0]+k),u)
  }
  for(let t=16;t<65;t++)for(let k=0;k<44;k++){
    const at=samples[t][k],v=cells[t][k]
    const around=sample((k+1)%44,at).sub(sample((k+43)%44,at))
    const length=sample(k,at+2).sub(sample(k,at-2))
    const normal=around.cross(length).normalize()
    if(normal.dot(v)<0)normal.negate()
    v.lerp(normal,.914).normalize()
  }
  for(let it=0;it<4;it++){
    const updates=[]
    for(let t=2;t<67;t++)for(let k=0;k<44;k++){
      const v=cells[t][k],u=cells[t-1][k].clone().add(cells[t+1][k])
      u.add(cells[t][(k+1)%44]).add(cells[t][(k+43)%44]).normalize()
      updates.push([v,v.clone().lerp(u,.694).normalize()])
    }
    for(const [v,to] of updates)v.copy(to)
  }
  for(let t=1;t<67;t++)for(let k=0;k<44;k++){
    const v=cells[t][k]
    for(const i of row[t])n.setXYZ(i+k,v.x,v.y,v.z)
  }
}

// Follow the guide halfway between arm and forearm on the inside of
// the bend. The quadratic partition leaves a small positive clearance
// between the two folded surfaces even in a fully raised drinking hand.
function elbowSupport(g,start,side){
  const {position:p,skinWeight:w,skinIndex:j}=g.attributes
  const upper=side<0?6:14,guide=side<0?13:21
  const roll=side<0?[7,65,66,25]:[15,67,68,45]
  const hinge=V(side*231.7,1202.5,7.4)
  const axis=V(side*.486,-.873,.035)
  const v=V()
  for(let i=start;i<start+3300;i++){
    v.fromBufferAttribute(p,i).multiplyScalar(1000).sub(hinge)
    const d=v.dot(axis)
    const effect=ramp(-174,-143,d)*ramp(146,125,d)
    if(effect<.0001)continue
    let volume=0,fore=0,twist=0
    for(let k=0;k<4;k++){
      const bone=j.getComponent(i,k),weight=w.getComponent(i,k)
      const id=roll.indexOf(bone)
      if(id>=0){fore+=weight;twist+=id*weight}
      if(bone===guide)volume+=weight
    }
    const s=Math.max(0,Math.min(1,(d+170)/320))
    const middle=lerp(volume,2*s*(1-s),effect)
    const distal=lerp(fore,s*s,effect)
    const phase=Math.min(2.999999,twist/Math.max(.0001,fore))
    const r=Math.floor(phase),fraction=phase-r
    j.setXYZW(i,upper,guide,roll[r],roll[r+1])
    const weights=[1-middle-distal,middle,distal*(1-fraction),distal*fraction]
    let sum=0,best=0
    for(let k=0;k<4;k++){
      const value=Math.max(0,Math.round(255*weights[k]))
      if(value>w.array[4*i+best])best=k
      w.array[4*i+k]=value;sum+=value
    }
    w.array[4*i+best]+=255-sum
  }
}
// Broad valleys carry reflected colour on the lower side of each fold.
// The angular falloff avoids a repeated horizontal stripe around the arm.
function creaseLight(s,k,bright){
  const a=k*TAU/44
  const q=Math.sin(a),c=Math.cos(a)
  const crease=(centre,width,pivot,spread,amount)=>{
    const t=(s-centre)/width
    const light=.55*bell((t-.99)/1.26)-bell(t)
    return amount*light*bell(wrap(k-pivot)/spread)
  }
  const high=crease(24.3+2.7*q,2.55,-4,4.7,.196)
       +crease(30.6-.46*wrap(k+4.9),1.91,-4.9,5.17,.251)
       +crease(33.5+3.51*q,2.13,4.68,7.21,.286)
       +crease(39-4.25*c,2.47,17.44,7.8,.264)
  const lower=crease(52.6+3.19*q,1.83,2.89,8.48,.343)
       +crease(58.85-3.13*q,2.09,-3.89,8.16,.418)
       +crease(60.73+2.69*c,1.98,12.3,6.46,.337)
       +crease(56.35-3.22*q,2.29,23,7.67,.377)
  return (bright&&s<35?1.142:1.102)+high+lower-.187*bell((s-64.5)/1.98)
}

// Round the return into the cuff while the stripe and cuff edge stay fixed.
function relaxCuff(g,start){
  const p=g.attributes.position
  const at=(r,k)=>V().fromBufferAttribute(p,start+r*44+k)
  for(let pass=0;pass<7;pass++){
    const changed=[]
    for(let r=55;r<72;r++)for(let k=0;k<44;k++){
      const a=at(r,k),b=at(r+1,k),c=at(r-1,k)
      const amount=.57*ramp(55,60,r)*ramp(72,68,r)
      const u=at(r,(k+1)%44).add(at(r,(k+43)%44)).multiplyScalar(.5)
      const target=b.add(c).multiplyScalar(.5).lerp(u,.15)
      changed.push([start+r*44+k,a.lerp(target,amount)])
    }
    for(const [i,a] of changed)p.setXYZ(i,a.x,a.y,a.z)
  }
}
