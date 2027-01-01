// Diagnostic build only. A small number of coarse intervals inside the
// collector distinguishes table maintenance from traversal, uploads and
// encoding. This never changes simulation or runs in the release HTML.
import fs from 'node:fs'

// One consecutive wall-clock interval per boundary. Flat s* fields add
// up to surround. f* fields are nested inside sFlow. In particular, no
// timer is placed inside a vehicle, agent, lamp or collision loop.
const sections={
  play:['function surroundings(dt,clock,present){',
    ['people.step(dt,clock,a);','sPeople'],
    ["world.sync(traffic,bike,a.status==='ride',car,a.status==='drive')",'sSync'],
    ['zx.parkCollision();signalColors(signalAt(clock))','sExtra']],
  city:['function update(dt,time,player,people,night,blockers=[],present=true){',
    ['ring.update(dt,player.x,player.z,time,night)','sTown'],
    ['traffic.update(dt,{clock:time,night:night>.3,player,pedestrians:people,blockers})','sRail']],
  district:['function update(dt,clock,viewer,night,people,blockers,present=true){',
    ['skyline.stage(clock,present)','sSky'],
    ['sea.update(dt,clock,viewer,night)','sSea'],
    ['ferry.update(dt,clock,viewer,night)','sFerry'],
    ['yard.update(dt,clock,viewer)','sQuayYard'],
    ['bus.step(dt,clock,viewer,night,people,blockers,present)','sBus'],
    ['flow.update(dt,clock,viewer,night,people,blockers)','sFlow'],
    ['cells.update(dt,clock,viewer,night)','sCells']],
  mobility:['function step(dt,clock,viewer,people=empty,blockers=empty,external=empty){',
    ['releaseJunctions()','fRelease'],
    ['const toThink=gather(viewer)','fGather'],
    ['integrate(dt)','fIntegrate']]
}
const names=Object.values(sections).flatMap(([, ...rest])=>rest.map(([,key])=>key))
const reset=names.concat('sCount','sPresent','fThink').map(k=>k+':0').join(',')
function detail(code,stage){
  const [head,...rest]=sections[stage]
  function after(token,what){
    const start=code.indexOf(token,from)
    if(start<0)throw Error('Surroundings checkpoint missing in '+stage+' at '+token)
    const pos=start+token.length
    code=code.slice(0,pos)+what+code.slice(pos)
    from=pos+what.length
  }
  let from=0
  const setup=stage==='play'?
    'const $s=globalThis.__cost21,$begin=performance.now();if($s){$s.sCount++;$s.sPresent+=+present;$s.sMark=$begin;}':
    'const $s=globalThis.__cost21;'+(stage==='mobility'?'let $m=$s?.sMark;':'')
  after(head,setup)
  for(const [token,key] of rest){
    const mark=stage==='mobility'?'$m':'$s.sMark'
    const end=key==='sExtra'?'$s.surround+=$now-$begin;$s.sMark=-1;':''
    const stamp=k=>';if($s&&'+mark+'>=0){const $now=performance.now();$s.'+k+'+=$now-'+mark+';'+mark+'=$now;'+end+'}'
    if(key==='fIntegrate'){
      after('c.updateAt=tick\n   }',stamp('fThink'))
    }
    after(token,stamp(key))
  }
  return code
}

