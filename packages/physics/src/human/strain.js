// Tight garments have a skinned target and a small amount of elastic
// give. Solve inequality constraints in deformed metres. A resting edge
// inside its material strain interval contributes no force. Compliant
// multipliers are retained across sweeps of the same time step only.
export function elasticPanel(rest,triangles,mobility,options={},prepare){
 const min=options.min??.66,max=options.max??1.218
 const n=rest.length/3,edges=[],hash=new Set()
 function edge(i,j){
    const key=Math.min(i,j)*n+Math.max(i,j)
    if(hash.has(key)||i===j)return
    hash.add(key)
    const a=3*i,b=3*j
    const length=Math.hypot(rest[a]-rest[b],rest[a+1]-rest[b+1],rest[a+2]-rest[b+2])
    if(length<.0001||length>.118)return
    if(mobility[i]+mobility[j]<.0001)return
    edges.push({a,b,length,w:mobility[i]+mobility[j]})
 }
 for(let k=0;k<triangles.length;k+=3){
    const a=triangles[k],b=triangles[k+1],c=triangles[k+2]
    edge(a,b);edge(b,c);edge(c,a)
 }
 const seams=options.seams
 const ordinary=edges.length
 if(seams)for(let k=0;k<seams.length;k+=2)edge(seams[k],seams[k+1])
 // Sparse long-range tethers limit tension across a row of many
 // tiny triangles without prohibiting a shorter, folded path.
 const coarse=edges.length
 if(options.coarse){
    const link=Array.from({length:n},()=>[])
    for(let k=0;k<ordinary;k++){
       const {a,b}=edges[k]
       link[a/3].push(b/3);link[b/3].push(a/3)
    }
    for(let s=0;s<n;s++){
       if(!options.coarse[s]||mobility[s]<.1)continue
       let at=s
       for(let pass=0;pass<4;pass++){
          let best=0,index=at
          for(const end of link[at]){
             const dx=rest[end*3]-rest[at*3],dy=rest[end*3+1]-rest[at*3+1],dz=rest[end*3+2]-rest[at*3+2]
             const dot=dy/Math.max(.00001,Math.sqrt(dx*dx+dy*dy+dz*dz))
             if(dot<.534||dot<best)continue
             best=dot;index=end
          }
          if(at===index)break
          at=index
          if(pass===1||pass===3)edge(s,at)
       }
    }
 }
 const N=edges.length,A=new Uint32Array(N),B=new Uint32Array(N)
 const values=()=>new Float32Array(N)
 const short=values(),long=values(),compliant=values(),low=values(),high=values()
 for(let k=0;k<N;k++){
    const {a,b,length,w}=edges[k]
    A[k]=a;B[k]=b
    const sewn=k>=ordinary
    const slack=Math.min(sewn?.00028:.00042,.075*length)
    short[k]=Math.max(.00001,length*(sewn?.47:min)-slack)
    long[k]=length*(sewn?1.26:max)+slack
    if(k>=coarse){short[k]=0;long[k]=length*1.179+.00037}
    low[k]=short[k]**2;high[k]=long[k]**2
    compliant[k]=w
 }
 // Both execution paths consume the very same ordered constraints.
 // A native workspace takes ownership of its own mutable multipliers
 // and history. Rest topology and signed limits still originate here.
 if(prepare)return prepare({N,ordinary,A,B,low,high,short,long,compliant,mobility,max,options})
 const multipliers=values()
 const points=new Float32Array(rest.length),stored=new Float32Array(rest.length)
 const move=new Float32Array(rest.length)
 for(let i=0;i<n;i++)move[3*i]=mobility[i]
 const compliance=options.compliance??.000028
 function relax(target,dt,passes=5){
    const h=Math.min(1/48,Math.max(1/120,dt))
    // The attached material follows its moving rest patch. A short
    // relaxation memory damps alternating compression under load.
    const memory=Math.exp(-dt*(options.returnRate??22))
    for(let i=0;i<target.length;i++)points[i]=target[i]+memory*stored[i]
    multipliers.fill(0)
    const complianceStep=compliance/(h*h)
    const x=points
    for(let p=0;p<passes;p++){
       const flip=p&1
       for(let jj=0;jj<N;jj++){
          const k=flip?N-1-jj:jj
          const a=A[k],b=B[k]
          const dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2]
          const l2=dx*dx+dy*dy+dz*dz
          if((l2>=low[k]&&l2<=high[k])||l2<1e-15)continue
          const l=Math.sqrt(l2),lower=l2<low[k]
          const error=(lower?short[k]:long[k])-l
          const alpha=complianceStep*(lower?1.8:1)
          const before=multipliers[k]
          const change=(error-alpha*before)/(compliant[k]+alpha)
          const lambda=lower?Math.max(0,before+change):Math.min(0,before+change)
          const scale=(lambda-before)/l
          multipliers[k]=lambda
          const i=scale*move[a],j=scale*move[b]
          x[a]+=dx*i;x[a+1]+=dy*i;x[a+2]+=dz*i
          x[b]-=dx*j;x[b+1]-=dy*j;x[b+2]-=dz*j
       }
    }
    // Trim strips are sewn after their supporting cloth is laid out.
    // End with a symmetric stretch guard so trim iteration order cannot
    // pull a very short triangle out of proportion to a long neighbour.
    const guard=options.guard??1.36
    for(let i=0;i<3;i++){
       const first=i===1?0:ordinary-1,dir=i===1?1:-1
       for(let j=0,k=first;j<ordinary;j++,k+=dir){
          const a=A[k],b=B[k]
          const dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2]
          const r=dx*dx+dy*dy+dz*dz
          if(r<=high[k]*guard*guard/(max*max)&&r>=low[k]*.58||r<1e-14)continue
          const goal=r>high[k]?long[k]*guard/max:short[k]*.7616
          const scale=(goal/Math.sqrt(r)-1)*.76/(compliant[k]+.005)
          const u=scale*move[a],v=scale*move[b]
          x[a]+=dx*u;x[a+1]+=dy*u;x[a+2]+=dz*u
          x[b]-=dx*v;x[b+1]-=dy*v;x[b+2]-=dz*v
       }
    }
    const maxDelta=options.travel??.021
    for(let i=0;i<target.length;i+=3){
       const dx=points[i]-target[i],dy=points[i+1]-target[i+1],dz=points[i+2]-target[i+2]
       const sq=dx*dx+dy*dy+dz*dz
       const scale=sq>maxDelta*maxDelta?maxDelta/Math.sqrt(sq):1
       stored[i]=dx*scale;stored[i+1]=dy*scale;stored[i+2]=dz*scale
    }
    return stored
 }
 return {relax,reset:()=>stored.fill(0),length:N,offset:stored}
}