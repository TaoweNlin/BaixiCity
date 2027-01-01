// The opening grid has an explicit storey and a frontage ordinate in
// metres. Its room addresses survive switching between all three tiers.
import {MeshStandardMaterial} from 'three'
import {bay} from '../../shops/research/windows.js'
import {Skin,normalize} from '../shell.js'
const formula=bay+/* wgsl */`
fn architecture(i:SurfaceIn)->Surface{
 var skin=newSurface(i);
 let axis=bxAxes(i);
 let spec=mat.extra[0];
 let flat=spec.x;
 let office=spec.y;
 let soft=spec.z;
 let style=spec.w;
 let id=vec2u(max(vec2f(0.),floor(i.uv)));
 let pane=fract(i.uv);
 let fw=max(fwidth(i.uv),vec2f(.00012));
 let fade=1.-smoothstep(.136,.731,max(fw.x,fw.y));
 let paint=clamp(i.instanceColor,vec3f(.012),vec3f(1.));
 let variation=bxHash(id+vec2u(117u,85u));
 let tint=select(mix(vec3f(.052,.263,.47),vec3f(.139,.462,.585),soft),paint,office>.56);
 let size=vec2f(mix(.953,.701,flat),mix(.86,.596,flat));
 let base=vec2f(.5,.504+flat*.031);
 let opening=bxRect(pane,base,size,fw);
 let openingAverage=size.x*size.y;
 let edge=bxRect(pane,base,size+vec2f(.034,.039),fw);
 let reveal=bxRect(pane,base-vec2f(0.,.029),size+vec2f(.044,.094),fw);
 let vbar=bxPeriodic(i.uv.x,select(.37,.5,style>.3),.018,fw.x);
 let upper=bxPeriodic(i.uv.y,.704+.026*flat,.021,fw.y);
 let blinds=bxPeriodic(i.uv.y*23.,.31,.329,fw.y*23.)*step(.763,variation.z)*smoothstep(.42,.87,pane.y);
 let bars=max(vbar,(.59+.33*office)*upper)*fade;
 let weight=clamp(mix(openingAverage*.966,opening*(1.-bars),fade),0.,1.);
 let trim=select(vec3f(.066,.132,.249),vec3f(.612,.752,.81),soft>.64);
 let cladding=select(paint,mix(trim,paint,.351),office>.55);
 let grout=1.-max(bxPeriodic(i.uv.x,.002,.009,fw.x),bxPeriodic(i.uv.y,.002,.011,fw.y))*.219;
 skin.albedo=mix(cladding*grout,mix(trim,vec3f(.063,.143,.249),max(0.,edge-opening)),(1.-weight)*edge*fade);
 skin.albedo*=1.-clamp(reveal-edge,0.,1.)*.251*fade;
 skin.ao=.916-.207*clamp(reveal-edge,0.,1.)*fade;
 skin.roughness=.454+.18*flat;
 skin.metallic=.193+.18*office;
 let room=bxRoom(i,axis,(pane-base)/size+.5,vec2f(2.163,3.267)*size,fw/size,id,office,tint);
 var s=bxGlaze(skin,room,weight);
 let n=normalize(i.normal);
 let v=normalize(frame.eye.xyz-i.world);
 let r=reflect(-v,n);
 let h=smoothstep(-.36,.395,r.y);
 let fresnel=pow(1.-clamp(abs(dot(v,n)),0.,1.),3.);
 let day=(1.-frame.clock.y)*(1.-.35*frame.clock.z);
 let cloud=.5+.31*sin(r.z*18.+r.x*4.7)+.164*cos(r.y*21.3+frame.clock.x*.012);
 let haze=vec3f(.254,.647,.864)*smoothstep(.772,.931,cloud)*smoothstep(.063,.309,r.y);
 let sun=pow(max(0.,dot(r,frame.sun.xyz)),121.);
 let coat=mix(vec3f(.009,.067,.151),vec3f(.024,.309,.651),h)+.214*tint;
 let horizon=.5+.5*cos(r.z*32.+r.x*4.7);
 let cutoff=mix(.013,.206,horizon);
 let blocks=1.-smoothstep(-.004,.016,r.y-cutoff);
 let glossy=(coat+haze)*(1.-.43*blocks)+vec3f(.71,.623,.318)*sun;
 let warm=vec3f(.712,.612,.435)*blinds*fade;
 let curtain=mix(glossy,warm,.532*blinds);
 let lift=day*weight*(.77+.69*fresnel+.24*office)*(.761+.277*variation.y);
 s.emission+=curtain*lift+cladding*day*(1.-weight)*.102;
 s.albedo*=mix(vec3f(1.),vec3f(.737,1.27,1.438),day*weight);
 s.emission+=vec3f(.011,.023,.044)*weight*frame.clock.y;
 return s;
}`
const library=new Map()
export function suite(type,style=0){
 const key=type+'.'+style%3
 if(library.has(key))return library.get(key)
 const m=new MeshStandardMaterial({name:'潮光 · '+type})
 const slab=type==='home'||type==='brick',hotel=type==='hotel',academic=type==='school'
 const width=slab?.93:academic?.746:hotel?.422:.095
 m.userData.bxEstuarySurface={id:'estuary.office.1',wgsl:formula,textures:[],params:[width,slab?.13:academic?.383:hotel?.493:.943,.216+(style%3)*.329,(style%3)*.4]}
 library.set(key,m);return m
}
export function brickWall(s,loop,bottom,top,steps,unit,origin,side=1,initial=0){
 const pts=side<0?normalize(loop).reverse():normalize(loop)
 let offset=origin,length=0
 const lengths=pts.map(([x,z],i)=>{
   const [X,Z]=pts[(i+1)%pts.length]
   const m=Math.hypot(X-x,Z-z);length+=m;return m
 })
 const pitch=length/Math.max(3,Math.round(length/unit))
 for(let i=0;i<pts.length;i++){
   const a=pts[i],c=pts[(i+1)%pts.length],L=lengths[i]
   if(L<.0002)continue
   const at=s.uv.length
   s.panel(a[0],bottom,a[1],c[0],top,c[1])
   if(s.uv.length===at)continue
   // Continuous measure around bends, whole window bays on straight runs.
   const from=L<3.8?offset:Math.round(offset),to=L<3.8?offset+L/pitch:from+Math.max(1,Math.round(L/unit))
   s.uv.splice(at,8,from,initial,to,initial,to,initial+steps,from,initial+steps)
   offset=to
 }
}
export function wall(tier,level,bottom,top,qty,unit,origin,initial=0){
 const wall=new Skin()
 brickWall(wall,tier.p,bottom,top,qty,unit,origin,1,initial)
 for(const hole of tier.holes)brickWall(wall,hole,bottom,top,qty,unit,origin,-1,initial)
 return wall
}
