import {smoothstep as ramp} from '@arcforge2/core'
import {curves} from '@arcforge2/animation'
import {atlas,bell,patch,tone,normals,retire,V} from './couture-tools.js'

// Keep the raised zipper and facing on their original centreline. Shape
// the cloth panels either side in millimetres, including the white shell.
function jacketLayer(g,i){
  const {position:p,color:c,finish}=g.attributes
  let x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  const u=Math.abs(x),sign=Math.sign(x)
  const outer=ramp(34,76,u),facing=ramp(35,104,z)
  const white=i>=4028&&i<5810
  const low=ramp(1377,1335,y)*ramp(1251,1286,y)
  const bias=sign<0?0:3.7
  const line=1296+.55*(u-54)+bias
  const pinch=patch(u-73,y-line,25,6.5)
  const puff=patch(u-63,y-line-8.5,32,11.7)
  const shoulder=patch(u-82,y-1426-.73*(u-70),23,9.4)
  const tuck=patch(u-82,y-1409-.23*(u-76),30,6.6)
  const side=patch(z-4,y-1304-.26*z+bias,52,9.1)*outer
  const tension=outer*facing*(low*(1.76*puff-1.61*pinch)-1.26*tuck+1.31*shoulder)
  const jacketWidth=1+.031*low*outer+.072*ramp(1321,1264,y)*outer
  const edge=(1-frontBurnish(y,u))*outer
  x=x*jacketWidth-sign*(1.8*side)
  z+=tension
  const trailing=ramp(-2,-37,z)
  const rim=bell((y-1272)/7.3)
  const stitch=patch(u-83,y-1443+.62*(u-86),17,3.9)
  const gather=patch(u-57,y-1280-.18*(u-39),27,5.6)
  const edgeCast=1+.145*low*puff-.256*pinch*low-.182*tuck+.093*shoulder-.151*side-.095*stitch-.127*gather
  const warm=patch(u-53,y-1355,41,24)
  const shading=(.986+.115*warm-.137*rim-.09*trailing*low)*edgeCast
  if(white)tone(c,i,0xf6f1ff,.94,shading)
  else if(i<4028)tone(c,i,0xff8232,.955,shading)
  else tone(c,i,0xf76f28,.82,shading*.956)
  if(i<4028){
    // Anchor the underside shadow and the narrow warm bounce to the
    // tension fold, so they turn with the jacket instead of the camera.
    const wrap=ramp(48,117,z)
    const gatherLine=1307-.283*(u-53)
    const trough=ramp(1354,1335,y)*ramp(gatherLine-8,gatherLine+4,y)*wrap
    const glint=bell((y-1373)/25)*wrap
    const bounce=bell((y-1287)/14.4)*wrap
    c.setXYZ(i,c.getX(i)*(1-.271*trough+.097*bounce),
      c.getY(i)*(1-.45*trough+.485*glint+.396*bounce),
      c.getZ(i)*(1-.513*trough+.561*glint+.131*bounce))
  }
  p.setXYZ(i,x*.001,y*.001,z*.001)
  finish.setW(i,.066*edge+.12*finish.getW(i)+.11*rim)
}
function frontBurnish(y,u){return ramp(1284,1354,y)*ramp(114,64,u)}

// A narrow turned hem, with the orange lip sitting over a dark facing.
// The centre tab and garment trim still meet the main zipper head-on.
function hem(g,i){
  const {position:p,color:c,finish}=g.attributes
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const k=i<9380?Math.floor((i-8912)/52):0
  const amount=.059*ramp(.034,.077,Math.abs(x))
  p.setXYZ(i,x*(1+amount),y,z)
  if(i<9380){
    const hex=[0xf17426,0xf77e2d,0xf98031,0xff8837,0xf77525,0xe86725,0x482536,0x23233b,0x201e31][k]
    tone(c,i,hex,.986)
    finish.setW(i,.035)
  }
}

// Keep the back patch flush, with broad chamfers and just enough
// separation to read the two luminous strips on all camera orbits.
function badge(g,i,led){
  const {position:p,color:c}=g.attributes
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const taper=ramp(.027,.046,Math.abs(x))
  p.setXYZ(i,x*1.108,1.355+(y-1.36)*(led?.986:.88-.456*taper),z+.004)
  if(!led){
    const band=Math.floor((i-10603)/32)
    tone(c,i,[0x903f2b,0x222338,0x393958,0x3c4059][band],.92)
  }
}

