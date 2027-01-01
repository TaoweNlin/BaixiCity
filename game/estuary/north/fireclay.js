import {roofFace} from './upper-skin.js'
import {MeshStandardMaterial} from 'three'
import {PI,TAU,seeded} from '../../library/kit.js'
import {Walk,Mill,pearl,bronze,white,navy,satin,lit,stone,clearPane,unit} from '../heart/form.js'
import {radiusRect,ellipse} from '../civic/stencil.js'
import {letters,door,cutGlass} from '../heart/retail.js'
import {pipe} from './loft.js'
const brick=new MeshStandardMaterial({roughness:.75,name:'云渡川红砖'})
const glazed=new MeshStandardMaterial({roughness:.21,name:'流釉陶面',vertexColors:true})
brick.userData.bxEstuarySurface={id:'estuary.masonry',textures:[],wgsl:`
fn kilnNoise(k:vec2f)->f32{
 return fract(sin(dot(k,vec2f(21.669,63.152)))*1647.165);
}
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let facing=abs(i.normal.x)>abs(i.normal.z);
 let span=select(i.world.x,i.world.z,facing);
 let uv=vec2f(span*3.14,i.world.y*7.245);
 let p=vec2f(uv.x+.5*fract(floor(uv.y)*.5)*2.,uv.y);
 let f=fract(p);
 let c=abs(f-.5);
 let width=max(fwidth(uv),vec2f(.001));
 let aa=1.-smoothstep(.234,.842,max(width.x,width.y));
 let variation=kilnNoise(floor(p));
 let slide=.019*(variation-.5);
 let m=smoothstep(vec2f(.469,.418)+slide-width*.55,vec2f(.487,.459)+slide+width*.55,c);
 let joint=mix(.121,max(m.x,m.y),aa);
 let fired=mix(vec3f(.182,.032,.024),vec3f(.527,.143,.066),.5+(variation-.5)*aa);
 let edge=1.-smoothstep(.008,.046,abs(f.y-.898));
 let grit=kilnNoise(floor(uv*vec2f(36.,16.)));
 let noiseFog=1.-smoothstep(.02,.078,width.y);
 let staining=.957+.043*cos(span*.871+sin(i.world.y*.83));
 s.albedo=mix(fired*staining,vec3f(.242,.211,.146),joint);
 s.albedo*=i.instanceColor*(1.+.116*aa*edge+.106*noiseFog*(grit-.5));
 s.ao=.951-.226*joint;
 s.roughness=.83-.23*variation*aa;
 return s;
}`}
glazed.userData.bxEstuarySurface={id:'estuary.glaze',textures:[],wgsl:`
fn architecture(i:SurfaceIn)->Surface{
 var s=newSurface(i);
 let y=i.world.y;
 let n=normalize(i.normal);
 let phase=y*18.+sin(n.x*26.+n.z*13.)*.242+cos(n.x*11.-y)*.54;
 let stripe=smoothstep(.517,.92,cos(phase));
 let spark=smoothstep(.77,.998,cos(y*39.+n.z*53.));
 s.albedo*=.716+.422*stripe;
 s.albedo+=vec3f(.093,.071,.029)*spark;
 s.roughness=.124+.071*stripe;
 s.metallic=.192+.167*spark;
 s.emission=s.albedo*(.15+.134*frame.clock.y);
 return s;
}`}
export {brick,glazed}
const {min,max,abs,sin,cos,hypot}=Math
const rust=0x923e2a,terracotta=0xd4774e,cream=0xffeed5,slate=0x293c53,teal=0x148c96,gilt=0xffc17c,tile=0x255b68
// Horizontal ceramic profile rings with derivative normals. The final
// edge folds inward to reveal a hollow neck, distinct foot and rolled rim.
export function vessel(m,x,y,z,H,R,style=0,c=teal,lod=m.lod){
 const classic=[[.57,0],[.63,.018],[.604,.053],[.57,.074],[.784,.152],[.938,.293],[1,.431],[.979,.576],[.844,.69],[.622,.781],[.35,.851],[.291,.929],[.388,.977],[.396,.996],[.366,1],[.285,.996],[.219,.927],[.194,.801]]
 const flute=[[.43,0],[.517,.027],[.504,.072],[.432,.113],[.641,.214],[.924,.316],[1,.391],[.981,.443],[.779,.512],[.473,.538],[.352,.593],[.344,.84],[.457,.927],[.561,.96],[.54,.995],[.437,1],[.361,.96],[.314,.817]]
 const bowl=[[.443,0],[.534,.046],[.474,.108],[.549,.192],[.735,.271],[.826,.446],[.985,.792],[1,.911],[.981,.989],[.908,1],[.886,.881],[.833,.614],[.573,.309],[.326,.245],[0,.235]]
 const list=[classic,flute,bowl][style%3]
 const N=H>1?(lod===0?32:lod===1?23:15):(lod?9:14)
 const glaze=m.page(glazed),rim=m.page(satin)
 const r=(j)=>list[Math.max(0,Math.min(list.length-1,j))]
 const profile=(k,j)=>{
    const [w,h]=r(j),a=TAU*k/N,d=style===1?.044*sin(a*9):style===0?.015*cos(a*7.994):0
    return [x+(w+d)*R*sin(a),y+h*H,z+(w+d)*R*cos(a)]
 }
 const normal=(k,j)=>{
    const a=TAU*k/N,[u,v]=r(j-1),[U,V]=r(j+1)
    return unit(sin(a)*(V-v)*H,(u-U)*R,cos(a)*(V-v)*H)
 }
 for(let j=1;j<list.length;j++){
    const line=j===1||j===list.length-3||j===6&&style===1
    const out=line?rim:glaze
    for(let k=0;k<N;k++){
       out.quad(profile(k,j-1),profile(k+1,j-1),profile(k+1,j),profile(k,j),line?bronze:c,
         [[0,0],[1,0],[1,1],[0,1]],[normal(k,j-1),normal(k+1,j-1),normal(k+1,j),normal(k,j)])
    }
 }
 if(style!==2)m.cap(ellipse(x,z,R*.462,R*.462,18),y+.814*H,0x172a38,stone)
}
export function workshop(b,h,lod){
 const kit=new Mill(b,h,lod),w=new Walk(h.outline)
 const g=kit.page(brick),s=kit.page(satin)
 w.panel(g,0,0,4.119,white)
 w.panel(s,.07,.097,.386,slate)
 w.profile(s,[[0,3.373],[.956,3.412,0x77533d],[1.119,3.546,tile],[.141,3.856,0x255e63],[.017,4.178,slate]])
 w.panel(kit.page(lit),1.117,3.422,.066,gilt)
 kit.cap(w.loop,4.112,0x25444d,stone)
 const contact=roofFace(h.id,lod)
 // A row of individual folded northlights leaves a low street elevation.
 for(let i=0;i<4;i++){
    const p=b.at(253.13+6.554*i,0,-413.61)
    const roof=kit.page(satin)
    const X=253.13+6.554*i
    const a=[[X-3.256,4.131,-419.124],[X-3.256,4.131,-407.924],[X+.631,6.207,-407.924],[X+.631,6.207,-419.124]],c=[[X+.628,6.201,-419.124],[X+.628,6.201,-407.924],[X+3.291,4.114,-407.924],[X+3.291,4.114,-419.124]]
    roof.quad(...a,0x3d7980)
    kit.page(pearl).quad(...c,0x98d3cd)
    contact(...a);contact(...c)
    p.box(.64,6.242,.016,.324,.142,11.516,slate,'metal')
    for(const k of [-1,1]){
       const z=-413.524+5.617*k
       const a=[X-3.257,4.094,z],v=[X+.63,6.247,z],q=[X+3.291,4.094,z]
       if(k>0)roof.tri(q,v,a,cream);else roof.tri(a,v,q,cream)
       kit.pipe(a,v,.109,slate);kit.pipe(q,v,.109,slate)
    }
    if(!lod)for(let j=-3;j<=3;j++){
       const z=.01+1.38*j
       p.line([-3.3,4.178,z],[.636,6.256,z],.051,slate,'metal',true)
       p.line([.636,6.262,z],[3.27,4.169,z],.043,tile,'metal',true)
    }
 }
 const doorFrame=b.at(263.5,0,-407)
 door(doorFrame,3.018,.023,navy,gilt,3.243,lod)
 doorFrame.box(0,3.613,1.238,5.496,.837,.132,0x314a47,'wood')
 letters(doorFrame,'陶 艺 工 房',0,3.613,1.322,4.316,.562,0xffe7a6,.092,lod)
 for(const [x,c]of [[255.791,teal],[270.893,terracotta]]){
    const p=b.at(x,0,-406.913)
    p.box(0,1.82,.029,5.623,2.482,.094,slate,'metal')
    p.box(0,1.819,.112,5.389,2.292,.058,0x3a554e,'wood')
    p.box(0,.688,.373,5.44,.176,.772,0xb5733a,'wood')
    p.box(0,1.739,.334,5.44,.105,.632,0xa95c39,'wood')
    for(const j of [-1,1])p.box(2.72*j,1.814,.377,.112,2.302,.798,0xab7349,'wood')
    if(lod!==2){
       for(let i=-3;i<=3;i++)for(let j=0;j<2;j++){
          const tone=[c,cream,0xa4c7c6,0xf3964e][(i+j+3)%4]
          vessel(kit,x+i*.679,j?1.797:.776,-406.49,.599+.298*cos(i*i+j)**2,.243,(i+3+j)%3,tone)
       }
    }
    p.box(0,2.993,.337,5.51,.122,.592,cream,'lit')
    for(let k=0;k<3;k++)p.box((k-1)*1.822,2.834,.829,1.783,.627,.031,c,'canvas',0,0,-.059)
 }
 for(const [x,c,k]of [[251.643,teal,1],[259.887,0xeae2bd,2],[274.133,0xa34f37,0]]){
    const p=b.at(x,0,-405.973)
    p.rod(0,.117,0,.712,.245,slate,'stone',0,0,true)
    vessel(kit,x,.248,-405.973,k===2?.752:1.34,.589,k,c)
 }
 kit.put()
}
export function workshopContacts(t){
 for(const x of [251.643,259.887,274.133])t.contacts.push({x,z:-405.973,y:0,w:1.37,d:1.37,h:1.367,id:'plinth',yaw:0})
 for(const x of [255.791,270.893]){
   t.contacts.push({x,z:-406.603,y:0,w:5.49,d:.839,h:2.964,id:'display',yaw:0})
   t.anchors.push({x,y:2.518,z:-406,fixture:'canopy',color:0xffcf85,name:'light',power:9.2,reach:4.71})
 }
}