export function stageClocks(){
 return {name:'scene-timing',setup(build){
   build.onLoad({filter:/game[\\/](?:world[\\/](?:city|district)|pipeline[\\/]mobility)\.js$/},({path})=>{
     const stage=path.split(/[\\/]/).at(-1).slice(0,-3)
     return {contents:detail(fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n'),stage),loader:'js'}
   })
   build.onLoad({filter:/game[\\/]pipeline[\\/]sectors\.js$/},({path})=>{
     const key='c.versions[c.target]=this.approach.demand(c,c.target)'
     let code=fs.readFileSync(path,'utf8')
     if(!code.includes(key))throw Error('Expected sector demand')
     code=code.replace(key,
       'const $start=performance.now();'+key+';'+
       'if(globalThis.liveTrace?.running&&globalThis.liveTrace?.diagnostics)globalThis.liveTrace.builds.push({time:$start,ms:performance.now()-$start,id:c.id,level:c.target,steps:!!c.steps,active:!!c.active,run:!!c.run,x,z,distance:c.distance})')
     return {contents:code,loader:'js'}
   })
   build.onLoad({filter:/game[\\/]main\.js$/},({path})=>{
     let code=fs.readFileSync(path,'utf8')
     return {contents:code.replace('if(!document.hidden)update(dt,null,stamp)',[
       'if(!document.hidden){',
       ' const entry=performance.now(),first=tick.tick,before=look.native.streams?.changedPackets??0',
       ' if(globalThis.liveTrace?.diagnostics&&!globalThis.liveTrace.catalog){',
       '  globalThis.liveTrace.catalog=city.district.cells.cells.map(c=>({id:c.id,x:c.x,y:c.y,z:c.z,radius:c.radius,advance:c.advance,reach:c.reach,level:c.level,base:c.base,high:c.high,mid:c.mid,held:c.versions.map(j=>+!!j),step:!!c.steps,run:!!c.run,skyline:!!c.skyline}));',
       ' }',
       ' globalThis.__frame21=entry;Object.assign(globalThis.__cost21??={},{surround:0,heroStep:0,particles:0,poseTotal:0,sMark:-1,'+reset+'});update(dt,null,stamp)',
       ' const cpu=performance.now()-entry,s=look.native.streams,m=s.metric,logs=globalThis.liveTrace',
       ' if(logs?.running&&logs.stages){',
       ' const live={...globalThis.__cost21,entry,cpu,dt:dt*1000,steps:tick.tick-first,x:game.a.x,z:game.a.z,yaw:game.camera.view.yaw,patches:s.changedPackets-before,groups:m.groups,active:m.active,resident:m.residentItems,chars:m.characters,transparent:s.transparent?.length||0}',
       ' if(logs.diagnostics){',
       '  const z=game.city.district,slots=z.cells.stats;Object.assign(live,{geo:s.geoBytes,queued:slots.queued,built:slots.built,newMs:slots.buildMs,fades:slots.fades,made:z.metro.status.queued,heap:performance.memory?.usedJSHeapSize,bundleEpoch:s.bundleEpoch,tier:s.resident?.kernel?.stats?.frames,batches:s.ring.length,rebinds:s.rebinds,allocated:s.cursor,cmdSlots:s.commands.buffer.size/100,visibleSlots:s.visible.buffer.size/8,transforms:s.capacity,usedSlots:m.slotCapacity})',
       '  if(logs.stages.length%6===1){const at=performance.now();look.native.device.queue.onSubmittedWorkDone().then(()=>live.done=performance.now()-at)}',
       ' }',
       ' if((logs.stages.length&15)===0){const b=s.actor.stats();live.drawnActors=b.pageDrawsTotal;live.replayedActors=b.pageReusedTotal;live.skipCount=m.omittedDraws;live.claimed=s.bundles.size}',
       ' logs.stages.push(live)',
       ' }',
       '}'
     ].join('\n')),loader:'js'}
   })
   build.onLoad({filter:/game[\\/]client[\\/]play\.js$/},({path})=>{
     const markers=[
       ['function draw(dt,photo=false){','open'],
       ['  city.district?.prepare(cam,a,look)','camera'],
       ['  people.animate(dt,clock,look.night,look.quality,cam)','district'],
       ['  if(gear.sling.visible)','crowd'],
       ['  gear.carrier.visible=carried;gear.sling.visible=tethered','graphics']
     ]
     let code=detail(fs.readFileSync(path,'utf8').replace(/\r\n/g,'\n'),'play')
     for(const [i,[needle,label]] of markers.entries()){
        if(!code.includes(needle)) throw Error('Missing '+needle)
        const instr=i===0?needle+'const $times=globalThis.__cost21??={};let $beg=performance.now();$times.sim=$beg-(globalThis.__frame21??$beg);':('$times.'+label+'=performance.now()-$beg;$beg=performance.now();\n'+needle)
        code=code.replace(needle,instr)
     }
     const timed=[
       ['gestures.update(dt,','heroStep'],
       ['fx.advance(dt,','particles'],
       ['if(steps>=stride){steps%=stride;',null],
       ['applyPose(dt,present)\n  if(studioPose','poseTotal']
     ]
     // Bracket the actual calls. No synthetic actions or time substitution.
     for(const [needle,key] of timed){
       if(!key)continue
       const start=code.indexOf(needle)
       if(start<0)throw Error('Missing timed '+key)
       const end=key==='particles'?code.indexOf('  a.airImpact=0',start):code.indexOf('\n',start)
       const tag='$'+key
       code=code.slice(0,start)+'const '+tag+'=performance.now();'+code.slice(start,end).trimEnd()+
         ';if(globalThis.__cost21)globalThis.__cost21.'+key+'+=performance.now()-'+tag+';\n'+code.slice(end)
     }
     return {contents:code,loader:'js'}
   })
   build.onLoad({filter:/streaming[\\/]src[\\/]geometry\.js$/},({path})=>{
     let code=fs.readFileSync(path,'utf8')
     const stamps=[
       ['const meshes = this.objects;', 'before'],
       ['// Reuse the backing arrays across frames.', 'asset'],
       ['const blockStarts=this.blockStarts;', 'prune'],
       ['this.actor?.prepare(characters, frame);','walk'],
       ['const budget = meshes.length;', 'actor'],
       ['for (let i = 0; i < budget; i++) {','emit'],
       ['// A speculative upload is not a rendered frame.','dynamic'],
       ['this.assets?.update(frame);','expire'],
       ['const base = planBatches', 'surface'],
       ['if (this.sequenceDirty) {\n      const entered', 'plan'],
       ['const A = this.viewData;', 'order'],
       ['this.metric = {\n      drawPath:', 'upload']
     ]
     for(const [i,[needle,label]] of stamps.entries()){
       if(code.indexOf(needle)<0)throw Error('Profiler checkpoint: '+label)
       const tag=i===0?'const $time = globalThis.__cost21 ??= {};let $a=performance.now();':`$time.${label}=performance.now()-$a;$a=performance.now();`
       code=code.replace(needle,tag+'\n    '+needle)
     }
     return {contents:code,loader:'js'}
   })
 }}
}
