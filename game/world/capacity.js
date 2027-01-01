// Thin line services in place. A restored car joins a real free gap;
// an inactive or retired car never owns a crossing or an invisible collider.
export function arterialCapacity(lanes,core,pool,cars,pose){
 const fleet=[...core,...pool],ordered=(a,b)=>a.u-b.u
 function connect(lane){
   const list=lane.cars
   for(let k=0;k<list.length;k++)list[k].leader=list[(k+1)%list.length]
 }
 for(const lane of lanes){
   lane.slots=lane.cars.sort(ordered).slice()
   for(const [i,c] of lane.slots.entries()){
     c.layer=i%3===2?2:i%3===1?1:0
     Object.defineProperty(c,'leader',{writable:true,value:null})
   }
   connect(lane)
 }
 let level=2
 cars.push(...fleet)
 function setDensity(value){
   if(level===value)return
   level=value;cars.length=core.length=pool.length=0
   for(const lane of lanes){
     const list=lane.cars
     for(let k=list.length-1;k>=0;k--){
       if(list[k].layer>level){list[k].root.visible=false;list.splice(k,1)}
     }
     list.sort(ordered)
     for(const c of lane.slots){
       if(c.layer>level||list.includes(c))continue
       let after=0,span=0
       for(let j=0;j<list.length;j++){
         const free=(j+1===list.length?list[0].u+lane.length:list[j+1].u)-list[j].u
         if(free>span){span=free;after=j}
       }
       c.u=(list[after].u+span*.5)%lane.length;c.speed=Math.min(c.top,list[after].speed)
       c.entered=false;c.brake=false;c.hold=null
       lane.sample(c.u,c);pose(c);list.push(c);list.sort(ordered)
     }
     connect(lane)
   }
   for(const c of fleet)if(c.layer<=level)(c.arterial?pool:core).push(c)
   cars.push(...core,...pool)
 }
 return {fleet,setDensity,get level(){return level}}
}
const squared=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2
export function regionalCapacity(cars,groups,sample){
 const fleet=[...cars]
 let density=2
 return (level,viewer)=>{
   if(density===level)return
   density=level
   for(const group of groups.values()){
      if(group.next?.layer>level)group.next=null
      group.owners=group.owners.filter(c=>c.layer<=level)
   }
   const present=new Set()
   for(let i=cars.length-1;i>=0;i--){
     const c=cars[i]
     if(c.layer<=level){present.add(c);continue}
     c.root.visible=false;c.visual=null;c.priority=null;c.gate=null
     cars.splice(i,1)
   }
   for(const c of fleet){
     if(c.layer>level||present.has(c))continue
     let best=-1,at=c.s
     for(let i=0;i<28;i++){
       const length=c.path.length
       const s=(c.s+(i%2===0?1:-1)*i*8.21+length*8)%length
       const p=c.path.at(s)
       if(viewer&&squared(p,viewer)<49)continue
       let score=c.path.gates.some(g=>squared(p,g)<12**2)?43:169
       for(const ob of cars){
         if(Math.abs(ob.x-p.x)>13||Math.abs(ob.z-p.z)>13)continue
         score=Math.min(score,squared(p,ob))
       }
       if(score>best){best=score;at=s}
       if(score>117)break
     }
     if(best<35)continue
     c.s=at;c.speed=c.max*.38;c.updateAt=c.stopped=c.accel=0
     sample(c);cars.push(c)
   }
   cars.sort((a,b)=>a.id-b.id)
 }
}
