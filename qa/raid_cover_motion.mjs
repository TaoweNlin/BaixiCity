// Run the production cover motor, arm solve and skeletal chain on a flat
// calibration deck. No mock joints, weapon dimensions, or character scale.
import {soleSample,treadDelta,monitorSoles} from './raid_sole.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {s,hero,step,equip,dispose,V} from '../output/wallmotion/harness.mjs'
import {makeArena} from '../game/raid/core/arena.js'
import {makeCover} from '../game/raid/core/cover.js'
import {measure} from '../output/wallmotion/mesh.mjs'
import {shell} from '../output/wallmotion/hull.mjs'
import {wallContact} from '../game/tps/clearance.js'
const arg=process.argv.slice(2)
const weapons=arg.filter(x=>/^\d\d$/.test(x))
const contourName=arg.find(x=>x.startsWith('thigh='))?.slice(6)
const contour=contourName?(await import('./raid_leg_cover.mjs')).coverContours(hero,contourName):null
const sample=Number(arg.find(x=>x.startsWith('mesh='))?.slice(5)||0)
const hz=Number(arg.find(x=>x.startsWith('hz='))?.slice(3)||60),dt=1/hz
const axis=V(0,1,0),world=(p,a)=>p.clone().applyAxisAngle(axis,a.yaw).add(V(a.x,a.y,a.z))
const result={},checks=[],treads=monitorSoles(hero)
const record=(obj,k,v,where)=>{
 if(!Number.isFinite(v))throw new Error('invalid metric '+k+' '+where)
 if(!obj[k]||obj[k].value<v)obj[k]={value:+v.toFixed(4),where}
}
for(const id of weapons.length?weapons:['02','08','09','36','41']){
 await equip(id)
 const hull=sample?shell(s.prop):null
 const cases={}
 for(const low of [true,false])for(const side of [-1,1]){
    const kind=low?'low':'high',x=0,y=0,z=0
    const solid={x,y,z,w:low?1.04:3.92,d:low?4.43:2.82,h:low?1.063:2.28,kind,id:'panel',active:true,cover:true}
    const arena=makeArena({},[solid],{west:-20,east:20,north:-20,south:20,y})
    const a={x:-solid.w/2-2.53,y,z:side*(low?.193:.792),yaw:Math.PI/2,vx:0,vz:0,mode:'idle'}
    const view={yaw:a.yaw,pitch:0}
    const ctrl=makeCover({a,view,arena,s})
    const run={}
    let frame=0,prev=null
    Object.assign(s,{id,cover:null,reload:-1,draw:1,fire:0,aim:0,hurt:0,down:0,swap:-1,kick:0,yaw:0,pitch:0,turn:0,
      heading:a.yaw,actorX:a.x,actorZ:a.z,held:false,sighted:false,shoulder:side,sprint:0,speed:0,side:0,forward:0})
    step({},21,dt)
    treads.reset()
    function advance(label,seconds,params={},pose=null){
       const count=Math.round(hz*seconds),input={fwd:0,side:0,sprint:false,...params}
       for(let i=0;i<count;i++,frame++){
         pose?.(i/count)
         const at=label+'/'+i
         ctrl.update(dt,input)
         const q=s.cover
         assert.ok(q,'unexpected release '+at)
         const aim=q.peek||0
         const p=step({actorX:a.x,actorZ:a.z,heading:a.yaw,turn:a.turn,speed:a.speed,side:-q.slide,
          forward:a.vx*q.nx+a.vz*q.nz,aim,fire:s.held?1:0},1,dt)
         contour?.inspect(p,id,low,side,label,i)
         const head=world(p.head,a),tip=world(s.prop.muzzle.clone().applyQuaternion(s.prop.root.quaternion).add(s.prop.root.position),a)
         const e=run[label]??={}
         const observe=(k,v)=>record(e,k,v,at)
         const trace=(key,f,prev,leg,sole,num)=>{
           if(!arg.includes('footprint'))return
           const vec=v=>v.toArray().map(x=>Math.round(1e3*x))
           const row={id,kind,side,at,key,amount:num,root:[a.x,a.z,a.yaw],fp:vec(f.position),pin:vec(f.pin),original:vec(f.contact.local),fr:vec(f.rotation),diff:f.rotation.angleTo(leg.q),
              target:f.plane.height,ground:f.gap,load:f.held,plan:vec(f.recovery),q:vec(leg.q),ankle:vec(leg.ankle),knee:vec(leg.knee),hip:vec(leg.hip),base:vec(p.base),hold:sole.bottom,
              prev:prev?[vec(prev.ankle),vec(prev.q),prev.bottom,prev.held,vec(prev.pin)]:null}
           console.log('sole',JSON.stringify(row))
         }
         if(prev){
           observe('headMm',prev.head.distanceTo(head)*1000)
           observe('tipMm',prev.tip.distanceTo(tip)*1000)
           observe('hipMm',prev.base.distanceTo(world(p.base,a))*1000)
           observe('ribAngle',prev.q.angleTo(p.bodyQ)*180/Math.PI)
         }
         observe('spineDeg',p.bodyQ.angleTo(p.hipsQ)*180/Math.PI)
         if(q.weight>.999){
           observe('shoeSpan',p.right.ankle.distanceTo(p.left.ankle))
           if(Math.abs(q.slide)>.6&&low)observe('kneeDepth',Math.max(0,.15-Math.min(p.right.knee.y,p.left.knee.y)))
         }
         const feet=[],material=treads.measure()
         for(const [j,leg] of [p.right,p.left].entries()){
           const offset=hero.profile.soleMM
           const pos=world(leg.ankle,a)
           const motor=hero.stride.motion
           const body=motor.motor.rig.profile,sole=soleSample(leg,motor.feet[j],a,hero.profile)
           const lowPoint=offset.reduce((min,[z,h])=>Math.min(min,pos.y+V(0,-.001*h,.001*z).applyQuaternion(leg.q).y),10)
           observe('floorMm',Math.max(0,-lowPoint*1000))
           if(lowPoint<-.00001)trace('depth'+j,motor.feet[j],prev?.feet[j]?.sole,leg,sole,-lowPoint*1000)
           observe('legError',Math.max(Math.abs(leg.hip.distanceTo(leg.knee)-body.thigh),Math.abs(leg.ankle.distanceTo(leg.knee)-body.shin))*1000)
           observe('armError',Math.max(Math.abs((j?p.o:p.a).sh.distanceTo(p.contacts[j].elbow)-hero.grip.upper),Math.abs(p.contacts[j].wrist.distanceTo(p.contacts[j].elbow)-hero.grip.lower))*1000)
           if(prev&&q.weight>.999){
             const old=prev.feet[j]
             if(lowPoint<.0011&&old.low<.0011)observe('ankleTravelMm',Math.hypot(pos.x-old.pos.x,pos.z-old.pos.z)*1000)
             if(sole.held&&old.sole.held)observe('pivotMm',treadDelta(old.sole,sole))
             if(material[j]!==null){
                const slip=material[j]
                observe('slipMm',slip)
                if(slip>.49)trace('slip'+j,motor.feet[j],old.sole,leg,sole,slip)
             }
             observe('kneeMm',prev.feet[j].knee.distanceTo(world(leg.knee,a))*1000)
           }
           feet.push({pos,sole,knee:world(leg.knee,a),low:lowPoint})
         }
         if(q.exposure>.956&&q.ready){
            observe('badShot',+!!s.coverBreach)
            if(s.coverBreach&&arg.includes('contacts')){
              const g=s.prop.root,hand=p.contacts[0],req={direction:q.side,edge:q.edge,dist:q.dist,height:q.height,lateral:q.port==='side'||!q.low}
              console.log('obstructed',id,kind,side,at,[q.peek,q.blind,hand.gap,wallContact(s.prop.shell,g.position,g.quaternion,req,.002),...g.position.toArray(),...p.a.sh.toArray(),...s.coverLine.muzzle.toArray()].map(t=>Math.round(1e3*t)).join(' '))
            }
            const shot=V(0,0,1).applyQuaternion(s.prop.root.quaternion)
            observe('errorDeg',shot.angleTo(V(Math.sin(s.yaw)*Math.cos(s.pitch),Math.sin(s.pitch),Math.cos(s.yaw)*Math.cos(s.pitch)))*180/Math.PI)
         }
         if(sample&&q.weight>.2&&(i%3===0||i===count-1||arg.includes('palm')&&(label==='flankBlind'||label==='tuck'))){
           const d=measure({stride:sample,contact:hull,edge:Math.max(.003,q.edge)})
           if(arg.includes('contacts')&&d.front.gun>.0001){
             const prop=s.prop,m=prop.root,hand=p.contacts[0]
             const wall={direction:q.side,edge:q.edge,dist:q.dist,height:q.height,lateral:q.port==='side'||!q.low}
             const touch=pt=>wallContact(prop.shell,pt,m.quaternion,wall,.002)
             console.log('intrusion',id,kind,side,at,d.pos.gun,[q.peek,q.blind,hand.gap,touch(hand.goal),touch(m.position),...m.position.toArray()].map(v=>Math.round(v*1000)))
           }
           if(arg.includes('palm')&&(label==='flankBlind'||label==='tuck')&&(i>=18||label==='tuck'&&i<12)){
              const h=p.contacts[1],f=v=>v.toArray().map(d=>Math.round(1000*d)).join('/')
              console.log('palm',id,kind,side,at,q.port,Math.round(q.dist*1e3),Math.round(q.blind*1000),d.pos.LDigit,Math.round(d.front.LDigit*1000),...[p.o.sh,h.elbow,h.wrist,h.centre,h.goal].map(f))
           }
           for(const [key,z] of Object.entries(d.front))if(z>0)record(e,key==='gun'?'gunWallMm':'bodyWallMm',z*1000,at+'/'+key)
           for(const [key,z] of Object.entries(d.bump))if(!/Hand|Digit|Radius|Forearm/.test(key))record(e,'gunBodyMm',z,at+'/'+key)
           if(low&&q.weight>.999&&q.exposure<.01&&Math.abs(q.slide)<.05){
             for(const [key,z] of Object.entries(d.top))if(/Head|Hair|Fringe/.test(key))record(e,'hairMm',Math.max(0,z-q.height)*1000,at+'/'+key)
           }
         }
         if(arg.includes('track')&&side===(arg.includes('minus')?-1:1)&&low!==arg.includes('high')&&arg.includes(label)){
           console.log(label,i,[q.edge,q.facing,q.peek,q.blind,...[p.base,p.right.knee,p.right.ankle,p.left.knee,p.left.ankle,p.right.hip,p.left.hip].flatMap(v=>v.toArray())].map(x=>Math.round(x*1000)).join(' '))
         }
         prev={head,tip,q:p.bodyQ.clone(),base:world(p.base,a),feet}
       }
    }
    ctrl.toggle()
    advance('enter',.97)
    advance('idle',.29)
    s.sighted=true;advance('aim',.64)
    advance('kick',.23,{},u=>s.kick=Math.max(0,Math.sin(13*u)))
    s.kick=0;s.sighted=false;advance('retract',.522)
    s.held=true;advance('blind',.61)
    s.sighted=true;advance('raise',.38)
    s.held=false;s.sighted=false;advance('recover',.647)
    advance('travel',low?1.49:.52,{side})
    advance('stop',.52)
    s.sighted=true;advance('flank',.65)
    s.sighted=false;advance('hide',.51)
    s.held=true;advance('flankBlind',.63)
    s.held=false;advance('tuck',.48)
    advance('reverse',.78,{side:-side})
    advance('settle',.5)
    advance('reload',1.61,{},u=>s.reload=u);s.reload=-1
    if(!low){
      s.sighted=true;advance('ready',.96)
      if(!(ctrl.held?.peek>.99))console.log('Not ready',JSON.stringify(Object.fromEntries(Object.entries(ctrl.held).filter(([k,v])=>typeof v!=='object'))))
      assert.ok(ctrl.held?.peek>.99)
      const oldSide=ctrl.held.side
      ctrl.side('shoulderDown');advance('confirmEdge',.36);ctrl.side('shoulderUp')
      advance('swapEdge',2.21)
      assert.equal(ctrl.held.side,-oldSide)
      assert.ok(ctrl.held?.ready&&ctrl.held.peek>.99)
      s.sighted=false;advance('return',.69)
    }
    const large={}
    for(const [k,r] of Object.entries(run))for(const [key,z] of Object.entries(r))record(large,key,z.value,z.where)
    checks.push(()=>{
    for(const key of ['armError','legError','errorDeg','badShot','floorMm']){
      assert.ok(large[key]&&large[key].value<.01,JSON.stringify([id,kind,side,key,large[key]]))
    }
    assert.ok(large.slipMm&&large.slipMm.value<.5,JSON.stringify([id,kind,side,'plant slip',large.slipMm]))
    for(const label of ['aim','kick','blind','flank','flankBlind']){
       assert.equal(run[label].badShot?.value,0,'no clear shot '+[id,kind,side,label])
    }
    })
    console.log(id,kind,side,Object.entries(large).filter(([k])=>!['armError','legError','floorMm','errorDeg','badShot'].includes(k)||large[k].value>.01).map(([k,x])=>k+'='+x.value+'@'+x.where).join(' '))
    cases[kind+side]={large,run}
  }
  result[id]=cases
}
mkdirSync('output/raid10',{recursive:true})
if(!contourName)writeFileSync('output/raid10/rig-'+(weapons.join('')||'all')+'-'+hz+'-'+sample+'.json',JSON.stringify(result,null,1))
treads.dispose();dispose()
contour?.finish()
for(const check of checks)check()
