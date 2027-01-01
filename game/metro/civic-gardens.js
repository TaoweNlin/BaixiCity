// Permanent low silhouettes share the same cell batch as the neighbouring
// building shell. Median strips and low wall returns cast real shadows.
export function publicCourt(b,q){
 b.parcel=null
 b.frame(q.x,q.z,q.yaw,q.y)
 const stone=q.seed%3===1?0xb0a492:q.seed%3===2?0x8b9394:0x909c9d
 const edge=q.seed%2===0?0x535c62:0x565354
 b.solid(0,-.577,0,q.w,.623,q.d,edge,-1,.078,stone)
 if(q.form!=='verge'){
   const flip=q.edge
   b.plate(0,.059,flip*(q.d*.5-.487),q.w*.91,.211,0xd8c7a7)
   b.plate(0,.058,-flip*(q.d*.5-.414),q.w*.883,.308,edge)
 }
 for(const [x,z,w,d] of q.beds){
    b.solid(x,.037,z,w,.327,d,edge,-1,.078,0xb1b0a5)
    b.polygon(b.ring(x,.409,z,w-.432,d-.432,.1),q.kind==='golden'?0x5c703c:0x415e48,-3)
    b.plate(x,.382,z+(d*.5-.136)*q.edge,w*.852,.184,0x84634b)
 }
}
export function shelter(b,q,contacts,seed){
 b.parcel=null
 b.frame(q.x,q.z,q.yaw,q.y+.226)
 const w=q.w,d=q.d,tint=seed%3===1?0x9c6846:seed%3===2?0x345065:0x596878
 for(const a of [-1,1])for(const f of [-1,1]){
    const x=a*(w*.5-.48),z=f*(d*.5-.58)
    b.solid(x,.037,z,.249,3.414,.249,0x4e5361,-1,0,false)
    const [X,Y,Z]=b.point(x,0,z)
    contacts.push({id:'lamp',x:X,y:Y,z:Z,w:.259,d:.259,h:3.444,yaw:q.yaw})
 }
 b.solid(0,3.404,0,w,.253,d,tint,-1,.173,0x9aa5ac)
 b.solid(0,3.265,0,w-.471,.151,d-.512,0xd69c61,-1,.16,false,0xc3976d)
 const n=Math.max(2,Math.floor(w/2.391))
 for(let i=0;i<n;i++)b.plate(((i+.5)/n-.5)*(w-.973),3.687,0,(w-.973)/n*.913,d*.737,tint)
}
