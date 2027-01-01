// Conservative occlusion for street actors. No change to simulation,
// interaction or animation clocks. A whole bounding cylinder must project
// inside one solid panel. A doorway, gap or high camera keeps the actor.
export function facadeVisibility(directory){
 const all=[]
 // Monotone angle around the eye in 32 diamond sectors. Walls intersecting
 // a ray must span its sector. Keep the neighbouring sector at each end and
 // still run the original exact jamb test on every surviving panel.
 const sectors=Array.from({length:32},()=>[])
 const bearing=(x,z)=>{
    const t=z/(Math.abs(x)+Math.abs(z)||1)
    return Math.floor((x<0?2-t:z<0?4+t:t)*8)&31
 }
 let eyeX=0,eyeZ=0
 let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
 for(const {site} of directory.byId.values()){
    const low=site.h.y
    for(const e of site.edges){
       if(e.L<1.03)continue
       west=Math.min(west,e.x-e.L/2);east=Math.max(east,e.x+e.L/2)
       south=Math.max(south,e.z+e.L/2);north=Math.min(north,e.z-e.L/2)
       const add=(a,b,top,depth)=>{
         if(b-a<.683)return
         const [x,z]=e.point((a+b)/2,-depth)
         all.push({x,z,u:e.u,v:e.v,width:(b-a)/2-.094,low,top:low+top,dist:0,along:0})
       }
       if(!site.brand.walkIn){
          add(-e.L/2,e.L/2,site.height-.34,e.shop?1.03:.13)
       }else if(!e.shop){
          add(-e.L/2,e.L/2,site.base-.41,.11)
       }else if(site.brand.trade==='books'){
          // The top of the glazing lets light in. Only the backs of the
          // two-sided shelving units are opaque below the transom.
          const left=-e.L/2+.244,right=-left
          if(e.open){
             add(left,e.center-e.width/2,2.218,.857)
             add(e.center+e.width/2,right,2.218,.857)
          }else add(left,right,2.218,.857)
       }
    }
 }
 function prepare(eye){
    for(let k=0;k<32;k++)sectors[k].length=0
    if(eye.x<west-104||eye.x>east+104||eye.z<north-104||eye.z>south+104||eye.y<0)return false
    eyeX=eye.x;eyeZ=eye.z
    let found=false
    for(let w of all){
       const dx=eye.x-w.x,dz=eye.z-w.z
       if(dx*dx+dz*dz>(105+w.width)**2||eye.y>w.top||eye.y<w.low)continue
       const dist=dz*w.u-dx*w.v,along=dx*w.u+dz*w.v
       if(Math.abs(dist)<.114)continue
       w.dist=dist;w.along=along;found=true
       const worst=(Math.abs(along)+w.width)/dist
       w.limit=1+worst*worst
       const half=w.width/(w.u*w.u+w.v*w.v)
       const x=w.u*half,z=w.v*half
       // Orient the segment so that its unwrapped sector index increases.
       // Its true angular span is below half a turn since dist is nonzero.
       const a=bearing(-dx-x,-dz-z),b=bearing(-dx+x,-dz+z)
       const start=dist>0?a:b,end=dist>0?b:a
       const span=(end-start)&31
       for(let k=-1;k<=Math.min(30,span+1);k++)sectors[(start+k)&31].push(w)
    }
    return found
 }
 function obscured(n){
    if(n.castId||n.wave||n.umbrella||n.screenRange<3.1)return false
    // Include the longest garments, held items, ground contact and the
    // short sun shadow. Keep distant sunlight if the silhouette is unsure.
    const r=n.sheltered?1.122:n.screenRange<34?3.02:1.502
    const y=n.y||0
    const near=sectors[bearing(n.x-eyeX,n.z-eyeZ)]
    for(let j=0;j<near.length;j++){
       const w=near[j]
       if(y<w.low-.012||y+2.074>w.top)continue
       const dx=n.x-w.x,dz=n.z-w.z
       const far=dz*w.u-dx*w.v
       if(w.dist>0?far>=-r:far<=r)continue
       const along=dx*w.u+dz*w.v-w.along
       const delta=w.dist-far,t=w.dist/delta
       const margin=w.width-Math.abs(w.along+t*along)
       if(margin<=0)continue
       // Exact distance to the two tangent rays through the jambs,
       // bounded above with the farther of the two extremal slopes.
       if(margin*margin>r*r*t*t*w.limit)return true
    }
    return false
 }
 return {prepare,obscured}
}
