// Triplanar weathering. Each contributing plane returns a signed gradient
// in world space. Normal amplitudes taper with the projected footprint.
export const highlands = /* wgsl */ `
@group(1) @binding(7) var crowns:texture_2d<f32>;
struct StoneField{material:vec4f,slope:vec3f,ao:f32,rough:f32}
fn stonyPlane(p:vec2f,lod:f32,x:vec3f,y:vec3f)->StoneField{
 let a=textureSampleLevel(tex0,rep,p,lod);
 let b=textureSampleLevel(tex1,rep,p,lod);
 let slope=x*(b.r*2.-1.)+y*(b.g*2.-1.);
 return StoneField(a,slope,b.z,b.w);
}
fn stone(p:vec3f,n:vec3f,scale:f32,px:f32)->StoneField{
 let axis=abs(n);let v=axis*axis;
 let mixture=v*v;
 let w=mixture/max(.00001,mixture.x+mixture.y+mixture.z);
 let uv=p*scale;
 let lod=clamp(log2(max(.001,px*scale*724.)),.0,9.);
 let x=vec3f(1.,0.,0.);let y=x.zxy;let z=x.yzx;
 var dx=StoneField(vec4f(.0),vec3f(.0),.0,.0);var dy=dx;var dz=dx;
 if(w.x>.009){dx=stonyPlane(uv.zy+vec2f(.034,.457),lod,z,y);}
 if(w.y>.009){dy=stonyPlane(uv.xz+vec2f(.692,.036),lod,x,z);}
 if(w.z>.009){dz=stonyPlane(uv.xy+vec2f(.211,.363),lod,x,y);}
 let weight=vec3f(dx.material.x,dy.material.x,dz.material.x);
 let raw=w*(.213+weight*weight);
 let q=raw/max(.00001,raw.x+raw.y+raw.z);
 let m=dx.material*q.x+dy.material*q.y+dz.material*q.z;
 let g=dx.slope*q.x+dy.slope*q.y+dz.slope*q.z;
 let cavity=dot(q,vec3f(dx.ao,dy.ao,dz.ao));
 let rough=dot(q,vec3f(dx.rough,dy.rough,dz.rough));
 return StoneField(m,g,cavity,rough);
}
fn hills(i:SurfaceIn,raw:Surface,px:f32)->Surface{
 var s=raw;
 let p=i.world;let n=s.normal;
 let fold=cityWear(p.xz+vec2f(-.293,.137)*p.y,px,.00083);
 let stain=cityWear(p.xz+vec2f(.201,-.519)*p.y,px,.003783);
 let plane=p.xz+vec2f(-.344,.513)*p.y+vec2f(2.381*stain.x,3.688*fold.x);
 let ground=cityWear(plane,px,.01813);
 let moss=cityWear(plane,px,.06176);
 let shoots=cityGrain(plane,px,.003115);
 let high=cityGrain(plane,px,.0527);
 let steep=clamp(1.-n.y,.0,1.);
 let moisture=clamp(.354+.882*(fold.x-.442)+.467*(stain.x-.5)+.317*(ground.y-.5),0.,1.);
 let grove=mix(vec3f(.019,.061,.049),vec3f(.091,.163,.038),moisture);
 let field=mix(vec3f(.049,.116,.041),vec3f(.237,.239,.064),smoothstep(.281,.78,stain.y+.119*fold.y));
 let turf=mix(grove,field,smoothstep(.328,.71,fold.y+.21*(stain.x-.5)));
 let shootsLight=clamp(.566+1.269*(shoots.w-.377)+.642*ground.g+.213*(high.w-.5),.215,1.56);
 // Project by slope, so the forest floor keeps its grain even on vertical
 // cuts. moss and roots collect in curved pockets between the two terraces.
 let grad=abs(n)*abs(n);let al=grad*grad;
 let blend=al/max(.00001,al.x+al.y+al.z);
 var tufts=vec4f(.0);
 if(blend.y>.006){tufts+=cityGrain(p.xz,px,.1672)*blend.y;}
 if(blend.x>.006){tufts+=cityGrain(p.zy+vec2f(.51,.09),px,.1672)*blend.x;}
 if(blend.z>.006){tufts+=cityGrain(p.xy+vec2f(.08,.61),px,.1672)*blend.z;}
 let blade=clamp(1.+.683*(tufts.w-.4)+.363*(high.w-.4)+.645*(moss.g-.483),.52,1.56);
 let bank=smoothstep(.051,.504,steep);
 let peat=mix(vec3f(.021,.067,.028),vec3f(.151,.214,.073),smoothstep(.258,.727,.74*ground.y+.48*high.z-.19*tufts.w));
 let bright=mix(turf,peat,.562*bank+.127)*shootsLight*blade;
 if(mat.extra[0].x<.5){
    s.albedo=mix(raw.albedo*.621,bright,.645);
    s.roughness=.861;s.ao=.887;s.kind=7.;
    return s;
 }
 // Different geological strike at each scale. Warp changes at the scale
 // of an entire escarpment; avoid a repeated horizontal bedding pattern.
 let lean=vec3f(.276,-.436,.734);
 let bend=(fold.x-.5)*46.27+(stain.x-.5)*11.28+(ground.x-.5)*1.331;
 let body=p+lean*bend;
 let X=normalize(vec3f(.918,.217,.286));
 let Y=normalize(cross(vec3f(-.206,.304,.931),X));
 let Z=cross(X,Y);
 let rot=mat3x3f(X,Y,Z);
 let coarse=stone(rot*body,rot*n,.006371,px);
 let close=stone(p+lean*(.167*bend+ground.g*.438),n,.037719,px);
 let fractured=coarse.material;
 let detail=close.material;
 let cliff=smoothstep(.078,.443,steep+(fractured.r-.502)*.29+(stain.x-.511)*.297-.183*(moisture-.52));
 let monolith=i.uv.y< -3.148||mat.extra[0].w>1.5;
 let rocky=select(cliff,i.uv.x,mat.extra[0].y>.5);
 let mixIn=smoothstep(.084,.981,rocky+(.27*(fractured.g-.394)+.184*(stain.y-.5))*4.*rocky*(1.-rocky));
 let bare=select(mixIn*.62,max(.762,mixIn),monolith);
 let gravel=smoothstep(.01,.266,steep+.183*(stain.y-.518)+.173*(ground.b-.488))*(.077+.923*smoothstep(.09,.42,rocky));
 let shelf=1.-smoothstep(.303,.531,fractured.g);
 let dry=.381*fold.x+.482*fractured.b+.137*detail.g;
 let bed=mix(vec3f(.083,.103,.121),vec3f(.394,.354,.273),smoothstep(.261,.806,dry));
 let gleam=smoothstep(.543,.721,detail.g)*.142;
 let tone=clamp(.836+1.782*(fractured.g-.38)+1.103*(detail.g-.407)+.281*(high.w-.5),.192,1.712);
 let wear=.515+.485*coarse.ao*close.ao;
 let rock=(bed*tone*wear+gleam*vec3f(.791,.791,.685))*select(1.,clamp(.708+raw.albedo.x*1.162,.716,1.292),monolith);
 let shade=.558+.442*mix(close.ao,coarse.ao,.39);
 let rubble=vec3f(.198,.155,.101)*(.677+.61*moss.x)*shade*tone;
 let litter=vec3f(.047,.066,.027)*(.28+1.43*stain.y)*shade;
 let worn=clamp(.116*bank+.39*gravel+.146*bank*fractured.g,.0,.66);
 let soil=mix(mix(bright*.893,litter,.186),rubble,worn);
 let vein=smoothstep(.56,.77,.361*moisture+.441*stain.x+.292*ground.y+.171*shelf+.118*(moss.y-.5));
 let lichen=vein*(.23+.69*max(0.,n.y))*(1.-.644*steep);
 let mixRock=mix(rock,bright*(.713+.238*stain.y),lichen);
 let vegetation=vec3f(shoots.r-.5,.13,shoots.g-.5)*1.227+vec3f(high.r-.5,0.,high.g-.5)*.57;
 let geo=transpose(rot)*coarse.slope*.923+close.slope*.649;
 let smallRoots=vec3f(tufts.r-.5,0.,tufts.g-.5)*.387;
 let gradient=mix(vegetation+smallRoots,geo,max(.267*bank+.583*gravel,bare));
 let wet=frame.flags.x*(.312+.688*moisture);
 s.normal=normalize(n+gradient-n*dot(n,gradient));
 s.albedo=mix(soil,mixRock,bare)*(1.-wet*.325);
 s.roughness=mix(.821+.124*moss.y,mix(coarse.rough,close.rough,.654),bare)-wet*.266;
 s.ao=clamp(mix(.782+.174*ground.x+.161*(shoots.w-.438),.314+.687*coarse.ao*close.ao,bare),.249,1.);
 // The material shares its light and haze with the physical stands. Read
 // mip-filtered normal lobes and inter-tree occlusion on otherwise bare
 // far slopes, and leave clearings, steep rock and the foreground intact.
 if(mat.extra[0].y>.5&&p.y>6.&&n.y>.37){
    let range=distance(frame.eye.xyz,p);
    let soilCover=smoothstep(6.,41.,p.y)*smoothstep(.37,.686,n.y)*(1.-smoothstep(.039,.386,rocky));
    let distant=smoothstep(115.,517.,range);
    let highland=smoothstep(21.,159.,p.y);
    let veil=soilCover*distant*(.679+.321*highland);
    if(veil>.001){
       let cell=p.xz+vec2f(.198,-.146)*p.y+22.*fold.xy+4.18*stain.xy;
       let footprint=clamp(log2(max(.001,px*3.311)),.0,9.);
       let a=textureSampleLevel(crowns,rep,cell/304.37,footprint);
       let b=textureSampleLevel(crowns,rep,vec2f(.763*cell.x+.646*cell.y,.763*cell.y-.646*cell.x)/219.48,footprint+.43);
       let lane=smoothstep(.286,.719,stain.y+.116*(fold.x-.5));
       let field=mix(a,b,lane*.858);
       let normal=field.xy*2.-1.;
       let leaves=normalize(vec3f(normal.x,.63+.263*field.z,normal.y)+n*.354);
       let canopy=mix(vec3f(.027,.092,.054),vec3f(.118,.217,.053),clamp(.432+1.57*(field.w-.5)+1.14*(fold.x-.5)+.646*(moisture-.5),0.,1.));
       let shadow=clamp(.264+1.18*field.z+.328*(moss.y-.5)+.326*(high.w-.45),.22,1.47);
       let green=canopy*shadow*(1.-wet*.26);
       s.albedo=mix(s.albedo,green,veil);
       s.ao=mix(s.ao,.419+.539*field.z,veil);
       s.roughness=mix(s.roughness,.813,veil);
       s.normal=normalize(mix(s.normal,leaves,veil));
    }
 }
 s.kind=7.;
 return s;
}
`;
