import * as T from 'three'
import {film,annulus,mount,build,moteSeeds,cloudMaterial,twinkle,sparkShape} from './optics.js'

// All quantities are fractions of the course radius. The only full circle
// is the light at the exact plane tested by the controller.
const curl=/* wgsl */`
fn hair(d:f32,w:f32,pixel:f32)->f32{
 return (1.-smoothstep(max(.0,w-pixel),w+pixel,abs(d)))*min(1.,1.7*w/pixel);
}
fn wisp(a:f32,r:f32,t:f32,k:f32,px:f32)->vec3f{
 let phi=a+k;
 let phase=phi*3.+t*.54+sin(2.*phi-t*.318)*.43;
 let band=pow(max(.0,sin(phase)*.5+.5),1.36);
 let thin=.5+.5*cos(5.*phi+.66*t+.614*sin(phase));
 let y=1.-.016-.085*band-.059*thin-.025*sin(phase*2.-t*.317);
 let width=.003+.056*band*(.41+.62*thin);
 let d=r-y;
 let x=d/(width+.004);
 let f=(1.-smoothstep(.0,1.21,abs(x)))*(.5+.5*band);
 let edge=hair(d+width*.73,.00216,px)*(.08+.68*band);
 let second=hair(d-width*(.76+.183*sin(9.*phi+.3*t)),.00152,px);
 let slash=sin(8.*phi+2.36*t+32.*d);
 let wispy=f*(.414+.14*x+.26*slash+.19*sin(74.*d-phi*4.+t))+.069*f;
 return vec3f(max(0.,wispy),edge+second*.306*band,f*band);
}
@fragment fn fragment(i:Hit)->@location(0) vec4f{
 let t=frame.clock.x;
 let a=i.uv.x*6.2831853;
 let r=i.uv.y;
 let mainBand=mat.extra[0].x;
 let goal=mat.extra[0].y;
 let px=clamp(fwidth(r)*.73,.00038,.05);
 let rim=hair(r-1.,mix(.0064,.00445,mainBand),px);
 let plume=exp(-abs(r-1.)*52.);
 let cool=mix(vec3f(.016,.902,1.48),vec3f(1.62,.674,.127),goal);
 let core=mix(vec3f(3.3,5.6,6.5),vec3f(6.6,4.4,1.4),goal);
 let distanceFade=smoothstep(.71,3.1,distance(frame.eye.xyz,i.world));
 if(mainBand<.01){
   let gap=pow(.5+.5*cos(a*3.+.37*t),3.);
   let a0=clamp(.393*rim+.101*plume,0.,.5)*mat.extra[0].z*mix(1.,.49,frame.clock.y)*(.769+.231*gap);
   return vec4f(mix(cool*.63,core*.369,rim),a0*distanceFade);
 }
 let x=a+.212*t;
 let A=wisp(x,r,t,.05,px);
 let B=wisp(x+.54,r,t,2.71,px);
 let C=wisp(x-.197*t,r,t*.824,1.461,px);
 let layers=A+B*.75+C*.835;
 let wind=smoothstep(.663,.819,r)*(1.-smoothstep(.976,1.018,r));
 let breakup=sin(11.*x+sin(a*4.+t)+r*79.)*.5+.5;
 let veil=wind*.093*smoothstep(.69,.965,r);
 let w=wind*layers.x*(.596+.14*breakup);
 let sheet=hair((r-.893)+.064*cos(3.*x-t*.742+sin(2.*x+t*.71))+.036*sin(2.*a+t*.677),.008,px);
 let fold=sheet*pow(max(.0,.46+.54*cos(6.*a+1.66*t)),2.)*.346;
 let thin=(layers.y*.62+fold)*wind;
 let tail=exp(-abs(1.-r)*17.)*.218;
 let halo=mix(vec3f(.009,.63,1.54),vec3f(2.2,.92,.08),goal);
 let film=mix(cool*.562,cool,clamp(layers.z*.74+w*.67,.0,1.));
 let rgb=mix(mix(halo*.681,film,wind),core,clamp(.81*rim+.48*thin+.14*plume,.0,1.));
 let d=(.53*plume+tail*.625+thin+veil+w+rim);
 return vec4f(rgb,mix(.971,.802,frame.clock.y)*min(1.,d)*distanceFade);
}`
const foil=/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let v=normalize(frame.eye.xyz-i.world);
 let facing=abs(dot(s.normal,v));
 let edge=pow(max(.0,1.-facing),3.);
 let shine=pow(max(.0,dot(reflect(-v,s.normal),frame.sun.xyz)),31.);
 let color=i.vertexColor.rgb;
 let gold=step(.325,color.r-color.b);
 let pale=step(.44,color.b);
 s.albedo=color*mix(.73,.86,pale);
 s.roughness=mix(.278,.191,gold);
 s.metallic=.18+.39*gold;
 s.emission=color*(.611+.067*frame.clock.y+gold*.389)+color*shine*.81+
       mix(vec3f(.089,.171,.32),vec3f(.391,.137,.024),gold)*(.17+edge*.84);
 s.kind=6.;
 return s;
}`
function enamel(){
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 mat.userData.bxEstuarySurface={id:'courier.pearlescent',wgsl:foil}
 return mat
}
// A split aerofoil section follows a bent centreline on both faces.
// Independent rows at the gold inlay keep the long highlight continuous.
export function featherShell(){
 const xyz=[],uv=[],ix=[],colors=[],steps=58
 const shell=[[-1,-.034],[-.965,-.326],[-.69,-.728],[-.19,-1.052],[-.086,-1.097],[.226,-.973],[.772,-.497],[1,-.064],[.986,.251],[.52,.709],[.22,.869],[.093,.936],[-.476,.702],[-1,-.034]]
 const palette=[0x344674,0xb2bdce,0xfafffb,0xf7b330,0xfff9ef,0xf7fbff,0xfff6de,0xecaf54,0xfdfaf0,0xe7ecff,0xf7a52e,0xfffbef,0x667497]
 for(const [position,span]of [[.841,.941],[2.654,.82],[4.72,.879]]){
   for(let j=0;j<shell.length-1;j++){
     const color=new T.Color(palette[j])
     const k=xyz.length/3
     for(let i=0;i<=steps;i++){
       const u=i/steps
       const f=Math.sin(Math.PI*u)
       const shape=Math.max(.008,Math.pow(f,.986)*(.985+.087*Math.cos(u*5.81)))
       const angle=position+span*(u-.5)
       const width=.0405*shape
       const r=1.084-.027*f+.004*Math.sin(u*6.28)
       const dz=.019*Math.sin(u*Math.PI*1.82)
       for(let lane=j;lane<j+2;lane++){
         const [frac,depth]=shell[lane]
         const twist=frac+.104*Math.sin(u*5.31)*(1.-Math.abs(frac))
         const radial=r+width*twist
         xyz.push(radial*Math.cos(angle),radial*Math.sin(angle),dz+shape*(depth*.016+frac*.01*Math.cos(Math.PI*u)))
         uv.push(u,frac)
         const light=.844+.147*Math.sin(5.5*u+frac)+.04*frac
         colors.push(color.r*light,color.g*light,color.b*light)
       }
       if(i===steps)continue
       const base=k+2*i
       ix.push(base,base+2,base+1,base+1,base+2,base+3)
     }
   }
 }
 const g=build(xyz,uv,ix)
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}
function starstone(){
 const p=[],u=[],i=[],c=[]
 const shape=[[0,.078,-.003],[.041,0,0],[0,-.078,0],[-.041,0,0]]
 for(const sign of [-1,1])for(let k=0;k<4;k++){
   const a=shape[k],b=shape[(k+1)%4],ma=a.map(x=>x*.756),mb=b.map(x=>x*.756)
   ma[2]=mb[2]=.015*sign
   const color=[0xffc641,0xe17a17,0xff9d17,0xffeb8e][k]
   const tri=(a,b,d,col)=>{
      const o=p.length/3,h=new T.Color(col)
      for(const v of [a,b,d]){p.push(...v);c.push(h.r,h.g,h.b);u.push(0,0)}
      if(sign===1)i.push(o,o+2,o+1)
      else i.push(o,o+1,o+2)
   }
   tri(a,b,ma,0xffbc39);tri(ma,b,mb,0xfff3a5);tri(ma,mb,[0,0,.033*sign],color)
 }
 const g=build(p,u,i);g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g
}
const windSeeds=/* wgsl */`
 let a=r.x*6.2831853-t*(.25+.414*r.z);
 let radius=.82+.231*r.y+.067*cos(a*2.+t*.816+7.*r.z);
 centre=vec3f(cos(a)*radius,sin(a)*radius,.129*sin(a*3.+t*.817+r.y*25.));
 let pulse=.5+.5*cos(a*6.+t*2.2+r.z*32.);
 turn=1.57-a+sin(2.04*t+r.z*21.)*.56;
 hue=mix(vec3f(.44,2.85,4.356),vec3f(4.,2.17,.431),step(.31,r.x));
 opacity=.24+.76*pulse;
