() => {
 const stream=qa.look.native.streams, list=stream.opaque
 const kind=g=>g.geo.compiled?'compiled':!g.mat.detailed?'plain':g.geo.bind&&g.geo.bind!==stream.assets?.neutral?'bound':'neutral'
 const category={},top=new Map()
 const safe=(g,maxV=4096,maxI=8192,maxN=1)=>g.n<=maxN&&g.length<=maxI&&g.geo.vertices<=maxV&&g.length>=3&&g.length%3===0&&!g.geo.compiled&&!g.geo.released&&!g.geo.drawRangeOverride&&!g.geo.g?.afSlices&&!g.geo.g?.afIndexRanges&&kind(g)!=='bound'
 const classify=(sum,g)=>{
   sum.total++;sum.active+=g.n>0;sum.single+=g.n===1;sum.small+=safe(g);sum.liveSmall+=g.n>0&&safe(g)
   sum.multi+=g.n>=2&&g.n<=4;sum.relay+=!!g.geo.relay
   sum.merged+=!!g.geo.g?.afRigid&&g.geo.vertices!==g.geo.g?.attributes.position.count
   sum.candidates+=safe(g)&&g.n&&g.fixedCount===g.n&&!(g.mask&1)
 }
 for(const g of list){
   const key=kind(g)+'.'+g.geo.channels
   const sum=category[key]??={total:0,active:0,single:0,small:0,liveSmall:0,multi:0,relay:0,merged:0,candidates:0}
   classify(sum,g)
   if(!safe(g))continue
   let q=top.get(g.mat)
   if(!q)top.set(g.mat,q={key:g.mat.key,program:g.mat.surface?.label||g.mat.order,kind:key,n:0,active:0,vertices:0,indices:0})
   q.n++;q.active+=g.n>0;q.vertices+=g.geo.vertices;q.indices+=g.length
 }
 function runs(allowed,min=4){
   const output={members:0,active:0,groups:0,drawsSaved:0,vertices:0,indices:0,vbMiB:0,max:0,materials:0,histogram:[0,0,0,0,0,0,0,0]}
   const mats=new Set()
   for(let i=0;i<list.length;){
     const g=list[i]
     if(!allowed(g)){i++;continue}
     let j=i+1
     while(j<list.length&&list[j].mat===g.mat&&list[j].geo.channels===g.geo.channels&&allowed(list[j]))j++
     const n=j-i
     output.histogram[Math.min(7,Math.floor(Math.log2(n)))]++
     output.max=Math.max(n,output.max)
     if(n>=min){
       output.groups+=Math.ceil(n/128);output.members+=n;mats.add(g.mat)
       for(let k=i;k<j;k++){
         const q=list[k]
         output.active+=q.n>0;output.vertices+=q.geo.vertices;output.indices+=q.length
         output.vbMiB+=q.geo.vertices*(32+4*q.geo.channels)/1048576
       }
     }
     i=j
   }
   output.materials=mats.size;output.drawsSaved=output.members-output.groups;output.vbMiB=+output.vbMiB.toFixed(2)
   return output
 }
 return {frame:stream.serial,ring:stream.ring.length,opaque:list.length,shadow:stream.shadowGroups.length,
   category,kindLegend:'candidates = masked out by fixed page, histogram = consecutive lengths grouped in powers of two',
   top:[...top.values()].sort((a,b)=>b.n-a.n).slice(0,14),
   runs:{plain0:runs(g=>safe(g)&&!g.mat.detailed&&!g.geo.channels),neutral0:runs(g=>safe(g)&&g.mat.detailed&&!g.geo.channels),
     plain:runs(g=>safe(g)&&!g.mat.detailed),neutral:runs(g=>safe(g)&&g.mat.detailed),
     all:runs(g=>safe(g)),live:runs(g=>safe(g)&&g.n>0),small:runs(g=>safe(g,1024,3072)),
     larger:runs(g=>safe(g,16384,49152)),smallMulti:runs(g=>safe(g,4096,8192,4)),
     pairs:runs(g=>safe(g),2)}
 }
}