export function fitJacket(g){
  for(let i=2172;i<6226;i++)jacketLayer(g,i)
  for(let i=8912;i<9380;i++)hem(g,i)
  for(let i=10603;i<10731;i++)badge(g,i,false)
  for(let i=8848;i<8912;i++){
    const p=g.attributes.position
    p.setX(i,p.getX(i)*.73)
    tone(g.attributes.color,i,i<8864?0x332f49:i<8880?0x666481:0x958ea8,.955)
  }
  princessSeams(g)
  normals(g,2172,6226)
  retire(g,i=>i>=6226&&i<7406||i>=9380&&i<9436)
}
export function jacketTrim(g,i,kind){
  const {position:p}=g.attributes
  if(kind==='led'&&i<40)tone(g.attributes.color,i,0xe6dcea,.985)
  if(kind==='led'&&i>=104&&i<232)badge(g,i,true)
  if(kind==='trim'&&i<128){
    const sign=i<64?-1:1
    p.setXYZ(i,sign*.0727+(p.getX(i)-sign*.068)*.50,1.2794+(p.getY(i)-1.296)*.4,
       .106+(p.getZ(i)-.117)*.43)
  }
}

// Parameterize the seam by horizontal arc length. A fixed image-space
// width would flare out when the seam rounds the side of the chest.
const facing=curves([
 [0,1267.5,70.8,102.2,16.8],[.25,1290,71.6,112.6,17.2],
 [.34,1298,74.2,113.5,17.5],[.59,1314,94.5,90.8,15.6],
 [.72,1327,104.5,69.4,14.5],[.87,1340,106.4,73.6,13.7],
 [1,1352,103.1,84.7,13.7],[1.15,1368.8,99.9,94.7,13.4],
 [1.42,1399,92,105.8,14.6],[1.55,1413,87.3,104.8,14.5],
 [1.73,1431,89.7,91.2,14.6],[1.78,1435.4,89.7,88.7,14.6],
 [1.83,1440.5,84.1,89.9,14.4],[1.97,1455.6,64.9,88.3,9.2],
 [2,1459.2,62.9,87.3,8.4]
])
function chestProfile(g,sign){
  const p=g.attributes.position,idx=g.index.array
  const tris=[]
  const points=Array.from({length:5810-2172},(_,i)=>{
    const pt=V().fromBufferAttribute(p,i+2172).multiplyScalar(1000)
    return {x:pt.x*sign,y:pt.y,z:pt.z-45}
  })
  for(let k=0;k<idx.length;k+=3){
    if(idx[k]<2172||idx[k]>=5810)continue
    const a=points[idx[k]-2172],b=points[idx[k+1]-2172],c=points[idx[k+2]-2172]
    if(Math.max(a.z,b.z,c.z)<-1||Math.max(a.x,b.x,c.x)<45)continue
    tris.push([a,b,c,Math.min(a.y,b.y,c.y),Math.max(a.y,b.y,c.y)])
  }
  return y=>{
    const slices=[]
    for(const [a,b,c,lo,hi] of tris){
      if(lo>y||hi<y)continue
      let start
      const at=(v,w)=>{
        if((v.y<=y)===(w.y<=y))return
        const f=(y-v.y)/(w.y-v.y),x=v.x+(w.x-v.x)*f,z=v.z+(w.z-v.z)*f
        if(!start)start={x,z}
        else slices.push([start.x,start.z,x-start.x,z-start.z])
      }
      at(a,b);at(b,c);at(c,a)
    }
    return theta=>{
      const s=Math.sin(theta),c=Math.cos(theta)
      let best=0
      for(const [x,z,u,v] of slices){
        const det=u*c-v*s
        if(Math.abs(det)<.0001)continue
        const t=(z*s-x*c)/det
        if(t<-.00001||t>1.00001)continue
        best=Math.max(best,(x+t*u)*s+(z+t*v)*c)
      }
      return best
    }
  }
}
function sideInsert(cut,body,sign,g){
  const slice=chestProfile(g,sign),rows=[]
  for(let t=0;t<=53;t++){
    const s=t<=27?t/27:1+(t-27)/26
    const [y,x,z,width]=facing(s)
    const theta=Math.atan2(x,z-45),radius=slice(y)
    const r=radius(theta)||Math.hypot(x,z-45)
    const step=width/r
    const points=Array.from({length:7},(_,j)=>{
      const a=theta+step*(j/6-.5)
      return {a,r:radius(a)||r}
    })
    const d=(points[6].r-points[0].r)/6
    const base=1.47+Math.max(...points.map((p,k)=>p.r-(k-3)*d))
    rows.push({y,d,base,points})
  }
  for(let pass=0;pass<3;pass++){
    const changed=rows.map(({base,d},j)=>{
      if(j===0||j===53)return [d,base]
      const a=rows[j-1],b=rows[j+1]
      const slope=.57*d+.215*(a.d+b.d)
      return [slope,Math.max(base,.45*base+.275*(a.base+b.base))]
    })
    for(let j=0;j<rows.length;j++)[rows[j].d,rows[j].base]=changed[j]
  }
  const line=(idx,u)=>{
    const {points,base,y,d}=rows[idx],k=Math.round(u*6),v=points[k]
    const r=Math.max(v.r+1.2,base+(k-3)*d)+.34*Math.sin(Math.PI*u)
    const x=sign*r*Math.sin(v.a),z=45+r*Math.cos(v.a)
    const tone=idx===0?0x31304a:idx<26?0x39395d:idx<30?0x3f3e61:0x505071
    body.vertex(cut,x,y,tone)
    cut.p[cut.p.length-3]=x*.001;cut.p[cut.p.length-1]=z*.001
  }
  cut.patch(6,27,(u,v,k)=>line(k,u),sign<0,false)
  cut.patch(6,26,(u,v,k)=>line(k+27,u),sign<0,false)
}

