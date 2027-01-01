import * as T from 'three'
import {locations,contacts,quay} from '../catalog.js'
import {mount,film,cloudMaterial,moteSeeds,twinkle} from './optics.js'

// One filtered, metre-scaled decal per active stop. Each discipline gets a
// silhouette of its own, with a transparent centre for the player's feet.
const wgsl=/* wgsl */`
fn rule(d:f32,w:f32,aa:f32)->f32{
  return (1.-smoothstep(max(0.,w-aa),w+aa,abs(d)))*min(1.,1.57*w/aa);
}
fn trailLine(p:vec2f,a:vec2f,b:vec2f)->f32{
 let h=b-a;
 return length(p-a-h*clamp(dot(p-a,h)/dot(h,h),0.,1.));
}
@fragment fn fragment(i:Hit)->@location(0) vec4f{
  let p=(i.uv*2.-1.)*1.214;
  let v=abs(p);let r=length(p);let angle=atan2(p.x,p.y);
  let aa=clamp(fwidth(r)*.65,.002,.109);
  let t=frame.clock.x;
  let job=mat.extra[0].x;
  let progress=mat.extra[0].y;
  let turn=angle-.824*t;
  let pale=.5+.5*sin(turn*2.+.641);
  let base=mat.extra[1].rgb;
  let field=exp(-abs(r-.934)*12.68)*.143;
  let zoom=1.-smoothstep(.25,1.12,r);
  let flash=exp(-abs(r-(.572+progress*.563))*32.)*sin(progress*3.1416);
  var line=.0;var mark=.0;var area=.0;
  if(job<.5){
    // Letter / two gently travelling pen strokes and a pointed seal.
    let q=abs(v.x)+abs(v.y-.968);
    let arc=pow(.5+.5*cos(2.*turn),1.43);
    line=rule(r-.94,.0051,aa)*(.25+arc*.73)+rule(r-.913,.012,aa)*arc;
    mark=rule(q,.063,aa)+rule(length(vec2f(v.y,v.x-.945)),.018,aa);
    area=field*.74;
  }else if(job<1.5){
    // A rangefinder mask. The broken corners and short index marks are
    // aligned with the photographed building, rather than the screen.
    let box=v*vec2f(.944,1.143);
    let r0=max(box.x,box.y);
    let end=min(box.x,box.y);
    let brackets=smoothstep(.513,.557,end);
    let focus=.854+.028*cos(t*2.11);
    line=rule(r0-focus,.0134,aa)*brackets+
         rule(r0-focus-.03,.0031,aa)*(.26+.63*brackets);
    mark=rule(end,.013,aa)*(1.-smoothstep(.026,.051,abs(r0-.834)));
    let angleSteps=(1.-smoothstep(.088,.229,abs(fract(angle*11.459)-.5)));
    let tick=smoothstep(.88,.99,abs(sin(2.*angle)));
    line+=rule(r-.718,.018,aa)*angleSteps*tick*.811;
    line+=rule(r-.674,.004,aa)*pale*.491;
    area=.149*exp(-abs(r0-.814)*11.)*(.24+.76*brackets);
  }else if(job<2.5){
    // Wind uses the same open arc and broken wake as the course.
    let tail=pow(.5+.5*cos(angle*3.+t*1.341),1.831);
    let vane=trailLine(vec2f(v.x,p.y),vec2f(.0,.984),vec2f(.159,.837));
    let second=trailLine(vec2f(v.x,p.y),vec2f(.0,.855),vec2f(.099,.766));
    line=(rule(r-.965,.0064,aa)*(.364+.636*tail)+tail*rule(r-.884-.041*tail,.019,aa))*smoothstep(.162,.373,v.x);
    mark=rule(vane,.015,aa)+rule(second,.013,aa)*(.632+.33*cos(t*3.78));
    area=field*tail;
  }else{
    // A short apron alignment strip at the warehouse threshold.
    let x=max(v.x,v.y);let y=min(v.x,v.y);
    let oct=max(x-.961,(x+y-1.582)*.707);
    let dash=smoothstep(.406,.469,y);
    let tread=step(.52,fract(5.68*p.x+v.y*2.867));
    line=rule(oct,.0081,aa)*(.241+.729*dash)+rule(oct+.041,.015,aa)*dash;
    mark=rule(v.y-.876,.031,aa)*tread*(1.-smoothstep(.267,.348,v.x));
    area=.12*exp(-abs(oct)*14.)*dash;
  }
  let signal=line+.817*mark;
  let blend=clamp(.556*line+.749*mark+.316*pale,0.,1.);
  let high=mix(base,vec3f(1.98,2.19,2.24),blend*.818);
  let value=base*(area+.04*zoom+flash*.482)+high*signal;
  return vec4f(value,(1.-smoothstep(9.,37.,distance(i.world,frame.eye.xyz)))*(.826+.079*pale));
}`
// Etched paper dart on a transparent card, as small as a wayfinding pin.
// A thin dark backing keeps white facets legible against pale windows.
const fold=/* wgsl */`
fn tri19(p:vec2f,a:vec2f,b:vec2f,c:vec2f)->f32{
 let u=b-a;let v=c-a;
 let q=p-a;
 let det=u.x*v.y-u.y*v.x;
 let x=(q.x*v.y-q.y*v.x)/det;let y=(q.y*u.x-q.x*u.y)/det;
 return min(1.-x-y,min(x,y));
}
@fragment fn fragment(i:Hit)->@location(0) vec4f{
 let p=(i.uv*2.-1.)*vec2f(1.,1.282);
 let p0=vec2f(.816,.65);
 let wing=tri19(p,p0,vec2f(-.84,.104),vec2f(-.142,-.138));
 let second=tri19(p,p0,vec2f(-.142,-.138),vec2f(-.124,-.673));
 let lower=tri19(p,p0,vec2f(.117,-.377),vec2f(-.124,-.673));
 let face=tri19(p,p0,vec2f(.415,-.541),vec2f(.013,-.166));
 let a=max(max(wing,second),max(lower,face));
 let shade=select(select(vec3f(.316,.1,.024),vec3f(1.12,.427,.049),lower>0.),vec3f(2.,1.36,.425),face>0.);
 let tone=select(shade,vec3f(2.,2.,1.53),wing>0.);
 let c=mix(vec3f(.133,.042,.011),tone,smoothstep(-.043,.016,a));
 return vec4f(c,smoothstep(-.084,-.023,a));
}`
const palette=[
  [2.71,1.207,.117,1],[2.61,.657,1.219,1],[.247,1.974,2.527,1],[1.643,.677,2.99,1]
]
export function wayfinding(root,look){
 const data=new Float32Array(8),change=d=>d.set(data,16)
 const tile=mount(root,new T.PlaneGeometry(2.428,2.428),film('landing',wgsl,{add:true,change,layer:1}))
 const pin=mount(root,new T.PlaneGeometry(.277,.266),film('paper-pin',fold))
 const glints=mount(root,moteSeeds(39,219),cloudMaterial('wayfinding',`
   let job=mat.extra[0].x;let progress=mat.extra[0].y;
   let a=6.283185*r.y+t*.186;
   let age=fract(t*(.296+.376*r.z)+r.x);
   let radius=.844+.109*r.z+.032*sin(age*3.141);
   centre=vec3f(sin(a)*radius,cos(a)*radius,age*age*.368+.036);
   let spark=pow(max(0.,sin(age*3.141592)),1.614);
   opacity=spark*(.376+.084*cos(t*5.+r.y*31.));
   extent=vec2f(.014+.034*r.z);
   hue=mix(mat.extra[1].rgb,vec3f(3.783,2.357,.98),r.x*.54);
 `,twinkle,{change}))
 tile.add(glints)
 const trailData=new Float32Array(4)
 const trail=mount(root,moteSeeds(62,732),cloudMaterial('delivery',`
    let f=mat.extra[0].x;
    let p=clamp((f-.21*r.z)*1.279,.0,1.);
    let phi=6.283185*r.y+p*(1.14+r.x);
    let rad=(.07+.413*p)*(.49+.54*r.z);
    centre=vec3f(cos(phi)*rad,p*(.351+r.x*.344)-.226*p*p,sin(phi)*rad);
    extent=vec2f(.012+r.z*.051)*(.489+.51*sin(p*3.142));
    hue=mix(vec3f(.123,2.08,1.92),vec3f(4.59,2.261,.378),step(.41,r.x));
    turn=phi;
    opacity=sin(3.141592*p)*(.53+.39*r.y);
 `,twinkle,{change:d=>d.set(trailData,16)}))
 return (ctx,take,book)=>{
    const {id,target,stage,clock,gate,photo,progress,visible}=ctx
    tile.visible=!!target&&gate===null&&!photo&&visible&&target!=='west'&&target!=='north'
    pin.visible=visible&&!photo&&!progress&&(target==='desk'||target==='dispatch')
    if(tile.visible){
       const o=locations[target],kind=o.aim?1:target==='launch'?2:id==='relay'?3:0
       const y=target==='desk'||target==='pages'?.061:(o.y||0)+.024
       const heading=o.aim?Math.atan2(o.aim.x-o.x,o.aim.z-o.z):kind===2?quay.yaw:0
       tile.position.set(o.x,y,o.z)
       tile.rotation.set(-Math.PI*.5,heading+Math.PI,0,'YXZ')
       tile.scale.setScalar(kind===1?1.439:kind===2?1.714:kind===3?1.19:.846)
       data[0]=kind;data[1]=progress;data.set(palette[kind],4)
       glints.visible=kind!==3
    }
    if(pin.visible){
       const who=contacts[target]
       pin.position.set(take?book.position.x:who.x,take?1.62:2.062,take?book.position.z:who.z)
       pin.position.y+=Math.sin(clock*2.57)*.037
       pin.quaternion.copy(look.cam.quaternion)
       pin.rotateZ(.097*Math.cos(clock*2.66))
    }
    trail.visible=book.visible&&progress>.02&&progress<.994&&id==='parcel'&&stage!=='brief'
    if(trail.visible){
      trail.position.copy(book.position)
      trail.position.y+=.123
      trailData[0]=progress
    }
 }
}
