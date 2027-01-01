import {profiles} from '../../metro/profiles.js'

// A section is the exact generating curve of a translational extrusion.
// Millimetres on a plane normal to the edge. The last value is the back
// wall, measured on the same projection ray as the outer skin.
const sections=[
 // Two pressed steel returns close over a recessed weather seal.
 [[0,-3.9,-5],[.96,-3.9,-5],[1.29,-3.59,-5],[1.81,-1.68,-5],[2.65,-.69,-5],[4.4,-.21,-5],[8,-.01,-5],[11,.034,-5],[19,0,-5],[24,0,-5]],
 // Powder-coated bent sheet, with a pressed channel just behind the roll.
 [[0,-1.87,-3],[.85,-.921,-3],[2,-.228,-3],[3.33,0,-3],[5,0,-3],[5.61,-.14,-2.97],[6.18,-.73,-2.83],[6.64,-.81,-2.8],[7.37,-.32,-2.93],[8.31,-.03,-3],[10,0,-3],[18,0,-3]],
 // Broad architectural return and a shadow joint in the cladding.
 [[0,-6.8,-16],[2.8,-4.05,-16],[7,-1.52,-16],[11,-.37,-16],[16,0,-16],[22,0,-16],[24,-.34,-16],[25.3,-2.7,-16],[26.7,-3.6,-16],[28,-3.6,-16],[30,-.75,-16],[32,-.07,-16],[36,0,-16],[56,0,-16]],
 // Aluminium sash, glazing bead, rubber gasket and glass. Glass begins
 // 56 mm from the chart origin, at the authored bay aperture.
 [[0,0,-19],[17,0,-19],[20,-.78,-19],[21,-3.8,-19],[22.7,-4.2,-19],[24,-.49,-19],[27,2.9,-19],[31,4,-19],[40,4,-19],[45,2.9,-19],[48,-.31,-19],[49.5,-6,-19],[52,-4.2,-19],[54,-4.5,-19],[56,-10,-19],[58,-10.5,-19],[71,-10.5,-19],[96,-10.5,-19]]
]
const W=128,H=128,levels=4,sub=8,N=W*sub
const clamp=x=>Math.max(0,Math.min(1,x))
const byte=x=>Math.round(255*clamp(x))
const signed=x=>Math.round(128+127*Math.max(-1,Math.min(1,x)))

// Project a dense, slope-limited Hermite loft onto parallel rays through
// the low surface. The extrusion axis is invariant, so one cross section
// suffices. Do not allocate a duplicate triangle strip along its length.
function loft(controls,z,back){
 const last=controls.length-1,step=controls[last][0]/N
 const sec=i=>(controls[i+1][1]-controls[i][1])/(controls[i+1][0]-controls[i][0])
 const slope=controls.map((_,i)=>{
    const a=sec(Math.max(0,i-1)),b=sec(Math.min(i,last-1))
    return a*b>0?2*a*b/(a+b):0
 })
 let j=0
 for(let i=0;i<=N;i++){
    const x=i*step
    while(j+1<last&&x>controls[j+1][0])j++
    const a=controls[j],b=controls[j+1],width=b[0]-a[0]
    const u=(x-a[0])/width,v=1-u,t=u*u*(3-2*u)
    z[i]=a[1]+(b[1]-a[1])*t+width*u*v*(slope[j]*v-slope[j+1]*u)
    back[i]=a[2]+(b[2]-a[2])*t
 }
 return step
}
export function bakeSections(){
 const data=new Uint8Array(W*H*4)
 const front=new Float32Array(N+1),back=new Float32Array(N+1)
 for(let id=0;id<sections.length;id++){
   const piece=sections[id],step=loft(piece,front,back),gauge=-piece[0][2]
   for(let x=0;x<W;x++){
      let normal=0,visibility=0,bend=0,thickness=0
      for(let k=0;k<sub;k++){
         const i=x*sub+k,p=front[i]
         const a=i===0?front[1]-p:p-front[i-1],b=front[i+1]-p
         const slope=(a+b)/(2*step),nz=1/Math.sqrt(1+slope*slope)
         normal-=slope*nz
         const curvature=(a-b)/(step*step)*nz*nz*nz*2.6
         bend+=curvature/(1+Math.abs(curvature))
         thickness+=clamp((p-back[i])/gauge)
         // The blocked solid angle of an infinite extrusion is delimited
         // by two horizons in its cross section. Integrate cosine-weighted
         // sky between them, in the tilted tangent frame of this sample.
         let left=-slope,right=slope
         for(let j=1;j<=N;j+=1+(j>>4)){
           const l=id===0?Math.abs(i-j):i-j
           if(l>=0)left=Math.max(left,(front[l]-p)/(j*step))
           if(i+j<=N)right=Math.max(right,(front[i+j]-p)/(j*step))
         }
         visibility+=clamp(.5*nz*((1-left*slope)/Math.sqrt(1+left*left)+(1+right*slope)/Math.sqrt(1+right*right)))
      }
      const base=(32*id*W+x)*4
      data[base]=signed(normal/sub)
      data[base+1]=byte(visibility/sub)
      data[base+2]=signed(bend/sub)
      data[base+3]=byte(thickness/sub)
   }
   // Guard bands let the texture bank filter up to eight samples without
   // ever averaging the metal profile with a different extrusion.
   const row=id*32*W*4
   for(let i=1;i<32;i++)data.copyWithin(row+i*W*4,row,row+W*4)
 }
 // A small header outside the sample footprints stores exact bay steps.
 // Mirrors the controller's aperture, independent of building dimensions.
 for(const [i,p] of profiles.entries()){
   const x=Math.round(65535*p[2]),y=Math.round(65535*p[3])
   data.set([x>>8,x&255,y>>8,y&255],i*4)
 }
 return {data,width:W,height:H,sections:sections.length,samples:(N+1)*sections.length,
   controls:sections.reduce((n,p)=>n+p.length,0),scratch:front.byteLength+back.byteLength}
}