// The gold cord follows a continuous curve outside the new collar. Its
// spring cap and ferrule are separate, rounded cross-sections.
const cord=curves([[0,29.6,1458,110],[.17,29.1,1441,114.8],[.34,31.1,1426,124.3],
 [.55,36.2,1404,140.6],[.79,39.3,1380,157.9],[1,40.1,1365,164.68]])
function toggle(cut,sign){
  const cordPoint=t=>{
    const [x,y,z]=cord(t)
    return V(x*sign,y+(sign<0?.3:-1.5)*t,z)
  }
  cut.bone=3
  cut.patch(8,24,(u,t)=>{
    const point=cordPoint(t).add(V((u-.5)*4.1,0,1.45*Math.sin(Math.PI*u)))
    const tone=u<.25?0xab5429:u<.65?0xffbe50:u<.87?0xf69233:0xbf5922
    cut.vertex(point,tone)
  },true,false)
  const eye=cordPoint(.05)
  const eyeRows=[[4.5,-2,0x8f4326],[4.5,.5,0xa94c1e],[3.8,1,0xffbf53],[2.49,1.35,0xffda6e],[2.1,.96,0xc97224],[1.8,0,0xab5f27]]
  cut.patch(16,eyeRows.length-1,(u,t,k)=>{
    const [r,z,col]=eyeRows[k],a=u*Math.PI*2
    cut.vertex(eye.clone().add(V(Math.cos(a)*r,Math.sin(a)*r,z-Math.sin(a)*r*.27)),col,'metal')
  })
  const anchor=cordPoint(1)
  const rows=[[1,.8,0xeb962a],[.3,2.8,0xb5692c],[-1.1,3.4,0x9f5f28],
    [-2.6,3.7,0xffca4d],[-12.8,3.7,0xffaa36],[-14.4,3.1,0xd88731],[-15.3,.13,0xb76029]]
  cut.patch(16,rows.length-1,(u,v,k)=>{
    const [y,r,col]=rows[k],a=u*Math.PI*2
    const point=anchor.clone().add(V(r*Math.sin(a),y,-.24*y+r*Math.cos(a)))
    cut.vertex(point,col,'metal')
  },true)
}
export function jacketDetails(cut,g){
  const body=atlas(g,2172,5810)
  cut.bone=3
  hemDetails(cut,g)
  for(const sign of [-1,1]){
    sideInsert(cut,body,sign,g)
    toggle(cut,sign)
  }
  for(const sign of [-1,1])placketReturn(cut,body,sign)
}

