import {Vector3,Color} from 'three'

// Guides are in drawing pixels. A section is [x, y, z, half width,
// outside depth, optional roll in degrees]. +Y points down on the sheet.
export const V=(...n)=>new Vector3(...n)
export const clamp=x=>Math.min(1,Math.max(0,x))
const rad=Math.PI/180
const bell=t=>Math.exp(-t*t)
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
const rgb=c=>new Color(c).toArray()
const palettes=[
  [0x201f33,0x35344f,0x494869,0x6374a2,0x7ea6e1,0xabaed0].map(rgb),
  [0x391c26,0x6b363b,0xa4564c,0xc27361,0xffac8d,0xffc2a2].map(rgb)
]
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const game=(p,w)=>[p.x,-p.y,p.z,w]
const sample=(a,b,c,d,t)=>{
 const w=t*t*(3-2*t),e=.5*t*(1-t)*(1-t),f=-.5*t*t*(1-t)
 return b.map((v,i)=>{
    const p=c[i]-v,s=v-a[i],q=d[i]-c[i]
    // Clamp changes in cross-section size. Radius never overshoots a tip.
    const tangent=(u,v)=>u*v<=0?0:2*u*v/(u+v)
    const curved=i===3||i===4
    return v+w*p+e*(curved?2*tangent(s,p):s+p)+f*(curved?2*tangent(p,q):p+q)
 })
}

// Uniform knots retain all authored rings, including shoulder and tip.
// The same sequence drives the coarse cage and every render resolution.
export function refine(guide,steps,taper=0){
 const rows=guide.map(a=>a.concat(Array(Math.max(0,6-a.length)).fill(0)))
 if(!taper&&steps===1)return rows
 if(taper){
   const p=rows.at(-1)
   p[3]=Math.max(taper,p[3]);p[4]=Math.max(.92*taper,p[4])
 }
 let out=[]
 for(let i=0;i<rows.length-1;i++){
   const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(i+2,rows.length-1)]
   if(taper&&i===rows.length-2){
      // Add support cuts close to the point instead of pinching an
      // entire long blade into a fraction of a pixel at its last ring.
      const span=Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2])
      const count=Math.max(steps,Math.ceil(Math.log2(span/(taper*1.72))))
      for(let j=0;j<count;j++){
         const t=1-(1-j/count)**1.43
         out.push(j?sample(a,b,c,d,t):b)
      }
   }else{
      const long=Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2])
      const extra=taper&&long>13*Math.max(.1,Math.min(b[4],c[4]))
      const m=extra?Math.max(steps,Math.ceil(long/13)):steps
      for(let j=0;j<m;j++)out.push(j?sample(a,b,c,d,j/m):b)
   }
 }
 out.push(rows.at(-1))
 return out
}

// One radial fan of quads at each end. The coarse octagonal profile has
// a regular four-valence centre, and can go straight into subdivision.
export function sew(b,starts,n,center0,center1,reverse=false){
 const q=reverse?(a,c,d,e)=>b.q(a,e,d,c):(a,c,d,e)=>b.q(a,c,d,e)
 for(let j=1;j<starts.length;j++){
   const l=starts[j-1],r=starts[j]
   for(let k=0;k<n;k++){
     const i=(k+1)%n
     q(l+k,l+i,r+i,r+k)
   }
 }
 const a=starts[0],z=starts.at(-1)
 for(let k=0;k<n;k+=2){
   q(center0,a+(k+2)%n,a+k+1,a+k)
   q(center1,z+k,z+k+1,z+(k+2)%n)
 }
}

const sideBasis=a=>V(Math.cos(a*rad),0,-Math.sin(a*rad))
function frames(rows,azimuth){
 const points=rows.map(o=>V(...o.slice(0,3)))
 const stations=[],width=sideBasis(azimuth)
 let u
 for(let j=0;j<rows.length;j++){
   const point=points[j]
   let prev=points[j-1],next=points[j+1]
   const t=V()
   if(prev)t.add(point.clone().sub(prev).normalize())
   if(next)t.add(next.clone().sub(point).normalize())
   t.normalize()
   const target=width.clone().addScaledVector(t,-t.dot(width))
   if(!j){
     if(target.lengthSq()<.01)target.copy(V(0,1,0)).cross(t)
     u=target.normalize()
   }else{
     // Rotation-minimising transport around curved and returning tips.
     const a=stations[j-1].t,bisector=t.clone().add(a)
     u.addScaledVector(bisector,-u.dot(t)/Math.max(1e-6,1+a.dot(t))).normalize()
     const wt=target.lengthSq()
     if(wt>.1){
       target.normalize()
       if(target.dot(u)<0)target.negate()
       u.lerp(target,.27*wt).normalize()
     }
   }
   const vec=u.clone().applyAxisAngle(t,rad*rows[j][5])
   const n=V().crossVectors(vec,t).normalize()
   stations.push({t,point,u:vec,n})
 }
 return stations
}

