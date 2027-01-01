import {beyond} from '../estuary/route.js'
import code from '../pipeline/directions.worker.js?worker-text'
import {navigate,atop} from '../metro/navigation.js'
import {outer} from '../metro/region.js'
import {surveyWays} from '../pipeline/walkmap.js'
export const travelType=a=>a.status==='drive'?'drive':a.status==='ride'?'ride':'free'
const position=p=>({x:p.x,z:p.z})
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function planning(){
 let worker=null,url=null,serial=0,busy=null,broken=false
 const requests=new Map()
 const info={surveys:0,count:0,ready:false,errors:[]}
 function dispose(){
   worker?.terminate()
   worker=null
   if(url)URL.revokeObjectURL(url)
   url=null
   for(const f of requests.values())f(null)
   requests.clear()
 }
 function abort(msg){
    broken=true;info.errors.push(String(msg))
    dispose()
 }
 function start(game){
   if(worker||broken)return
   try{
      const t=performance.now()
      const ways=surveyWays(game.city)
      url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
      worker=new Worker(url,{name:'白汐 / 交通与步行路线'})
      worker.onmessage=({data})=>{
        if(data.stats){
          info.ready=true
          Object.assign(info,data.stats);return
        }
        if(data.message)info.errors.push(data.message)
        if(data.message&&!data.id){abort(data.message);return}
        const f=requests.get(data.id)
        requests.delete(data.id)
        f?.(data.route||null)
      }
      worker.onerror=e=>{e.preventDefault?.();abort(e.message||'worker')}
      worker.postMessage({ways},[ways.boxes.buffer])
      info.surveys++;info.surveyMs=performance.now()-t
   }catch(e){abort(e.message)}
 }
 function find(game,a,b,mode=travelType(a)){
    if(beyond(a.x,a.z)||beyond(b.x,b.z)){
      info.regional=(info.regional||0)+1
      return navigate(game.city.district.metro.plan,{x:a.x,z:a.z,y:a.y,id:a.id},b,mode,(x,z,m)=>local(game,x,z,m))
    }
    return local(game,a,b,mode)
 }
 function local(game,a,b,mode){
    start(game)
    if(!worker)return Promise.resolve(null)
    const id=++serial
    const task=new Promise(resolve=>requests.set(id,resolve))
    worker.postMessage({from:position(a),to:position(b),mode,id})
    info.count++
    return task
 }
 function update(game,goal){
   const a=game.a,now=game.clock,mode=travelType(a)
   if(!goal||['tram','ferry','seaRide','bus'].includes(a.status))return null
   const route=goal.path
   const refresh=()=>{
      if(busy===goal||now<(goal.retry??-1))return
      busy=goal;goal.retry=now+.644
      find(game,a,goal,mode).then(path=>{
        goal.path=path
        if(busy===goal)busy=null
        if(!path)goal.retry=now+4.931
      })
   }
   if(!route){refresh();return null}
   if(route.mode!==mode||!!route.lift!==(atop(a)!==atop(goal))||route.lift&&route.originDeck!==atop(a)?.deck.id){refresh();return null}
   const points=route.points
   let best=Infinity,edge=0,residual=0,x=a.x,z=a.z
   for(let i=1;i<points.length;i++){
     const p=points[i-1],q=points[i],dx=q.x-p.x,dz=q.z-p.z
     const u=Math.min(1,Math.max(0,((a.x-p.x)*dx+(a.z-p.z)*dz)/(dx*dx+dz*dz+.0000001)))
     const sx=p.x+u*dx,sz=p.z+u*dz
     const error=(a.x-sx)**2+(a.z-sz)**2
     if(error<best){best=error;edge=i;x=sx;z=sz;residual=q.remaining+(1-u)*(p.remaining-q.remaining)}
   }
   if(points.length===1){best=d(a,points[0])**2;x=points[0].x;z=points[0].z}
   const threshold=route.regional&&outer(a.x,a.z)?(mode==='free'?18.7:13.14):(mode==='free'?4.93:10.9)
   if(best>threshold**2)refresh()
   if(best>72**2)return null
   goal.from=edge;goal.entry={x,z}
   goal.remaining=residual+Math.sqrt(best)+route.endGap
   return route
 }
 return {info,start,find,update,dispose}
}
