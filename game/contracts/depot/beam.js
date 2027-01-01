import * as T from 'three'
import {Forge,bake,both,PI,Z,bolt,bevelRect,ink,graphite,slate,enamel,orange,gold,alloy,steel,rubber} from '../craft/assembly.js'
import {film,mount,moteSeeds,cloudMaterial,twinkle} from '../craft/optics.js'

// The two carriages and their collimators ride the slots in pavement.js.
// A narrow anti-aliased core stays at ankle height. The floor receives a
// wider, softer caustic with moving warning chevrons and falloff at the ends.
const beam=/* wgsl */`
@fragment fn fragment(i:Hit)->@location(0) vec4f{
 let p=i.uv*2.-1.;
 let x=p.x*8.39;let v=abs(p.y);
 let t=frame.clock.x;
 let scan=mat.extra[0];
 let ramp=1.-smoothstep(.96,1.,v);
 let dust=.5+.5*cos(x*47.-t*34.+sin(x*9.+t*7.));
 let spread=clamp(fwidth(v)*.55,.007,.23);
 let faint=exp(-v*5.13)*(.4+.068*dust);
 let core=(1.-smoothstep(.054-spread,.057+spread,v))*min(1.,.074/spread);
 let streak=exp(-v*2.23)*exp(-abs(abs(x)-8.42)*3.12);
 let glint=pow(max(.0,cos(t*4.-x*1.55)),31.)*exp(-v*8.);
 let edge=exp(-v*11.1);
 let distanceFade=exp(-abs(scan.y-x)*2.);
 let hit=scan.x*distanceFade;
 let c=vec3f(2.9,.095,.034)*(faint+.33*edge)+vec3f(3.214,.816,.47)*core
       +vec3f(3.52,.374,.061)*streak+vec3f(1.,.339,.092)*(glint+2.4*hit*exp(-v*2.));
 return vec4f(c,ramp);
}`
const warning=/* wgsl */`
@fragment fn fragment(i:Hit)->@location(0) vec4f {
 let p=i.uv*2.-1.;
 let t=frame.clock.x;
 let v=abs(p.y);
 let x=abs(p.x)*8.528;
 let tooth=abs(fract(1.86*x+v*.51-t*.885)-.5);
 let a=(1.-smoothstep(.081,.146,tooth))*smoothstep(.32,.414,v)*(1.-smoothstep(.656,.729,v));
 let field=.48*exp(-v*3.41)+.466*exp(-v*12.)+.23*a;
 let side=.192+.155*pow(cos(12.77*x+t*3.)*.5+.5,3.);
 let pulse=side*exp(-abs(v-.17)*19.);
 let edge=smoothstep(7.25,8.42,x);
 return vec4f(vec3f(2.47,.196,.05),(pulse+field)*(1.+.54*edge));
}`
function head(q){
 bevelRect(q,0,.226,0,.954,.359,.605,.066,graphite,'metal',.027)
 for(const s of both){
    q.cylinder(.363*s,.14,0,.116,.477,ink,'rubber',Z,1,18)
    bevelRect(q,.365*s,.373,.01,.311,.419,.65,.07,orange,'paint',.012)
    q.box(.366*s,.417,.341,.248,.147,.016,ink,'rubber')
    q.box(.365*s,.42,.356,.157,.058,.021,0xfe5435,'neon')
    q.box(.38*s,.607,.012,.234,.096,.495,ink,'metal',.014)
    for(let k=0;k<3;k++)q.box(.387*s,.661,.16-.16*k,.147,.014,.075,k===1?gold:enamel,'paint',0,[0,.36,0])
    for(const d of both)bolt(q,.359*s,.283+.25*d,.339,.022,alloy,false)
 }
 bevelRect(q,0,.426,.048,.612,.604,.652,.12,enamel,'paint',.015)
 q.box(0,.763,-.139,.344,.055,.213,steel,'metal')
 q.cylinder(0,.435,.355,.264,.16,rubber,'metal',Z,1,12)
 q.cylinder(0,.435,.441,.222,.12,slate,'alloy',Z,.914,24)
 q.ring(0,.435,.496,.186,.027,0xff4c32,'neon',0,36,6)
 q.cylinder(0,.435,.509,.167,.062,ink,'rubber',Z,1,36)
 q.cylinder(0,.435,.543,.114,.026,0xee3219,'neon',Z,1,24)
 q.ball(0,.435,.56,.088,.088,.047,0xffd993,'neon')
}
export function travellingBeam(scene,light){
 const b=new Forge()
 for(const s of both)head(b.at(8.918*s,0,0,-s*PI*.5))
 const rig=bake(scene,b,'Apron / paired scanners')
 const state=new Float32Array(4),change=d=>d.set(state,16)
 const material=film('signal',beam,{add:true,change,layer:2})
 mount(rig,new T.PlaneGeometry(16.81,.462),material,0,.438,0)
 // Mounted orthogonal to the vertical sheet to maintain the narrow core
 // when looking straight down on the moving line while jumping.
 const cap=mount(rig,new T.PlaneGeometry(16.81,.229),material,0,.438,0)
 cap.rotation.x=-PI*.5
 const pool=mount(rig,new T.PlaneGeometry(17.056,1.032),film('hazard',warning,{add:true}),0,.021,0)
 pool.rotation.x=-PI*.5
 const silt=mount(rig,moteSeeds(90,479),cloudMaterial('signal',`
    let a=mat.extra[0];let age=fract(t*1.616+r.z);
    let lamp=step(.48,r.y);
    let end=(1.-2.*step(.5,r.x))*(8.346-.347*age);
    let x=mix((r.x-.5)*16.614,end,lamp);
    centre=vec3f(x,.433+age*(r.y-.3)*.335,(r.z-.5)*age*.57);
    extent=vec2f(.017+.051*r.z);
    hue=vec3f(4.73,.55,.182);
    opacity=(.37+.38*lamp)*sin(age*3.141592);
 `,twinkle,{change}))
 silt.geometry.boundingSphere.radius=9
 const burst=mount(rig,moteSeeds(72,224),cloudMaterial('touch',`
    let age=1.-mat.extra[0].x;
    let u=6.28318*r.z;
    let x=mat.extra[0].y;
    let rad=(r.y+.09)*age*.806;
    centre=vec3f(x+rad*cos(u),.428+(r.x*1.68+.37)*age-age*age*1.63,rad*sin(u)+age*mat.extra[0].z);
    extent=vec2f(.018+r.x*.064,.026+.11*r.x);
    turn=u;
    hue=vec3f(5.,.36+2.93*r.z,.113);
    opacity=mat.extra[0].x;
 `,twinkle,{change}))
 burst.geometry.boundingSphere.radius=11
 const sources=[-8.29,-4.219,0,4.219,8.29].map(x=>light(x,.465,0,0xff4322,1.69,2.291,'bulb'))
 let previous=0,contact=-1,origin=0
 return (t,z,enabled,impact,x)=>{
    if(t<previous||!enabled)contact=-1
    previous=t
    if(impact){contact=t;state[1]=x;origin=z}
    state[0]=Math.max(0,1.-(t-contact)*2.378)
    state[2]=origin-z
    burst.visible=state[0]>0
    rig.visible=enabled;rig.position.z=z
    for(const src of sources){
      src.z=z
      src.power=enabled?(Math.abs(src.x)>7?2.37:1.667)+state[0]*Math.max(0.,3.-Math.abs(src.x-state[1])):0
    }
 }
}