// Both drawings use a three-quarter mass at the part: the long side
// is fuller. Apply the same crown profile to guides and render meshes.
function silhouette(p,F,name){
 if(F){
   if(name==='Part.Lift')return
   const right=smooth((p.x-8)/28),above=1-smooth((p.y-53)/34)
   p.x-=10.3*right*above
   p.x-=3.9*smooth((Math.abs(p.x)-42)/28)*smooth((p.y-60)/34)
   p.z-=9.2*smooth((p.z-34)/26)*(1-smooth((p.y-43)/35))
   p.z+=4.8*smooth((-p.z-23)/21)*bell((p.y-57)/26)
   p.y+=1.5*(1-smooth((p.y-33)/28))
 }else{
   if(name.startsWith('Cowlick.'))return
   const top=1-smooth((p.y-33)/28)
   const nape=smooth((p.y-89)/30)*(1-smooth((p.y-123)/15))
   p.z+=7.6*nape*smooth((-p.z-8)/14)+3.2*smooth((-p.z-18)/16)*bell((p.y-69)/32)
   p.z-=8.9*smooth((p.z-31)/28)*top
   p.x*=(1-top*(p.x>0?.139:.097))
   if(p.x>33)p.x-=3.2*smooth((p.x-33)/18)*bell((p.y-64)/25)
   p.y+=(name==='Crown.Shell'?1.2:4.1)*top
 }
}

// Colour is linear throughout. Broad lit fields model the copper / ink
// base. A broken band follows the turn of each lobe over the forehead.
function tint(F,p,n,lateral,face,t,level,id){
 const [shadow,dusk,body,lit,rim,silk]=palettes[+F]
 const left=clamp(.45-p.x/(F?135:110))
 const up=clamp(((F?126:106)-p.y)/(F?86:73))
 const surface=clamp(.46+.46*face-.09*lateral*lateral)
 const crest=bell((lateral+.29-.21*Math.sin(7*t+id*.74))/.13)
 const shine=bell((lateral-.48-.14*Math.sin(5*t+id*.52))/.094)
 const strand=.071*Math.cos(9*lateral+.7*id+5*t)+.079*crest+.034*shine
 const root=smooth(t/.18)
 const volume=level*(.52+.49*surface+strand)*(.79+.21*root)
 const bounce=(.058+.078*left)*smooth((t-.66)/.3)
 const value=clamp(volume*(.78+.12*left+.18*up)+bounce-.038)
 let c=value<.52?lerp(shadow,dusk,smooth(value/.52)):lerp(dusk,body,smooth((value-.52)/.46))
 const glow=clamp(up*.19+left*.14+.32*crest+.17*shine-.12)
 c=lerp(c,lit,glow*clamp((level-.48)*1.94)*surface)
 const Y=F?76:65
 const turn=clamp(Math.abs(p.x)/(F?69:51))
 const profile=(F?11.6:16)*turn*turn
 const slope=(F?2.8:3.5)*Math.sin(id*2.37+1.94*lateral)
 const split=(F?4.8:5.4)*bell((lateral-.35)/.21)+3.91*bell((lateral+.63)/.22)
 const y=Y-profile+slope-split+1.3*Math.sin(id*1.97+p.z*.19)
 const window=1-smooth((Math.abs(p.y-y)-1.46)/2.34)+.115*bell((p.y-y+2)/7)
 const cut=clamp(1.6*(1-Math.abs(lateral)))*clamp(face*2.7)
 const glint=window*cut*clamp((level-.63)*2.7)*(.53+.43*left+.19*crest)
 c=lerp(c,rim,clamp(glint))
 const line=bell((lateral+.72)/.13)*bell((p.y-y+5)/24)
 c=lerp(c,silk,line*clamp(level-.52)*(.14+.2*left)*surface)
 const side=smooth((Math.abs(p.x)-(F?37:24))/(F?26:18))
 const back=smooth((-p.z-4)/25)
 const seam=.51+.49*smooth((1-Math.abs(lateral))/.19)
 const r=F?.926+side*.54:.802+side*.18+back*.156
 const g=F?.624+side*.321:.521+side*.178+back*.093
 const b=F?.626+side*.26:.554+side*.149+back*.099
 const pigment=(.49+.51*root)*seam
 return [c[0]*r*pigment,c[1]*g*pigment,c[2]*b*pigment]
}
function influence(bone,amplitude,t){
 if(!bone||bone==='head'||!amplitude)return 'head'
 const a=amplitude*smooth((t-.16)/.84)
 return a<=.00001?'head':{head:1-a,[bone]:a}
}

