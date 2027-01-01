// Prebind the parent slot and output matrices of a fixed hierarchy. Keep all
// matrices public for sockets, clothing, authoring and physics readback. A
// projected or degenerate transform still follows Matrix4's general inverse.
export function inverseSkinMatrix(out,world){
 const m=world.elements,e=out.elements
 if(m[3]!==0||m[7]!==0||m[11]!==0||m[15]!==1)return out.copy(world).invert()
 const a=m[0],b=m[1],c=m[2],d=m[4],f=m[5],g=m[6],h=m[8],i=m[9],j=m[10],x=m[12],y=m[13],z=m[14]
 const A=f*j-i*g,B=h*g-d*j,C=d*i-h*f
 const det=a*A+b*B+c*C
 if(!det)return out.copy(world).invert()
 const k=1/det
 e[0]=A*k;e[1]=(i*c-b*j)*k;e[2]=(b*g-f*c)*k;e[3]=0
 e[4]=B*k;e[5]=(a*j-h*c)*k;e[6]=(d*c-a*g)*k;e[7]=0
 e[8]=C*k;e[9]=(h*b-a*i)*k;e[10]=(a*f-d*b)*k;e[11]=0
 // Keep the original cofactor order even on rigid links. A transpose or
 // setting the last element to one would change later inverse products.
 e[12]=(x*i*g-h*y*g-x*f*j+d*y*j+h*f*z-d*i*z)*k
 e[13]=(h*y*c-x*i*c+x*b*j-a*y*j-h*b*z+a*i*z)*k
 e[14]=(x*f*c-d*y*c-x*b*g+a*y*g+d*b*z-a*f*z)*k
 e[15]=(d*i*c-h*f*c+h*b*g-a*i*g-d*b*j+a*f*j)*k
 return out
}
function link(out,inverse,absolute){
 const a=inverse.elements,b=absolute.elements,c=out.elements
 if(a[3]!==0||a[7]!==0||a[11]!==0||b[3]!==0||b[7]!==0||b[11]!==0)return out.multiplyMatrices(inverse,absolute)
 for(let j=0;j<12;j+=4){
    const x=b[j],y=b[j+1],z=b[j+2]
    c[j]=a[0]*x+a[4]*y+a[8]*z
    c[j+1]=a[1]*x+a[5]*y+a[9]*z
    c[j+2]=a[2]*x+a[6]*y+a[10]*z
    c[j+3]=0
 }
 const x=b[12],y=b[13],z=b[14],w=b[15]
 c[12]=a[0]*x+a[4]*y+a[8]*z+a[12]*w
 c[13]=a[1]*x+a[5]*y+a[9]*z+a[13]*w
 c[14]=a[2]*x+a[6]*y+a[10]*z+a[14]*w
 c[15]=a[15]*w
}
export function compileSkinLinks(skeleton,world,inverses,joints){
 const plan=joints.map(([,parent],i)=>{
    const bone=skeleton.bones[i]
    if(!bone||!world[i]||!inverses[i]||parent>=i)throw RangeError('Skin requires parent-first joints')
    return {bone,matrix:bone.matrix,world:world[i],inverse:inverses[i],parent:parent<0?null:inverses[parent]}
 })
 return function writeLinks(){
   for(let i=0;i<plan.length;i++){
      const p=plan[i]
      inverseSkinMatrix(p.inverse,p.world)
      if(p.parent)link(p.matrix,p.parent,p.world)
      else p.matrix.copy(p.world)
      p.bone.matrixWorldNeedsUpdate=true
   }
 }
}

// Opt into the native draw visitor's flat-joint path only while the tree
// consists of these manually driven bones and nothing else. A held prop or
// reparented bone restores ordinary traversal immediately.
export function bindSkinOrder(skeleton,key='afDrawJoints'){
 const order=skeleton.bones.slice(),root=order[0],seen=new Set()
 if(!root?.parent||key in root)return false
 let edges=0
 for(const b of order){
    if(!b?.isBone||b.matrixAutoUpdate||!b.matrixWorldAutoUpdate||seen.has(b)||
       b!==root&&!seen.has(b.parent))return false
    edges+=b.children.length
    seen.add(b)
 }
 if(edges!==order.length-1)return false
 function detach(){
    if(root[key]===order)delete root[key]
    for(const b of order){
       b.removeEventListener('childadded',detach)
       b.removeEventListener('childremoved',detach)
    }
 }
 for(const b of order){
   b.addEventListener('childadded',detach)
   b.addEventListener('childremoved',detach)
 }
 root[key]=order
 return true
}
