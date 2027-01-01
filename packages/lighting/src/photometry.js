/**
 * One 64-byte record per light shared by opaque BRDFs, forward shading,
 * glass, and integrated participating media.
 *
 * sphere.w = reach in metres.
 * lumens.w = 0 isotropic point, 1 cutoff lantern, 2 dipped beam,
 *            3 rectangular area emitter, 4 narrow bar.
 * profile  = (inner cosine, scattering, horizontal half-width, vertical half-width).
 * Negative scattering tags an analytic cone, bypassing froxels.
 */
export const maxLights = 768;
export const tile = 16;
export const maxPerTile = 48;

export const lightData = /* wgsl */ `
struct Light { sphere:vec4f, lumens:vec4f, axis:vec4f, profile:vec4f, }
struct Bundle { n:vec4u, value:array<Light>, }
struct Tile { count:u32, index:array<u32,${maxPerTile}> }
const edgeSize=${tile}u;
fn evalLightProfile(lamp:Light,outgoing:vec3f,d:f32)->f32{
 let typeId=lamp.lumens.w;
 if(typeId<.5){return 1.;}
 let cosTheta=dot(lamp.axis.xyz,outgoing);
 if(cosTheta<=lamp.axis.w){return .0;}
 let shape=smoothstep(lamp.axis.w,lamp.profile.x,cosTheta);
 if(typeId<1.5){
   // Broad asymmetric road lantern with luminous core and soft falloff.
   let span=dot(outgoing.xz,vec2f(-lamp.axis.z,lamp.axis.x));
   return shape*(.76+.39*smoothstep(.0,.054,abs(span)));
 }
 // Dipped-beam pattern defined in the headlamp frame.
 let right=normalize(vec3f(lamp.axis.z,0.,-lamp.axis.x));
 let up=cross(lamp.axis.xyz,right);
 let rcp=1./max(.03,cosTheta);
 let xy=vec2f(dot(outgoing,right),dot(outgoing,up))*rcp;
 let x=xy.x/lamp.profile.z;
 let shelf=.037+.039*smoothstep(-.5,.29,-x);
 let cutoff=1.-smoothstep(shelf-.033,shelf+.045,xy.y);
 let y=(xy.y+.044)/lamp.profile.w;
 let focus=exp2(-1.317*x*x-1.071*y*y);
 let spread=exp2(-.477*x*x-.378*y*y);
 let nearField=smoothstep(.045,.519,d);
 return nearField*shape*(.669*focus+.331*spread)*(.033+.967*cutoff);
}
fn evalLightIntensity(lamp:Light,toLight:vec3f,d2:f32)->f32{
 let reach=lamp.sphere.w;
 let f=d2/(reach*reach);
 let k=max(.0,1.-f*f);
 // Forward/character approximation for extended emitters by projected solid angle.
 if(lamp.lumens.w>2.5){
    let area=4.*lamp.axis.w*lamp.profile.w;
    return k*k*max(0.,-dot(lamp.axis.xyz,toLight))*area/(.337*area+d2);
 }
 let weight=evalLightProfile(lamp,-toLight,sqrt(d2));
 let cutoff=select(.356,2.8,lamp.lumens.w>1.5);
 return weight*k*k/(cutoff+d2);
}
`;

export const tiled = lightData + /* wgsl */ `
fn binFor(p:vec2u)->u32{
 return p.x/edgeSize+(p.y/edgeSize)*((u32(frame.screen.x)+edgeSize-1u)/edgeSize);
}
`;