// A bank serves both the main and secondary cameras. Reuse one view even
// when a material set is reconstructed before the old one is retired.
const stores=new WeakMap()
// Aggregate stream conversion over this page, including geometry re-uploads.
const charts={uploads:0,vertices:0,ms:0,peakArrayBytes:0}
export function createFormBaker(device,bank){
 let record=stores.get(bank)
 if(!record){
    const t=performance.now(),{data,width,height,sections,samples,controls,scratch}=bakeSections()
    const U=GPUTextureUsage,texture=device.createTexture({label:'型面 · 法线 / 遮蔽 / 曲率 / 厚度',
      size:[width,height],format:'rgba8unorm',mipLevelCount:levels,
      usage:U.TEXTURE_BINDING|U.COPY_DST|U.RENDER_ATTACHMENT})
    try{
       device.queue.writeTexture({texture},data,{bytesPerRow:4*width},[width,height])
       let bytes=0
       for(let i=0;i<levels;i++)bytes+=4*(width>>i)*(height>>i)
       const view=texture.createView()
       record={device,texture,view,refs:0,meta:{width,height,levels,bytes,sections,samples,controls,
          uploadBytes:data.byteLength,peakArrayBytes:data.byteLength+scratch,temporaryBytes:0,bakeMs:performance.now()-t}}
       bank.pending.push(texture);bank.bytes+=bytes;stores.set(bank,record)
    }catch(e){texture.destroy();throw e}
 }
 if(device!==record.device)throw Error('Form atlas belongs to a different device')
 record.refs++
 let live=true
 function dispose(){
    if(!live)return
    live=false
    if(--record.refs)return
    const i=bank.pending.indexOf(record.texture)
    if(i>=0)bank.pending.splice(i,1)
    bank.bytes-=record.meta.bytes
    record.texture.destroy()
    stores.delete(bank)
 }
 return {view:record.view,dispose,stats:()=>({...record.meta,refs:record.refs,bytes:record.refs?record.meta.bytes:0,vehicle:{...charts}})}
}

