// Deep-water dispersion with a screen-space filter for projected slopes.
// Six non-harmonic bands carry the open-water normal. Physical displacement
// stays on the boat/wake contract (centimetres) at both shores.
const turn=Math.PI*(3-Math.sqrt(5))
export const spectrum=[
 // wavelength in metres, peak slope, starting phase
 [59.71,.0196,2.517],[36.29,.0221,.699],[21.77,.0227,4.641],
 [13.63,.0258,1.059],[7.81,.0225,3.338],[4.09,.0163,5.871]
].map(([period,peak,start],i)=>{
 const angle=i*turn-.279,x=Math.cos(angle),z=Math.sin(angle)
 const k=Math.PI*2/period
 return {period,peak,start,x,z,kx:k*x,kz:k*z,omega:Math.sqrt(9.81*k)}
})

// Generate two unrolled vec3 packets. The retained power uses each wave's
// own two screen derivatives. Grazing views can still resolve waves crossing
// the frame even when waves moving into the distance are subpixel.
function source(){
 const plane=spectrum.map(w=>({...w,sx:w.peak*w.x,sz:w.peak*w.z,power:.5*w.peak*w.peak}))
 function packet(which,name,bend){
   const val=key=>'vec3f('+plane.slice(which,which+3).map(w=>w[key].toFixed(9)).join(',')+')'
   return `
  let kx${name}=${val('kx')};
  let kz${name}=${val('kz')};
  let dx${name}=kx${name}*gx.x+kz${name}*gx.y;
  let dy${name}=kx${name}*gy.x+kz${name}*gy.y;
  let f${name}=vec3f(1.)/(vec3f(1.)+.103*(dx${name}*dx${name}+dy${name}*dy${name}));
  let keep${name}=f${name}*f${name};
  let arg${name}=kx${name}*p.x+kz${name}*p.y-sec*${val('omega')}+${val('start')}+${bend};
  let phase${name}=cos(arg${name})*keep${name};
  let flow${name}=vec2f(dot(phase${name},${val('sx')}),dot(phase${name},${val('sz')}));
  let loss${name}=dot(vec3f(1.)-keep${name}*keep${name},${val('power')});
  let crest${name}=dot(sin(arg${name})*keep${name},vec3f(.53,.437,.371));`
 }
 return `
 fn tideSwell(p:vec2f,gx:vec2f,gy:vec2f,sec:f32,sheet:vec4f,lane:vec4f,eddy:vec4f,strength:f32)->vec4f{
  // Current bands advect phase but never translate the seabed. Independent
  // phase offsets prevent the six trains from forming one repeatable grid.
  let drift=sheet.rga-vec3f(.5);
  let crosswind=lane.gar-vec3f(.5);
  let swirl=eddy.rga-vec3f(.5);
  ${packet(0,'L','vec3f(4.11,-3.79,4.66)*drift+crosswind*vec3f(-6.83,6.12,7.33)+swirl.yzx*vec3f(3.92,4.83,-5.66)')}
  ${packet(3,'S','vec3f(-6.24,6.95,5.87)*crosswind.zxy+drift.yzx*vec3f(5.42,-4.88,-5.81)+swirl*vec3f(-5.74,5.93,7.13)')}
  // Include the continuous directional spread of the wind tile. After
  // projection only a few long swells may survive. Without this spread,
  // their interference reduces to a lattice at oblique camera angles.
  let flow=.743*(flowL+flowS)+.154*swirl.xy;
  let crest=.749*crestL+.688*crestS+1.86*swirl.z;
  let missing=.552*(lossL+lossS)+.000954*(1.-keepL.z);
  return vec4f(flow*strength,crest,missing*strength*strength);
 }
 fn tideGloss(riffle:f32,capillary:f32,detail:f32,micro:f32,variance:f32,river:f32)->f32{
  // Normal slopes are encoded in RG, not XYZ. A mip holds their mean,
  // so reconstruct the lost second moment per band (base E[|RG-.5|²]
  // measured as .0399). Add it in GGX alpha² space, not to roughness.
  let local=mix(.052+.155*riffle,.149,river)+.019*capillary;
  let gust=.214+1.078*riffle;
  let unresolved=1.-detail*detail;
  let wind=.0399*(.06658*unresolved+.005329*(1.-micro*micro))*gust*gust;
  let chop=.00202*unresolved+wind+variance;
  let alpha=local*local;
  let rough=sqrt(sqrt(alpha*alpha+chop*mix(1.,.327,river)));
  // Roll the outlying gusts into the water lobe below the foam response.
  let tail=max(0.,rough-.264);
  return min(rough,.264)+tail/(1.+14.*tail);
 }
 fn tideScatter(V:vec3f,L:vec3f,crest:f32,rough:f32,river:f32)->vec3f{
  // Thin crests transmit light toward the camera. Opposing the sun shows
  // the strongest effect, and a flat or deeply shadowed sea stays dark.
  let forward=max(.0,-dot(V,L));
  let rim=smoothstep(.098,1.077,crest)*(.057+.943*forward*forward);
  return vec3f(.005,.117,.073)*rim*(.578+rough*2.48)*(1.-.747*river);
 }
 fn tideSunPath(V:vec3f,L:vec3f,N:vec3f,crest:f32,rough:f32,micro:f32,fine:f32)->f32{
  // A narrow half-vector lobe follows the moving, *filtered* normal at
  // sea. Only the short capillary flash uses the close texture band.
  let h=normalize(L+V+vec3f(0.,.0001,0.));
  let error=max(0.,1.-dot(h,N));
  let spark=exp2(-error*mix(15460.,10540.,smoothstep(.122,.295,rough)));
  let facet=.287+2.817*smoothstep(-.41,.787,crest);
  let glint=max(.0,1.-dot(reflect(-V,N),L));
  let fineFlash=exp2(-glint*2140.)*smoothstep(.29,.769,fine);
  return spark*facet*(1.-.693*micro)+.729*fineFlash*micro;
 }
 fn tideLagoon(sediment:vec3f,reef:f32,sand:f32,pier:f32,path:f32,salt:f32)->vec3f{
  // Preserve the mineral differences under water. A reef or pale sand
  // deposit is visible through a shorter column than a deep harbour wall.
  let shallows=salt*(1.-smoothstep(.43,5.36,path));
  let shore=mix(sediment,vec3f(.307,.362,.244),.787*sand);
  let rock=mix(shore,vec3f(.156,.296,.219),.628*reef);
  return mix(sediment,rock,shallows)*(1.-.376*pier);
 }
 fn tideColumn(bed:vec3f,trans:vec3f,bodyTint:f32,river:f32)->vec3f{
  let ocean=mix(vec3f(.0038,.055,.126),vec3f(.006,.111,.176),bodyTint);
  let abyss=mix(ocean,vec3f(.009,.078,.105),river);
  let jade=(1.-trans.r)*trans.g*(1.-river);
  return mix(abyss,bed,trans)+vec3f(.0,.088,.033)*jade;
 }
 `
}
export const swellWGSL=source()

