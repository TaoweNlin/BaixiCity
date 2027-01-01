// Shadow-only reduction. A cluster can only merge vertices on the same
// dominant bone and the same pendant. Reuse an actual source vertex rather
// than creating an alternate skin, then remove degenerate shadow triangles.
export function reducedIndices(g,cell){
 const {position,skinIndex,skinWeight,pivot}=g.attributes,index=g.index?.array
 if(!index||index.length<1536)return null
 const n=position.count,xyz=position.array,joints=skinIndex.array,w=skinWeight.array
 const capacity=2**Math.ceil(Math.log2(n*1.64)),mask=capacity-1
 const table=new Uint32Array(capacity)
 const key=new Uint32Array(n),locked=new Uint16Array(n),scores=new Float32Array(n),node=new Uint32Array(n)
 const inv=1/cell,swings=pivot?.array
 for(let i=0;i<n;i++){
  const j=i*3,p=i*4
  const x=xyz[j]*inv,y=xyz[j+1]*inv,z=xyz[j+2]*inv
  const a=Math.floor(x+.5),b=Math.floor(y+.5),c=Math.floor(z+.5)
  const code=(a&1023)|((b&1023)<<10)|((c&1023)<<20)
  let s=p
  if(w[p+1]>w[s])s=p+1
  if(w[p+2]>w[s])s=p+2
  if(w[p+3]>w[s])s=p+3
  const bone=joints[s]+(swings?((swings[p+3]|0)<<8):0)
  const d=(x-a)**2+(y-b)**2+(z-c)**2
  key[i]=code;locked[i]=bone;scores[i]=d
  let h=Math.imul(code^(code>>>16),0x9e3779b1)^Math.imul(bone,0x9e3779b9)
  h=(h^(h>>>13))&mask
  while(table[h]){
   const v=table[h]-1
   if(key[v]===code&&locked[v]===bone)break
   h=(h+1)&mask
  }
  if(!table[h]||d<scores[table[h]-1])table[h]=i+1
  node[i]=h
 }
 const compact=new index.constructor(index.length)
 let count=0
 for(let j=0;j<index.length;j+=3){
   const a=table[node[index[j]]]-1,b=table[node[index[j+1]]]-1,c=table[node[index[j+2]]]-1
   if(a===b||b===c||a===c)continue
   compact[count++]=a;compact[count++]=b;compact[count++]=c
 }
 if(count<3||count>index.length*.854)return null
 return compact.subarray(0,count)
}
export function casterLevel(matrix,texels){
 if(!matrix||!texels)return 0
 const a=matrix.elements
 const worldPerTexel=2/(texels*Math.hypot(a[0],a[4],a[8]))
 return worldPerTexel>=.115?2:worldPerTexel>=.032?1:0
}
