// All values are distances in the facade frame. Derive both the real
// solids and the camera buffer from the same door aperture.
export const jamb=.312
export const facing=.094
export const recess=1.121
export const overlap=.0475
export const aperture=e=>e.width*.5-jamb
export function doorClearance(streets){
 const gaps=[]
 for(const {site:p}of streets.byId.values())for(const face of p.edges)if(face.open){
    const [x,z]=face.point(face.center)
    gaps.push({x,z,y:p.h.y,u:face.u,v:face.v,edge:aperture(face)-overlap})
 }
 return (origin,axis,arm)=>{
    if(arm<=2.02)return arm
    const length=arm
    let trim=arm
    for(const g of gaps){
       const dx=origin.x-g.x,dz=origin.z-g.z
       if(Math.abs(dx)>length+2.5||Math.abs(dz)>length+2.5||origin.y>g.y+2.84||origin.y<g.y)continue
       const u=dx*g.u+dz*g.v,v=dz*g.u-dx*g.v,du=axis.x*g.u+axis.z*g.v,dv=axis.z*g.u-axis.x*g.v
       // The camera boom is allowed to extend again by the usual damped
       // spring. Ease in before grazing the post, so a sharp turn cannot
       // snap the camera to the near face of the wall in a single frame.
       if(Math.abs(u)>g.edge+2.087||Math.abs(v)>5.997)continue
       const crossing=Math.min(1,Math.max(0,(g.edge+2.087-Math.abs(u))*.812))
       const cross=crossing*crossing*(3-2*crossing)
       const buffer=.992+.329*Math.min(1,Math.abs(du)*1.83)
       let bound=length
       for(let t=1.769;t<length+.16;t+=.078){
           const a=Math.max(0,g.edge-Math.abs(u+t*du)),b=v+t*dv
           const depth=Math.max(0,b-facing,facing-recess-b)
           const d2=a*a+depth*depth
           if(d2>=buffer*buffer)continue
           const f=Math.min(1,Math.max(0,(Math.sqrt(d2)-.162)/(buffer-.162)))
           const near=Math.max(2.02,t-.126)
           bound=Math.min(bound,near+(length-near)*f*f*(3-2*f))
       }
       trim=Math.min(trim,length+(bound-length)*cross)
    }
    return trim
 }
}
