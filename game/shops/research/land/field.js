// A deterministic, metric field shared by meshing, placement and gameplay.
// The landform is built from an asymmetric chain of spurs, not a radial cone.
export const TAU=Math.PI*2;
export const limit=(n,l=0,h=1)=>Math.min(h,Math.max(l,n));
export const mix=(a,b,t)=>a+(b-a)*t;
export function ramp(a,b,x){
 const t=limit((x-a)/(b-a));return t*t*(3-2*t);
}
export function hash(x,z,seed=0){
 let h=Math.imul(x,1597334677)^Math.imul(z,3812015801)^Math.imul(seed,1103515245);
 h=Math.imul(h^(h>>>16),0x7feb352d);
 h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
export function random(seed){
 let i=0;
 return ()=>hash(i++,seed,401);
}
export function noise(x,z,seed=0){
 const i=Math.floor(x),j=Math.floor(z);
 let a=x-i,b=z-j;
 a*=a*(3.-2.*a);b*=b*(3.-2.*b);
 return mix(mix(hash(i,j,seed),hash(i+1,j,seed),a),mix(hash(i,j+1,seed),hash(i+1,j+1,seed),a),b);
}
const ranges={
 // [centre X, centre Z, span X, span Z, elevation, shear, edge falloff]
 ridge:[
  [-.442,.061,.436,.581,.769,-.36,.786],
  [-.084,-.21,.609,.427,.516,.36,.76],
  [.213,-.114,.514,.61,1.,-.16,.843],
  [.506,.039,.386,.439,.643,.32,.772],
  [-.287,.347,.253,.28,.356,.27,.736],
  [.061,.295,.22,.31,.439,-.62,.71]
 ],
 headland:[
  [.367,-.093,.574,.678,1.,-.42,.623],
  [.034,-.243,.444,.41,.689,-.31,.692],
  [-.477,.129,.383,.542,.364,.41,.841],
  [-.176,.306,.363,.347,.339,.51,.71],
  [.571,.322,.293,.246,.565,-.53,.715]
 ],
 terrace:[
  [-.431,-.356,.393,.521,.731,-.29,.891],
  [.135,-.337,.633,.62,1.,.14,.85],
  [.564,-.151,.38,.58,.73,-.12,.871],
  [-.394,.169,.412,.348,.382,.27,.947],
  [.074,.277,.513,.269,.298,-.28,.813]
 ],
 crag:[
  [-.596,-.129,.27,.53,.588,.45,.569],
  [-.177,.112,.41,.538,1.,-.227,.595],
  [.217,-.199,.291,.475,.747,.46,.617],
  [.48,.08,.265,.449,.881,.287,.572],
  [.717,-.082,.176,.322,.574,-.49,.518]
 ]
};
export const landProfiles=Object.freeze(Object.keys(ranges));

export function landField(options={}){
 const {seed=1,w=144,d=106,h=32,profile='ridge',pads=[]}=options;
 if(![w,d,h].every(t=>Number.isFinite(t)&&t>0)||!Number.isFinite(seed))throw Error('Invalid terrain dimensions');
 if(!Object.hasOwn(ranges,profile))throw Error('Unknown land profile '+profile);
 const key=seed|0,r=random(key+472);
 const flip=r()<.47?-1:1;
 const chain=ranges[profile].map(row=>{
   const [x,z,u,v,y,k,curve]=row;
   return [(x+(r()-.5)*.084)*flip,z+(r()-.5)*.091,1/(u*(.93+.17*r())),1/(v*(.92+.18*r())),
           y*(.927+.14*r()),flip*(k+(r()-.5)*.297),curve];
 });
 const wall=profile==='crag',quiet=profile==='terrace';
 const coastShift=r()*.197;
 const fine=Math.min(w,d)*.0083;
 const edge=Math.min(1,Math.min(w,d)/66);
 const base=Math.min(2.68,h*.081),bottom=-Math.min(5.5,2.52+h*.055);
 const padsPrepared=pads.map(p=>({...p,c:Math.cos(p.yaw||0),s:Math.sin(p.yaw||0)}));
 function shape(x,z){
   let u=x*2/w,v=z*2/d;
   if(Math.abs(u)>=1||Math.abs(v)>=1)return bottom;
   // Distort long contours using several independent scales. The drainage
   // gullies follow the underlying grain instead of the triangulation.
   const warp=noise(u*2.16+.141,v*2.372+.684,key+7)-.5;
   const fold=noise(u*3.314-.271,v*2.56-.38,key+173)-.5;
   const block=noise(u*7.14+.76,v*6.84-.849,key+17)-.5;
   const pebble=noise(x*.296+z*.084,z*.229-x*.092,key+71)-.5;
   const centerline=.095*Math.sin(3.81*u+coastShift*11);
   const border=Math.max(Math.abs(u),Math.abs(v));
   const bound=1.-ramp(.791,.999,border);
   const U=u+(.173*warp+.067*block)*bound;
   const V=v+(.251*fold+.084*block+centerline)*bound;
   const cut=Math.sqrt(U*U+V*V*1.113);
   const fjord=.127*Math.max(0.,1.-Math.abs(3.51*(U+.169)+1.24*(V-.639)))*ramp(.26,.817,V);
   const island=.882-cut+.091*warp+.071*block+.019*pebble-fjord;
   const shore=Math.min(island,.953-border);
   if(shore<-.148)return bottom;
   // Submerged apron, tide-pool notches and a bench above high water.
   const high=ramp(.017,.184,shore);
   const flat=mix(bottom,.144,ramp(-.124,.017,shore));
   const pocket=1-ramp(.016,.099,Math.abs(.031+block+.298*pebble));
   const beach=flat+high*base+(.413*block+.438*pebble-.62*pocket)*ramp(-.05,.035,shore);
   if(shore<-.012)return beach;
   let peak=0;
   for(let j=0;j<chain.length;j++){
     const a=chain[j],dx=U-a[0],dz=V-a[1],cx=(dx+a[5]*dz)*a[2],cz=dz*a[3];
     const r2=cx*cx+cz*cz;
     if(r2>=1)continue;
     const body=1.-Math.sqrt(.012+.988*r2);
     const y=a[4]*Math.pow(Math.max(0,body),a[6]);
     const bridge=Math.min(peak,y,Math.max(0,.167-Math.abs(y-peak)));
     peak=Math.max(peak,y)+bridge*bridge*1.164;
   }
   const ledge=ramp(.041,.21,shore);
   const drop=ramp(.451,.79,V+.39*block);
   const band=ramp(-.29,.186,warp-.436*fold+.277*block);
   const slope=quiet?.047:wall?.157:.102;
   const cliff=slope*(.33+.413*band+.73*drop)*ramp(.104+.053*fold,.204+.053*fold,shore);
   const run=noise(U*11.4+V*3.8+fold,V*5.71,key+121)-.5;
   const scarp=1.-Math.abs(2.*run);
   const erosion=(.117*fold+.136*block+.065*(scarp-.5)+.048*pebble)*ledge;
   const spine=peak*(.892+.29*warp+.126*fold+.084*block)*ramp(.032,.327,shore);
   const body=Math.max(0,cliff+.057*ledge+erosion+spine);
   const raw=beach+h*body;
   // Along-strike erosion has no repeating phase tied to altitude.
   const fan=noise(.049*x+.018*z+fold,.029*z-.021*x+warp,key+617)-.5;
   const face=ledge*(.249+.714*band)*ramp(1,8,raw);
   const shelf=(fan*1.47+block*.61-.247*fold)*face;
   const channel=ramp(.83,.988,scarp)*face*(.422+.988*drop)*fine;
   return Math.max(bottom,raw+shelf-channel);
 }
 // Normalise the principal peak independently of the requested LOD.
 let top=0,cx=0,cz=0;
 for(let i=1;i<27;i++)for(let j=1;j<19;j++){
   const x=w*(i/27-.5),z=d*(j/19-.5),y=shape(x,z);
   if(y>top){top=y;cx=x;cz=z;}
 }
 for(let j=0;j<4;j++){
   const x0=cx,z0=cz,R=Math.max(w/26,d/19)*Math.pow(.51,j);
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
     const x=x0+R*a,z=z0+R*b,y=shape(x,z);
     if(y>top){top=y;cx=x;cz=z;}
   }
 }
 const scale=h/Math.max(1.,top);
 function height(x,z){
   const raw=shape(x,z);
   let y=raw<=0?raw:raw*scale;
   if(y>.978*h)y=h*(.978+.022*Math.tanh((y/h-.978)/.022));
   for(const p of padsPrepared){
     const dx=x-p.x,dz=z-p.z;
     const qx=Math.abs(p.c*dx-p.s*dz)-p.w*.5;
     const qz=Math.abs(p.s*dx+p.c*dz)-p.d*.5;
     const dist=Math.hypot(Math.max(0,qx),Math.max(0,qz));
     y=mix(p.y,y,ramp(0,Math.max(.01,p.blend??3.5),dist));
   }
   return y;
 }
 function canopy(x,z,y,up){
   if(y<.37||up<.482)return 0;
   for(const p of padsPrepared){
     const dx=x-p.x,dz=z-p.z;
     if(Math.abs(p.c*dx-p.s*dz)<p.w*.5+1.3&&Math.abs(p.s*dx+p.c*dz)<p.d*.5+1.3)return 0;
   }
   const stand=noise(x*.034-z*.038,z*.06+x*.016,key+509);
   const light=noise(x*.078,z*.089,key+277);
   const stand2=noise(x*.012+z*.009,z*.021-x*.011,key+785);
   const p=ramp(.232,.701,.504*stand+.158*light+.422*stand2);
   const sand=ramp(.45,2.619*edge,y);
   const slope=ramp(.5,.79,up);
   const cover=(wall?.792:1.)*(.173+.845*p);
   return limit(sand*cover*(.18+.82*slope));
 }
 return {seed:key,w,d,h,profile,height,canopy,summit:{x:cx,y:h,z:cz},bottom};
}