`
const crown=/* wgsl */`
 centre=vec3f(0.,1.,-.003);
 extent=vec2f(scale*.19);
 hue=vec3f(6.,3.11,.627);
 opacity=.66+.2*sin(t*3.87);
 turn=t*.077;
`
export function skyRing(root,gates){
 const wings=featherShell(),gem=starstone(),surface=enamel()
 const field=annulus(.66,1.121,344,1,.055),spare=annulus(.942,1.072,168)
 const shimmer=cloudMaterial('wake',windSeeds+`
   extent=vec2f((.004+.011*r.y)*scale*(.53+.57*pulse));
 `,twinkle)
 const petals=cloudMaterial('feather',windSeeds+`
   extent=vec2f(.0071,.0271)*scale*(.44+.82*r.y);
   hue=vec3f(3.76,1.87,.241);
 `,sparkShape)
 const crownMat=cloudMaterial('crown',crown,`
   let q=max(u.x,u.y);let g=min(u.x,u.y);
   let crossRay=exp(-g*(39.+q*90.))*(1.-q)*(1.-q);
   let diag=exp(-abs(u.x-u.y)*63.)*exp(-q*6.);
   return vec4f(h.rgb,h.a*(crossRay+exp(-d*6.)*.102+diag*.54));
 `)
 const materials=[1,.75,.351].map((weight,j)=>[0,1].map(end=>film('slip',curl,{params:[+(j===0),end,weight]})))
 const nodes=[]
 for(let j=0;j<3;j++){
    const shell=new T.Group()
    root.add(shell)
    const wind=mount(shell,j?spare:field,materials[j][0])
    if(j===0){
       mount(shell,wings,surface)
       mount(shell,gem,surface,0,1,0)
       mount(shell,moteSeeds(109),shimmer)
       mount(shell,moteSeeds(17,54),petals)
       mount(shell,moteSeeds(1,873),crownMat)
    }
    nodes.push({shell,wind})
 }
 const impulse=new T.Group()
 root.add(impulse)
 let burst=null
 const wave=film('break',breakWave,{add:true,change:data=>{data[16]=burst?.start??-100;data[17]=burst?.centered?1:0}})
 const sparks=cloudMaterial('spray',spray,sparkShape,{change:data=>{data[16]=burst?.start??-100}})
 mount(impulse,annulus(.129,1.246,166),wave)
 mount(impulse,moteSeeds(52,36),sparks)
 function pop(g,start,hit,speed){
   burst={start,centered:hit.centered,speed:Math.max(18,speed||33),g,x:hit.x,y:hit.y,z:hit.z}
 }
 function draw(index,clock){
    for(const [j,{shell,wind}]of nodes.entries()){
       const gate=gates[index+j]
       shell.visible=!!gate
       if(!gate)continue
       shell.position.set(gate.x,gate.y,gate.z)
       shell.rotation.y=gate.yaw
       shell.scale.setScalar(gate.radius)
       wind.material=materials[j][gate.index===gates.length-1?1:0]
    }
    const age=burst?clock-burst.start:10
    impulse.visible=age>=0&&age<.735
    if(impulse.visible){
       const {g,x,y,z,speed}=burst
       const advance=age*(speed+3.1)+1.027
       impulse.rotation.y=g.yaw
       impulse.position.set(x+g.normal.x*advance,y,z+g.normal.z*advance)
       impulse.scale.setScalar(g.radius*(.372+age*.781))
    }
 }
 return {draw,pop,reset(){burst=null},materials}
}
const breakWave=/* wgsl */`
@fragment fn fragment(i:Hit)->@location(0) vec4f{
  let dt=max(.0,frame.clock.x-mat.extra[0].x);
  let a=i.uv.x*6.2831853;
  let bend=a+dt*1.33;
  let front=.426+.593*(1.-exp(-dt*5.3))+.032*sin(bend*4.);
  let f=i.uv.y-front;
  let px=clamp(fwidth(f)*.74,.001,.04);
  let d=abs(f);
  let ripple=(1.-smoothstep(.002,.006+px,d))*.614+exp(-d*33.)*.148;
  let tongue=.5+.5*cos(3.*bend+.4*sin(a*4.));
  let sweep=pow(tongue,2.618);
  let plume=exp(-abs(f+.068*tongue)*97.)*tongue*.134;
  let k=(ripple*(.018+.473*sweep)+plume)*(1.-smoothstep(.021,.347,dt));
  return vec4f(mix(vec3f(.3,3.,4.),vec3f(4.,2.54,.677),mat.extra[0].y),k);
}`
const spray=/* wgsl */`
 let dt=max(0.,t-mat.extra[0].x);
 let a=r.x*6.2831853+(1.-exp(-dt*2.47))*(.17+.818*r.z);
 let radius=.409+.291*r.y+.518*dt;
 let path=r.z*.71+dt*.27;
 centre=vec3f(cos(a)*radius,sin(a)*radius,(r.z-.46)*.745-dt*.683);
 turn=1.571-a+.252+.547*path;
 hue=mix(vec3f(.197,1.6,2.92),vec3f(3.72,2.05,.43),step(.648,r.z));
 opacity=(1.-smoothstep(.012,.412+r.y*.113,dt))*(.53+.31*r.y);
 extent=vec2f(.003+.0032*r.y,.011+.036*r.y)*scale;
`