// Packed U is unused on opaque paint. V carries cabin illumination.
// The source geometry, dashboard, glass, decals, tyres and mirrors stay intact.
const metal=k=>k===1||k===2||k===17||k===32
export function stampVehicle(stream,start,g,stride=8){
 const {partKind:kind,normal}=g.attributes,idx=g.index?.array
 if(!kind||!idx)return 0
 const n=kind.count,tags=kind.array,begin=performance.now()
 let count=0
 for(let i=0;i<n;i++)if(metal(tags[i]))count++
 if(!count)return 0
 // Each interior neighbour occurs twice in an indexed manifold fan.
 // The two unmatched neighbours locate open edges without a triangle map.
 const border=new Uint32Array(n),dist=new Float32Array(n)
 for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2]
    if(!metal(tags[a]))continue
    border[a]^=b^c;border[b]^=a^c;border[c]^=a^b
 }
 // Closed guide rings repeat their first column. Suppress that seam when
 // both position and normal agree, preserving hard boundaries.
 const seams=new Map()
 for(let i=0;i<n;i++)if(border[i]&&normal){
    const k=start+stride*i
    const h=Math.imul(Math.round(stream[k]*1e5),73856093)^Math.imul(Math.round(stream[k+1]*1e5),19349663)^Math.imul(Math.round(stream[k+2]*1e5),83492791)
    const j=seams.get(h)
    if(j!==undefined&&tags[j]===tags[i]){
       const at=start+stride*j
       const dx=stream[at]-stream[k],dy=stream[at+1]-stream[k+1],dz=stream[at+2]-stream[k+2]
       if(dx*dx+dy*dy+dz*dz<1e-10&&normal.getX(j)*normal.getX(i)+normal.getY(j)*normal.getY(i)+normal.getZ(j)*normal.getZ(i)>.994){
          border[i]=border[j]=0;continue
       }
    }
    seams.set(h,i)
 }
 for(let i=0;i<n;i++)dist[i]=border[i]?0:.25
 const relax=(a,b)=>{
    if(dist[a]===dist[b]||Math.min(dist[a],dist[b])>.049)return
    const j=start+stride*a,k=start+stride*b
    const x=stream[j]-stream[k],y=stream[j+1]-stream[k+1],z=stream[j+2]-stream[k+2]
    const d=Math.sqrt(x*x+y*y+z*z)
    if(dist[a]<dist[b])dist[b]=Math.min(dist[b],dist[a]+d)
    else dist[a]=Math.min(dist[a],dist[b]+d)
 }
 // Two sweeps reach both ends of a guide strip. The shader converts the
 // local chart gradient to actual metres after instance transformation.
 for(const dir of [1,-1])for(let i=dir>0?0:idx.length-3;i>=0&&i<idx.length;i+=3*dir){
    const a=idx[i],b=idx[i+1],c=idx[i+2]
    if(!metal(tags[a]))continue
    relax(a,b);relax(b,c);relax(c,a)
 }
 for(let i=0;i<n;i++)if(metal(tags[i]))stream[start+stride*i+4]=dist[i]-1
 charts.uploads++;charts.vertices+=count;charts.ms+=performance.now()-begin
 charts.peakArrayBytes=Math.max(charts.peakArrayBytes,border.byteLength+dist.byteLength)
 return count
}

// Only opt in surfaces with a usable chart. Low feature bits still
// select the artist's maps, including the original metal microstructure.
export function formTag(o,m,desc){
 if(desc.transparent||desc.customVertex)return 0
 switch(desc.id){
    case 'vehicle.finish':case 'fleet.district':return 1
    case 'zx02.shell':return m.roughness<.39&&!m.emissive?.getHex()?2:0
    case 'street.enamel':return 3
    case 'baixi.trim':return 4
    case 'baixi.metro':return desc.earth||desc.params?.[3]?0:5
    case 'architecture.office':return 6
    case 'standard.ormh':case 'standard':
      if(m.userData.zx)return m.roughness<.39&&!m.emissive?.getHex()?2:0
      if(o.geometry.attributes.finish&&(m.metalness>.32||m.userData.surface==='paint'||m.name==='coat'))return 4
 }
 return 0
}