export function bundle(kit){
 let id=0
 // Profiles are closed and slightly flatter on the inside, with broad,
 // crescent-shaped outside arcs. Azimuth zero faces the front camera.
 return (name,azimuth,guide,level=1,bone='head',motion=0,thin=false)=>{
   const {F,cage,size}=kit
   const n=cage?8:thin?size(8,8,6):size(12,8,6)
   const steps=cage?1:thin?size(4,2,1):size(5,2,1)
   const b=kit.part(name,'hair')
   const rows=refine(guide,steps,cage?.49:size(.27,.36,.49))
   const frames0=frames(rows,azimuth),starts=[]
   const seed=++id
   const emit=(p,f,t,x,y,cap=false)=>{
     silhouette(p,F,name)
     const c=tint(F,p,f.n,x,y,t,level,seed)
     return b.v(p.x,p.y,p.z,c,influence(bone,motion,t),{
       uv:[.5+.5*x,t],fiber:[x,t,seed/96,0],strandAxis:game(f.t,0),
       rootNormal:game(f.n,.61),comb:[.012,.001,.048,.27],edge:thin?.72:1
     })
   }
   for(let j=0;j<rows.length;j++){
      const [,,,w,d]=rows[j],f=frames0[j],t=j/(rows.length-1)
      for(let k=0;k<n;k++){
        const a=2*Math.PI*k/n,x=Math.cos(a),y=Math.sin(a)
        const offset=d*(y<0?.72*y:y*(1-.095*x*x))
        const p=f.point.clone().addScaledVector(f.u,x*w).addScaledVector(f.n,offset)
        const index=emit(p,f,t,x,y)
        if(k===0)starts.push(index)
      }
   }
   const pole=(k,end)=>{
      const f=frames0[k]
      const d=Math.min(rows[k][3],rows[k][4])*(end?.45:-.31)
      const p=f.point.clone().addScaledVector(f.t,d)
      return emit(p,f,+end,0,.62,true)
   }
   sew(b,starts,n,pole(0,false),pole(rows.length-1,true))
 }
}

// A closed asymmetrical support volume under the part and the nape.
// Rows are [height, half-width, rear, front, lateral centre].
export function crown(kit,guide){
 const {F,cage,size}=kit
 const b=kit.part('Crown.Shell','hair'),starts=[]
 const rows=refine(guide,cage?1:size(2,1,1))
 const n=cage?16:size(36,24,16)
 function add(row,j,a,cap=0){
   const [y,w,back,front,dx]=row
   const x=dx+(cap?0:w*Math.sin(a)),z=(back+front)/2+(cap?0:(front-back)/2*Math.cos(a))
   const v=V(x,y+cap,z),t=j/(rows.length-1)
   const N=V(Math.sin(a),-Math.cos(t*Math.PI),Math.cos(a)).normalize()
   const c=lerp(palettes[+F][0],palettes[+F][1],.34+.61*(1-t))
   silhouette(v,F,'Crown.Shell')
   return b.v(v.x,v.y,v.z,c,'head',{uv:[a/(2*Math.PI),t],strandAxis:[0,-1,0,0],rootNormal:game(N,.85),fiber:[0,t,0,0],edge:1})
 }
 for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
   const k=add(rows[j],j,Math.PI*2*i/n)
   if(i===0)starts.push(k)
 }
 sew(b,starts,n,add(rows[0],0,0,-.25),add(rows.at(-1),rows.length-1,0,.2),true)
}