// A periodic wind tile with a spread of slopes at each spatial scale.
// A new random azimuth for each frequency can by chance put most of the
// long waves on just one axis. Pair each wave with a phase-independent
// quarter turn so both slope directions get the same energy at every mip.
export function windBands(seed,n){
 const sin=new Float32Array(n),cos=new Float32Array(n)
 for(let i=0;i<n;i++){sin[i]=Math.sin(i*Math.PI*2/n);cos[i]=Math.cos(i*Math.PI*2/n)}
 const bands=[]
 for(const [lo,hi,pairs,energy] of [[2.1,5.5,12,.212],[5.5,10.5,18,.224],[10.5,19.5,24,.269],[19.5,32.5,30,.295]]){
   const peak=Math.sqrt(energy*.03996/pairs)
   // Select unique lattice modes. The opposite wave and negative phases
   // don't add independent directions, so only enumerate one quadrant.
   const candidates=[]
   for(let a=1;a<hi;a++)for(let b=1;b<hi;b++){
    const k=Math.hypot(a,b)
    if(k>=lo&&k<hi)candidates.push([a,b,k])
   }
   for(let i=0;i<pairs;i++){
     const index=Math.floor(seed()*candidates.length)
     const [a,b,k]=candidates[index]
     candidates[index]=candidates[candidates.length-1];candidates.pop()
     for(const [x,z] of [[a,b],[b,-a]])bands.push({x,z,ax:peak*x/k,az:peak*z/k,level:.661*peak,phase:Math.floor(seed()*n)})
   }
 }
 const X=new Float32Array(n),Z=new Float32Array(n),H=new Float32Array(n)
 function row(y){
  X.fill(0);Z.fill(0);H.fill(0)
  for(let i=0;i<bands.length;i++){
    const {x,z,ax,az,level,phase}=bands[i]
    let p=(phase+y*(z+n))%n
    for(let j=0;j<n;j++){
     const s=sin[p]
     X[j]+=s*ax
     Z[j]+=s*az
     H[j]+=cos[p]*level
     p+=x;if(p>=n)p-=n
    }
  }
 }
 return {row,X,Z,H}
}
