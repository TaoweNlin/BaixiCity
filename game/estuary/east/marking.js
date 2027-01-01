// Thin indexed decals share a handful of material batches. All positions are
// survey metres. For a marking at yaw=0 the baseline is X, forward is +Z.
import {Pad,turn,seq,add,edge,distance} from './skin.js'

export const chalk=0xfff9df, wash=0x53697d, grim=0x2e4153, amber=0xffb721
export const pool=0x038cb6, cool=0x21c5cb, clay=0xf27044, joint=0x718390
export const gravel=0x8e9eac, pale=0xb9c8d2, edgeBlue=0x244e72
export const orient=(x,z,yaw)=>(a,c)=>[x+Math.cos(yaw)*a+Math.sin(yaw)*c,z-Math.sin(yaw)*a+Math.cos(yaw)*c]
const G={
 '0':[[[.12,0],[.83,0],[1,.13],[1,.87],[.83,1],[.17,1],[0,.87],[0,.13],[.12,0]]],
 '1':[[[.13,.81],[.6,1],[.6,0]],[[.14,0],[.95,0]]],
 '2':[[[0,.78],[0,.88],[.18,1],[.83,1],[1,.88],[1,.64],[0,.16],[0,0],[1,0]]],
 '3':[[[0,.94],[.16,1],[.83,1],[1,.86],[1,.65],[.76,.5],[.25,.5]],[[.76,.5],[1,.36],[1,.13],[.82,0],[.18,0],[0,.1]]],
 '4':[[[.79,0],[.79,1]],[[.79,.952],[0,.25],[1,.25]]],
 '5':[[[1,1],[0,1],[0,.56],[.76,.56],[1,.41],[1,.12],[.81,0],[.12,0],[0,.1]]],
 '6':[[[.96,.9],[.81,1],[.18,1],[0,.86],[0,.12],[.18,0],[.83,0],[1,.13],[1,.4],[.81,.52],[.16,.52],[0,.42]]],
 '7':[[[0,.82],[0,1],[1,1],[.25,0]]],
 '8':[[[.18,.5],[0,.64],[0,.86],[.18,1],[.82,1],[1,.86],[1,.64],[.82,.5],[.18,.5],[0,.36],[0,.13],[.18,0],[.82,0],[1,.13],[1,.36],[.82,.5]]],
 '9':[[[1,.53],[.24,.53],[0,.67],[0,.87],[.2,1],[.81,1],[1,.87],[1,.13],[.84,0],[.2,0],[0,.1]]],
 'A':[[[0,0],[.5,1],[1,0]],[[.15,.33],[.85,.33]]],
 'B':[[[0,0],[0,1],[.78,1],[1,.85],[1,.66],[.79,.5],[.02,.5]],[[.79,.5],[1,.36],[1,.14],[.85,0],[0,0]]],
 'C':[[[1,.74],[1,.87],[.8,1],[.2,1],[0,.86],[0,.12],[.19,0],[.81,0],[1,.13],[1,.28]]],
 'D':[[[0,0],[0,1],[.58,1],[1,.76],[1,.21],[.6,0],[0,0]]],
 'T':[[[0,1],[1,1]],[[.5,1],[.5,0]]],
 'H':[[[0,1],[0,0]],[[1,1],[1,0]],[[0,.5],[1,.5]]],
 'V':[[[0,1],[.5,0],[1,1]]],
 'S':[[[.95,.9],[.81,1],[.19,1],[0,.86],[0,.71],[.17,.59],[.86,.44],[1,.33],[1,.13],[.82,0],[.18,0],[0,.12]]],
 'P':[[[0,0],[0,1],[.81,1],[1,.85],[1,.65],[.82,.5],[0,.5]]],
 'W':[[[0,1],[.235,0],[.52,.634],[.786,0],[1,1]]]
}
export class Mark{
 constructor(lod){
    this.pad=new Pad()
    this.lod=lod
    this.lift=lod===2?.009:0
 }
 panel(points,tint=chalk,y=.022){
    this.pad.cap(points,y+this.lift,tint)
 }
 // A path strip joins on the angle bisector. This avoids overlapping quads
 // or light leaks between adjoining bends of a lane or stencilled glyph.
 band(points,w,tint=chalk,y=.022,offset=0,closed=false){
    if(points.length<2)return
    const pts=points.filter((p,i)=>!i||distance(points[i-1],p)>1e-5)
    if(pts.length<2)return
    if(closed&&distance(pts.at(-1),pts[0])>1e-5)pts.push(pts[0])
    const normals=pts.slice(1).map((p,i)=>edge(pts[i],p).off)
    const rails=[[],[]]
    for(const [i,p] of pts.entries()){
       const a=normals[i-1]||(closed?normals.at(-1):normals[0])
       const b=normals[i]||(closed?normals[0]:normals.at(-1))
       const scale=1/Math.max(.42,1+a[0]*b[0]+a[1]*b[1])
       const n=add(a,b)
       for(let j=0;j<2;j++){
          const [x,z]=add(p,n,scale*(offset+(.5-j)*w))
          rails[j].push([x,y+this.lift,z])
       }
    }
    this.pad.strip(...rails,tint)
 }
 line(x,z,X,Z,w,tint=chalk,y=.022){this.band([[x,z],[X,Z]],w,tint,y)}
 block(x,z,w,d,tint=chalk,y=.022,a=0){
    const P=orient(x,z,a),Y=y+this.lift
    const q=(s,t)=>{const [u,v]=P(s*w*.5,t*d*.5);return [u,Y,v]}
    this.pad.face(q(-1,-1),q(-1,1),q(1,1),q(1,-1),tint)
 }
 frame(x,z,w,d,t,tint=chalk,y=.024,a=0){
    const P=orient(x,z,a)
    this.band([P(-w*.5,-d*.5),P(w*.5,-d*.5),P(w*.5,d*.5),P(-w*.5,d*.5)],t,tint,y,0,true)
 }
 bar(x,z,w,d,stroke=.44,tint=amber,y=.025,a=0,alternate=false){
    // Diagonal hatching trimmed to the inside of a narrow painted strip.
    const P=orient(x,z,a)
    const n=Math.max(1,Math.floor((w-d*.63)/(stroke*2)))
    const pitch=(w-d*.63)/n
    for(let i=0;i<n;i++){
       const v=-w*.5+pitch*i,u=v+pitch*.48
       const q=alternate?-1:1
       this.panel([P(v,-d*.5*q),P(u,-d*.5*q),P(u+d*.63,d*.5*q),P(v+d*.63,d*.5*q)],tint,y)
    }
 }
 rim(x,z,r,w,tint=chalk,y=.022,a=0,b=turn){
    const n=Math.max(4,Math.ceil((b-a)/turn*(this.lod===2?16:this.lod?28:48)))
    const p=seq(n,t=>[x+r*Math.cos(a+(b-a)*t),z+r*Math.sin(a+(b-a)*t)])
    this.band(p,w,tint,y,0,Math.abs(b-a-turn)<1e-5)
 }
 arrow(x,z,w,d,a=0,tint=chalk,y=.029){
    const P=orient(x,z,a)
    this.panel([[0,.5],[.5,.035],[.14,.13],[.14,-.5],[-.14,-.5],[-.14,.13],[-.5,.035]].map(([s,t])=>P(s*w,t*d)),tint,y)
 }
 vee(x,z,w,d,a=0,tint=chalk,y=.029){
    const P=orient(x,z,a)
    this.panel([[0,.5],[.5,-.27],[.5,-.5],[.355,-.5],[0,.054],[-.355,-.5],[-.5,-.5],[-.5,-.27]].map(([s,t])=>P(s*w,t*d)),tint,y)
 }
 stencil(text,x,z,h,a=0,tint=chalk,y=.033){
    const p=orient(x,z,a),u=h*.5625
    for(const [i,ch] of [...text].entries()){
       const d=(i-.5*(text.length-1))*u*1.57
       for(const path of G[ch]||[]){
          const q=path.map(([r,s])=>p(d+(r-.5)*u,(.5-s)*h))
          this.band(q,h*.121,tint,y,0,distance(q[0],q.at(-1))<.001)
       }
    }
 }
 corners(x,z,w,d,k=.88,t=.16,tint=chalk,y=.026){
   for(const a of [-1,1])for(const c of [-1,1]){
      const X=x+a*w/2,Z=z+c*d/2
      this.band([[X-a*k,Z],[X,Z],[X,Z-c*k]],t,tint,y)
   }
 }
 commit(b){this.pad.commit(b)}
}
