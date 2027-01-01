// A grip socket is not a barrel. Bake the actual receiver, optic, stock,
// fore-end and muzzle into short rigid cross sections at prop load time.
// This representation is private to the weapon and independent of the map.
export function sections(geometry,spacing=.021){
 const a=geometry.attributes.position
 const start=geometry.boundingBox.min.z
 const n=1+Math.ceil((geometry.boundingBox.max.z-start)/spacing)
 const bounds=new Float64Array(6*n)
 for(let i=0;i<bounds.length;i+=6){
   bounds[i]=bounds[i+1]=bounds[i+2]=Infinity
   bounds[i+3]=bounds[i+4]=bounds[i+5]=-Infinity
 }
 for(let j=0;j<a.count;j++){
   const x=a.getX(j),y=a.getY(j),z=a.getZ(j)
   const i=6*Math.max(0,Math.min(n-1,Math.floor((z-start)/spacing)))
   bounds[i]=Math.min(x,bounds[i]);bounds[i+3]=Math.max(x,bounds[i+3])
   bounds[i+1]=Math.min(y,bounds[i+1]);bounds[i+4]=Math.max(y,bounds[i+4])
   bounds[i+2]=Math.min(z,bounds[i+2]);bounds[i+5]=Math.max(z,bounds[i+5])
 }
 const boxes=[]
 for(let i=0;i<bounds.length;i+=6){
   if(!Number.isFinite(bounds[i]))continue
   for(const s of [1,-1])for(let j=0;j<3;j++)boxes.push((bounds[i+j+3]+s*bounds[i+j])*.5)
 }
 return Float32Array.from(boxes)
}

// Project the oriented bounds onto the three active separating axes.
// Feed the largest correction and its lever arm into the constrained grip
// before arm IK. No triangle queries or mesh allocations on a simulation tick.
export function wallContact(boxes,p,q,wall,margin=0){
 if(!boxes)return 0
 const {x,y,z,w}=q
 const a=1-2*(y*y+z*z),b=2*(x*y-w*z),c=2*(x*z+w*y)
 const d=2*(x*y+w*z),e=1-2*(x*x+z*z),f=2*(y*z-w*x)
 const g=2*(x*z-w*y),h=2*(y*z+w*x),k=1-2*(x*x+y*y)
 const side=wall.direction,edge=wall.edge,front=wall.dist-p.z
 const height=wall.height-p.y,port=wall.lateral
 let depth=0,lever=0
 for(let i=0;i<boxes.length;i+=6){
   const u=boxes[i],v=boxes[i+1],r=boxes[i+2],U=boxes[i+3],V=boxes[i+4],R=boxes[i+5]
   const dz=g*u+h*v+k*r
   const past=dz-front+Math.abs(g)*U+Math.abs(h)*V+Math.abs(k)*R
   if(past< -margin)continue
   const below=height-d*u-e*v-f*r+Math.abs(d)*U+Math.abs(e)*V+Math.abs(f)*R
   if(below< -margin)continue
   const inside=side*(p.x+a*u+b*v+c*r)+edge+Math.abs(a)*U+Math.abs(b)*V+Math.abs(c)*R
   if(inside< -margin)continue
   const overlap=port?inside:below
   // Full clearance only once the part has reached the physical plane.
   // Taper at the approach to avoid a contact impulse as a corner crosses.
   const fade=margin>0?Math.min(1,1+Math.min(past,port?below:inside)/margin):1
   const amount=(overlap+margin)*fade
   if(amount>depth){depth=amount;lever=dz}
 }
 wall.lever=lever
 return depth
}