export const formWGSL=/*wgsl*/`
@group(1) @binding(11) var formAtlas:texture_2d<f32>;
fn bakedForm(i:SurfaceIn,s:Surface)->Surface{
 let tag=(u32(mat.features.x+.5)>>8u)&7u;
 if(tag==0u){return s;}
 let screenX=dpdx(i.world);let screenY=dpdy(i.world);
 let pixel=max(length(screenX),length(screenY));
 let f=i.finish;
 let facade=tag==5u&&i.uv.y>=0.&&f.z>0.;
 let bay=facade||tag==6u;
 let rigid=tag==4u||tag==5u;
 var chart=select(i.uv,f.xy,rigid&&!facade);
 if(tag==6u){chart*=vec2f(8.,5.);}
 let dx=dpdx(chart);let dy=dpdy(chart);
 if(pixel>.067){return s;}
 if(tag==1u&&i.uv.x> -.749){return s;}
 if(tag==2u&&any(abs(i.uv-.5)>vec2f(.50001))){return s;}
 if(tag==3u&&(f.w<1.||f.w>=3.||abs(f.y)<1.)){return s;}
 if(rigid&&!facade&&(f.z>=0.||i.uv.y< -1.5)){return s;}
 if((bay&&abs(i.normal.y)>.26)||(tag==5u&&abs(i.normal.y)>.71)){return s;}
 // Differential of the source chart in metres. This also tracks negative
 // scale, sheared instances, sloped frames and a turning vehicle.
 let U=cross(screenY,i.normal);let V=cross(i.normal,screenX);
 let det=dot(screenX,U);
 if(abs(det)<1e-15){return s;}
 let gu=U*dx.x+V*dy.x;let gv=U*dx.y+V*dy.y;
 let dl=vec2f(length(gu),length(gv));
 let metric=abs(det)/max(dl,vec2f(1e-15));
 let extent=select(vec2f(1.),-f.zw,rigid&&!facade&&f.w<0.);
 var dist=min(chart,extent-chart)*metric;
 var direction=sign(.5*extent-chart);
 var shape=select(0.,1.,tag==3u||rigid);
 var span=select(.024,.018,shape==1.);
 var gain=1.;
 if(tag==1u){
   dist=vec2f((1.+chart.x)*metric.x,1.);
   direction=vec2f(1.,0.);
   if(f.x>2.5){shape=1.;span=.012;}
 }else if(tag==2u){
   // Discard small tubes and bolt circles in the merged vehicle islands.
   if(min(metric.x,metric.y)<.026||max(metric.x,metric.y)>4.){return s;}
   span=min(.016,.18*min(metric.x,metric.y));
   gain=.78;
 }else if(tag==3u){
   if(f.x<0.){dist.x=1.;}
   span=min(.018,.29*min(floor(abs(f.x)),floor(abs(f.y)))*.001);
 }else if(bay){
   let side=min(f.x,f.z-f.x);
   if(facade&&f.z>2.7&&side<.056){
      dist=vec2f(side,1.);
      direction=vec2f(sign(.5*f.z-f.x),0.);
      shape=2.;span=.056;gain=.7;
   }else{
      var jamb=vec2f(.019,.049);
      if(facade){
         let key=clamp(i32(floor(chart.x/1536.)),0,${profiles.length-1});
         let b=textureLoad(formAtlas,vec2i(key,0),0);
         jamb=(256.*b.xz+b.yw)/257.;
      }
      let q=fract(chart);
      let rim=min(q,1.-q);
      let gate=(rim-jamb)*metric;
      if(min(gate.x,gate.y)< -.056){return s;}
      dist=gate+vec2f(.056);
      direction=sign(.5-q);
      shape=3.;span=.096;
      gain=select(.78,.51,s.metallic<.11);
   }
 }else{
   let narrow=min(extent.x*metric.x,extent.y*metric.y);
   if(narrow>.61){shape=2.;span=.056;}
   span=min(span,narrow*.26);
   gain=.73;
 }
 let d=min(dist.x,dist.y);
 if(span<.001||d<0.||d>span||pixel>span*.71){return s;}
 let u=dist.x<=dist.y;
 let grad=select(gv,gu,u);
 let size=select(dl.y,dl.x,u);
 if(size<1.e-14){return s;}
 let tangent=grad*(sign(det)*select(direction.y,direction.x,u)/size);
 let relative=pixel/span;
 let lod=clamp(log2(max(1.,relative*128.)),0.,3.);
 let q=textureSampleLevel(formAtlas,edge,vec2f(d/span,(shape+.5)*.25),lod);
 let nx=(q.r*255.-128.)/127.;
 let curve=(q.b*255.-128.)/127.;
 let hollow=1.-q.a;
 let contact=1.-q.g;
 let fade=gain*(1.-smoothstep(.042,.71,relative))*(1.-smoothstep(.81,1.,d/span));
 let rolled=nx*inverseSqrt(max(.19,1.-nx*nx));
 var out=s;
 out.normal=normalize(s.normal+tangent*rolled*fade);
 out.ao*=1.-fade*min(.72,.82*contact+.076*hollow);
 out.roughness=clamp(s.roughness+fade*(.14*contact+.041*hollow-.108*curve),.048,1.);
 return out;
}`

