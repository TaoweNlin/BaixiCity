// Optional breakdown, never used in the published FPS comparisons.
()=>{
 const g=qa.game,h=g.hero,t=qa.look.native,c=g.city
 const stats=[]
 let row=null,layer
 function bind(o,names,tag){
   if(!o)return
   for(const k of names.split(" ")){
     const f=o[k]; if(typeof f!=='function')continue
     const id=tag+'.'+k
     try{o[k]=function(...args){
       const dst=row
       if(!dst)return f.apply(this,args)
       const last=layer,me={child:0}
       layer=me;const a=performance.now()
       try{return f.apply(this,args)}finally{
          const time=performance.now()-a
          if(last)last.child+=time
          layer=last;dst[id]=(dst[id]||0)+time-me.child
          if(id==='game.step')dst.steps++
       }
     }}catch{}
   }
 }
 bind(g,'draw step','game')
 bind(h,'update','actor')
 bind(h.stride,'solve dress','stride')
 bind(h.stride?.motion?.motor,'solve','human')
 bind(h.rig,'set','skeleton')
 bind(h.terrain,'solve update','feet')
 bind(h.physical,'solve','physical')
 bind(h.wardrobe?.pieces,'update','wardrobe')
 bind(h.rig?.hairRig,'update step solve','hair')
 bind(g.world,'sync','collision')
 bind(g.camera,'read aim','view')
 bind(g.people,'step animate','people')
 bind(c,'update','city')
 bind(g.fx,'advance','vfx')
 bind(c.district,'prepare update','cityDistrict')
 bind(c.district?.flow,'update','traffic')
 bind(qa.ui,'render','ui')
 bind(qa.jobs,'render','contracts')
 bind(qa.sounds,'frame','audio')
 bind(g.raid,'before after','raid')
 bind(g.tps,'place step finish render','guns')
 bind(qa.look,'draw','pipeline')
 bind(t.streams,'prepare collect visitFrameFn encode draw','streams')
 bind(t.streams?.resident,'begin emit','resident')
 bind(t.streams?.assets,'begin update','assets')
 bind(g.city?.district?.cells,'prepare update','cells')
 bind(g.city?.district?.metro,'update','metro')
 bind(g.city?.district?.flow,'draw','vehicles')
 bind(t.streams?.actor,'prepare draw shadow','actors')
 bind(t.streams?.materials,'prepare','mats')
 bind(t.device,'createRenderPipeline createBindGroup createBuffer createTexture','device')
 bind(t.device?.queue,'submit','gpu')
 const old=qa.update
 qa.update=function(...args){
   row={time:performance.now(),tick:qa.tick.tick,steps:0,place:g.a.status,world:g.raid?.state.mode}
   const result=old.apply(this,args)
   row.cpu=performance.now()-row.time;stats.push(row)
   row=null
   return result
 }
 window.trace195=stats
}