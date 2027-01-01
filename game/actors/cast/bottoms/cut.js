// Pattern coordinates stay in the three-view sheets, with y down.
export const tau=2*Math.PI
export const mix=(a,b,u)=>a+(b-a)*u
export const unit=x=>Math.max(0,Math.min(1,x))
export const soft=(a,b,x)=>{const u=unit((x-a)/(b-a));return u*u*(3-2*u)}
export const bell=x=>Math.exp(-x*x)
export const list=(n,at)=>Array.from({length:n},(_,i)=>at(i))
export const steps=(a,b,n)=>list(n+1,i=>mix(a,b,i/n))
export const signPow=(x,n)=>Math.sign(x)*Math.pow(Math.abs(x),n)
export const diff=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const normal=v=>{const r=Math.hypot(...v)||1;return v.map(x=>x/r)}
const palette=new Map()
const linear=b=>{const t=b/255;return t<.04045?t/12.92:((t+.055)/1.055)**2.4}
export function tint(hex,light=1){
 let c=hex
 if(typeof hex==='number'){
   if(!palette.has(hex))palette.set(hex,[linear(hex>>16&255),linear(hex>>8&255),linear(hex&255)])
   c=palette.get(hex)
 }
 return [c[0]*light,c[1]*light,c[2]*light]
}
export function blend(a,b,t){
 const x=tint(a),y=tint(b)
 return [mix(x[0],y[0],t),mix(x[1],y[1],t),mix(x[2],y[2],t)]
}

// Monotone Hermite sections keep a measured hem or a tread block within
// its extrema. Adjacent, nonuniform sections share their first derivative.
export function profile(rows){
 const last=rows.length-1
 const slope=(i,j)=>(rows[i+1][j]-rows[i][j])/(rows[i+1][0]-rows[i][0])
 const tangent=rows.map((r,i)=>r.map((_,j)=>{
   if(!i||i===last)return slope(Math.min(i,last-1),j)
   const a=slope(i-1,j),b=slope(i,j)
   return a*b<=0?0:2*a*b/(a+b)
 }))
 return y=>{
   let lo=0,hi=last
   while(lo+1<hi){const m=(lo+hi)>>1;if(y<rows[m][0])hi=m;else lo=m}
   const a=rows[lo],b=rows[hi],length=b[0]-a[0],u=unit((y-a[0])/length),v=1-u
   const k=u*u*(3-2*u),w=u*v*length
   const out=[]
   for(let j=1;j<a.length;j++)out.push(mix(a[j],b[j],k)+w*(v*tangent[lo][j]-u*tangent[hi][j]))
   return out
 }
}
export function join(b,a,c,reverse=false,closed=true){
 const n=a.length
 for(let i=0;i<n-(closed?0:1);i++){
   const j=(i+1)%n
   if(reverse)b.q(a[i],a[j],c[j],c[i])
   else b.q(a[i],c[i],c[j],a[j])
 }
}
export function patch(b,n,m,sample,reverse=false,closed=false){
 let last
 for(let j=0;j<=m;j++){
   const row=list(n+(closed?0:1),i=>sample(i/n,j/m,i,j))
   if(last)join(b,last,row,reverse,closed)
   last=row
 }
 return last
}
export function closeArc(b,row,reverse){
 for(let i=0,j=row.length-1;i+1<j;i++,j--){
   if(j-i===2)reverse?b.t(row[i],row[j],row[i+1]):b.t(row[i],row[i+1],row[j])
   else if(reverse)b.q(row[i],row[j],row[j-1],row[i+1])
   else b.q(row[i],row[i+1],row[j-1],row[j])
 }
}
// A transported, flattened tube used for bent piping, laces and hardware.
export function pipe(b,path,count,around,width,thick,color,weights,up=[0,0,1],closed=false){
 let e=up,first,last
 for(let j=0;j<=count-(closed?1:0);j++){
   const u=j/count,p=path(u)
   const a=(j>0?j-1:closed?count-1:0)/count,d=(j<count-1?j+1:closed?0:count)/count
   const back=normal(diff(p,path(a))),forth=normal(diff(path(d),p))
   const axis=normal(back.map((v,i)=>v+forth[i]))
   if(Math.abs(dot(axis,e))>.998)e=Math.abs(axis[1])<.86?[0,1,0]:[1,0,0]
   const across=normal(cross(e,axis))
   e=cross(axis,across)
   const w=typeof width==='function'?width(u):width,h=typeof thick==='function'?thick(u):thick
   const row=list(around,i=>{
     const v=i*tau/around,x=w*Math.cos(v),y=h*Math.sin(v)
     const pt=p.map((q,k)=>q+x*across[k]+y*e[k])
     const c=typeof color==='function'?color(u,v):color
     const skin=typeof weights==='function'?weights(u,pt):weights
     return b.v(...pt,c,skin)
   })
   if(last)join(b,last,row)
   else first=row
   last=row
 }
 if(closed)join(b,last,first)
 else{
   closeArc(b,first,false);closeArc(b,last,true)

 }
}
// Run weights in the hinge frame. The concave half folds over a much
// longer stretch of cloth or skin than the front over the kneecap.
export function limb(F,s,y,depth){
 const knee=F?650:646
 const offset=y-knee
 const span=(F?72:77)-.546*(depth-(F?6:12))
 const t=unit(Math.abs(offset)/span),r=.121
 const k=(t<r?t*t/(2*r):t-.5*r)/(1-.5*r)
 const amount=k*(2-k)
 const name=(offset<0?'thigh':'knee')+s
 if(amount>.99999)return name
 return {[name]:amount,['patella'+s]:1-amount}
}
export const hip=(s,v)=>v<.00001?'hip':v>.99999?'thigh'+s:{hip:1-v,['thigh'+s]:v}
export function pedal(s,toe,shin=0){
 const t=unit(toe),k=unit(shin)*(1-t)
 if(k<.00001&&t<.00001)return 'foot'+s
 if(t>.99999)return 'toe'+s
 return {['foot'+s]:1-t-k,['toe'+s]:t,['knee'+s]:k}
}