// Continue the centre tape and side facings over the hem turn. Their
// per-row weights come from the ribbing to avoid a slit on deep bends.
function hemDetails(cut,g){
  const apron=atlas(g,8912,9380)
  const columns=[[-1,.05,0x292844],[-.95,1,0x292842],[-.84,1.5,0x424465],
     [-.28,1.7,0x39385b],[-.205,1.85,0x282844],[-.144,2.31,0x64637c],
     [-.062,2.9,0xd2c6cd],[0,2.18,0x6d6e86],[.062,2.9,0xe2d7db],
     [.144,2.45,0x64637c],[.205,1.88,0x282844],[.28,1.78,0x343552],
     [.84,1.64,0x434666],[.95,1,0x29263d],[1,.05,0x392939]]
  cut.patch(columns.length-1,9,(u,v,k)=>{
    const [x,r,hex]=columns[Math.round((columns.length-1)*u)]
    apron.vertex(cut,x*20.8,1259.3+17.44*v,hex,r+.21,1,Math.abs(x)<.2?'metal':'woven')
  },false,false)
  for(const sign of [-1,1]){
    cut.patch(5,9,(u,v)=>{
      apron.vertex(cut,sign*(71.2+(u-.5)*11.5),1259.35+17.39*v,0x383853,1.55)
    },sign<0,false)
  }
}
// The shoulder yoke is cut on an angle across the main chest shell.
// Walk along each existing cross-section, so the outer cut follows the
// round sleeve join without moving the shoulder or the neckline.
function princessSeams(g){
  const p=g.attributes.position
  const offset=[0,0,0,0,0,0,0,0,0,.14,.145,.19,.22,.28,.31,.48,.72,.88,1.69,1.82,2.15,2.29,1.24,.24,.04,0,0]
  for(const base of [4028,4919])for(let k=0;k<27;k++){
    if(!offset[k])continue
    const row=Array.from({length:33},(_,i)=>V().fromBufferAttribute(p,base+k*33+i))
    for(let i=0;i<15;i++){
      const t=i+offset[k]*(1-i/15)**1.88
      const a=Math.floor(t)
      const v=row[a].clone().lerp(row[a+1],t-a)
      p.setXYZ(base+k*33+i,v.x,v.y,v.z)
    }
  }
}

// Taper the navy placket under the turned orange collar. Its folded
// wings die into the seam at the zipper rather than across the throat.
function placketReturn(cut,body,sign){
  const Vline=curves([[0,1386,19.2,22.4,155.7],[.17,1394,16.45,27.8,149.9],
    [.36,1404,13.3,31.8,141.8],[.58,1416.8,12.6,34.7,129.1],
    [.78,1428.3,19.1,33.9,121.8],[1,1442,27.4,32.7,112]])
  const colours=[0x393956,0x444462,0x454666,0x4b4e73,0x4b4e73,0x3f4163,0x373955]
  cut.patch(6,16,(u,t)=>{
    const [y,a,b,z]=Vline(t),x=sign*(a+(b-a)*u)
    body.vertex(cut,x,y,colours[Math.round(6*u)],1.48)
    const k=cut.p.length-1
    const shell=cut.p[k]*1000
    const depth=shell+Math.max(0,z-shell)*(1-.62*u)
    cut.p[k]=(depth+.83)*.001
  },sign<0,false)
  const diagonal=(a,b,w,shade,metal=false)=>{
    cut.patch(3,8,(u,v)=>{
       const x=sign*(a[0]+(b[0]-a[0])*v+(u-.5)*w)
       const y=a[1]+(b[1]-a[1])*v
       body.vertex(cut,x,y,shade,metal?1.85:1.16)
    },sign<0,false)
  }
  diagonal([69.5,1435.7],[51.9,1455.1],6.21,0x84819e,true)
  diagonal([86.3,1401.1],[69.3,1436.4],1.18,0xd5cde8)
}

