// Evaluate this function once after mounting an #audit game. All wrappers
// stay outside the release bundle. Call motion21.stop() for totals and rows.
()=>{
 if(globalThis.motion21)globalThis.motion21.stop()
 const people=qa.game.people,clock=()=>performance.now(),saved=[],visited=new WeakSet(),frames=[]
 let row=null
 function wrap(obj,name,apply){
   const original=obj?.[name]
   if(typeof original!=='function')return
   const own=Object.hasOwn(obj,name)
   obj[name]=apply(original)
   saved.push(()=>{if(own)obj[name]=original;else delete obj[name]})
 }
 function timed(obj,name,slot){
    wrap(obj,name,fn=>function(...args){
       if(!row)return fn.apply(this,args)
       row[slot+'Calls']++
       const start=clock()
       try{return fn.apply(this,args)}finally{row[slot]+=clock()-start}
    })
 }
 function register(n){
   const m=n.model
   if(!m||visited.has(m))return
   visited.add(m)
   const pose=m.rig.skeleton.bxStreetPose,driver=m.driver
   wrap(m,'update',fn=>function(dt,state){
     if(!row||state?.sleep)return fn.call(this,dt,state)
     row.poses++
     if(state?.precise)row.precise++
     if(state?.poseLater)row.deferred++
     const old=this.lod,start=clock()
     try{return fn.call(this,dt,state)}finally{
       const elapsed=clock()-start
       row.skin+=elapsed
       if(old!==this.lod){row.change++;row.changeMs+=elapsed}
       if(driver.life.rain||driver.life.bouquet)row.attachments++
     }
   })
   wrap(driver,'update',fn=>function(...args){
      if(!row)return fn.apply(this,args)
      row.ctrlCalls++
      if(this.sampleLater)row.subframes++
      const start=clock()
      try{return fn.apply(this,args)}finally{row.ctrl+=clock()-start}
   })
   wrap(driver,'fingerSampler',fn=>function(...args){
      const yes=fn.apply(this,args)
      if(row&&yes)row.bakedHands++
      return yes
   })
   wrap(driver,'restSampler',fn=>function(...args){
      const yes=fn.apply(this,args)
      if(row&&yes)row.relaxedHands++
      return yes
   })
   timed(pose,'writeLocal','palette')
   timed(m,'anticipate','anticipate')
   timed(m,'present','present')
 }
 wrap(people,'animate',fn=>function(...args){
   for(const n of this.visual)register(n)
   row={tick:Math.round(args[1]*60),poses:0,precise:0,deferred:0,ctrlCalls:0,subframes:0,
     skin:0,ctrl:0,change:0,changeMs:0,bakedHands:0,relaxedHands:0,attachments:0,
     palette:0,paletteCalls:0,anticipate:0,anticipateCalls:0,present:0,presentCalls:0}
   frames.push(row)
   const start=clock()
   try{return fn.apply(this,args)}finally{
     row.animate=clock()-start
     row.visual=this.visual.length
     row.visible=this.visual.reduce((n,r)=>n+Number(!!r.root?.visible),0)
   }
 })
 const result=()=>{
    const mean={},n=Math.max(1,frames.length)
    for(const data of frames)for(const [k,v]of Object.entries(data))mean[k]=(mean[k]||0)+v/n
    return {count:frames.length,mean,frames}
 }
 globalThis.motion21={reset(){row=null;frames.length=0},result,stop(){
   for(let i=saved.length-1;i>=0;i--)saved[i]()
   saved.length=0
   delete globalThis.motion21
   return result()
 }}
 return true
}
