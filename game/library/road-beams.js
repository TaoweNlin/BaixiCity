// Integrate along the actual lamp stations once. The interpolated weights
// are in road space so they also follow bends, ramps and offset bus lanes.
export function lampTrack(length,radius,stations,closed=false){
 if(!stations.length)return null
 const count=Math.ceil(length*2),n=count+1,p=new Float32Array(n*3)
 for(const {s,side} of stations){
    const k=side<0?0:side>0?1:2
    const width=side===0?7.17:radius>6?6.68:5.622
    const lo=Math.floor((s-width*2.45)*2),hi=Math.ceil((s+width*2.45)*2)
    for(let j=lo;j<=hi;j++){
       if(!closed&&(j<0||j>count))continue
       const offset=j*.5-s
       const at=(closed?(j%count+count)%count:j)*3+k
       p[at]+=Math.exp(-offset*offset/(width*width))
    }
 }
 if(closed)p.set(p.subarray(0,3),3*count)
 return (a,at)=>{
    const i=3*Math.min(count,Math.max(0,Math.round(2*at)))
    a.push(p[i],p[i+1],p[i+2],radius)
 }
}
export const streetLampWGSL=/* wgsl */`
 if(highway&&road&&i.finish.w>.5){
    let side=i.uv.x*2.;
    let radius=i.finish.w;
    let axis=max(1.,radius-select(1.53,3.134,radius>9.));
    let reach=select(.226,.176,radius>5.9);
    let footprintDelta=vec3f(side+axis,side-axis,abs(side)-3.857)*reach;
    let falloff=exp(-footprintDelta*footprintDelta);
    let beams=dot(i.finish.xyz,falloff);
    let colour=mix(vec3f(1.,.553,.234),vec3f(1.,.704,.426),smoothstep(5.,10.,radius));
    let visibility=smoothstep(37.,123.,d);
    let ink=select(.178,.301,lane)*select(.729,1.,radius>5.84);
    let spill=(ink*beams+.0048)*up*visibility*(1.-.177*film);
    s.emission+=colour*spill*(frame.clock.y+frame.clock.z*.187);
 }`
