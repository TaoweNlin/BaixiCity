// Generators emit only work boundaries, never renderable intermediates.
// Running the exact same recipe synchronously remains the fast path on
// teleport, at a station, or when a player turns ahead of the prediction.
export function finishSteps(iterator){
 let part
 do{part=iterator.next()}while(!part.done)
 return part.value
}
export function staged(steps){
 const build=level=>finishSteps(steps(level))
 build.steps=steps
 return build
}

// Only rank cells which would become more detailed soon on the current
// path. No culling, LOD, collision or camera parameter is changed here.
export class Approach{
 constructor(){
   this.work=new Map()
   this.stats={started:0,completed:0,resumed:0,dropped:0,pending:0,ms:0,maxStep:0}
 }
 begin(dx,dz,dt,cut,low){
   this.best=null
   this.stats.ms=0
   this.distance=0
   if(cut){this.clear();return}
   const run=Math.hypot(dx,dz)
   if(run<.00015||dt<=0)return
   const speed=Math.min(165,run/Math.max(dt,.005))
   this.ux=dx/run;this.uz=dz/run
   this.distance=Math.min(166,17+speed*1.714)
   this.cost=Infinity
   this.slice=low?.453:Math.min(1.328,.451+speed*.0108)
 }
 consider(c,level,x,z,distance,threshold){
   if(!this.distance||!c.steps||level<0||c.versions[level]||!c.inView)return
   const remain=distance-threshold
   if(remain>this.distance||remain<0)return
   const a=c.x-x,b=c.z-z
   const front=a*this.ux+b*this.uz
   if(front<=0)return
   const lateral=Math.abs(a*this.uz-b*this.ux)
   const edge=threshold+c.radius+5.4
   if(lateral>edge)return
   const approach=front-Math.sqrt(Math.max(0,edge*edge-lateral*lateral))
   if(approach>this.distance)return
   const existing=this.work.get(c)
   const cost=Math.max(.1,approach)*.87+remain*.13+(level>0?2.8:0)-(existing?8.56:0)
   if(existing)existing.frame=this.serial
   if(cost<this.cost){
     this.cost=cost;this.best=c;this.level=level
   }
 }
 drop(c){
   const active=this.work.get(c)
   if(active){active.iterator.return?.();this.stats.dropped++;this.work.delete(c)}
 }
 clear(){
   for(const c of this.work.keys())this.drop(c)
   this.stats.pending=0
 }
 demand(c,level){
   const active=this.work.get(c)
   if(!active||active.level!==level)return c.make(level)
   this.work.delete(c);this.stats.resumed++
   return finishSteps(active.iterator)
 }
 tick(serial,busy){
   this.serial=serial
   const all=this.work,stats=this.stats,c=this.best,level=this.level
   for(const [node,job] of all)if(serial-job.frame>43||node.versions[job.level])this.drop(node)
   stats.pending=all.size
   if(busy||!c||c.versions[level])return
   const start=performance.now()
   let job=all.get(c)
   if(job&&job.level!==level){this.drop(c);job=null}
   if(!job){
     if(all.size>=6)this.drop(all.keys().next().value)
     job={iterator:c.steps(level),level,frame:serial}
     all.set(c,job);stats.started++
   }
   job.frame=serial
   let now=start,steps=0
   do{
      const part=job.iterator.next()
      const end=performance.now()
      stats.maxStep=Math.max(stats.maxStep,end-now)
      now=end
      if(part.done){
         c.versions[level]=part.value;all.delete(c)
         stats.completed++
         break
      }
   }while(++steps<48&&now-start<this.slice)
   stats.pending=all.size;stats.ms=now-start
 }
}
