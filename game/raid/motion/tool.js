import {Vector3,Quaternion,Euler} from 'three'
import {clamp,smoothstep} from '@arcforge2/core'
import {createGrasp} from '@arcforge2/animation'
import {rail,trigger,cradle} from '../rig/grips.js'
import {fittedGlove} from '../rig/pads.js'

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const spin=(yaw,pitch=0,roll=0)=>new Quaternion().setFromEuler(new Euler(pitch,yaw,roll,'YXZ'))
// Palm-to-handle calibrations measured on the rigid art, independent
// of character posture. Millimetres and degrees. See raid_calibrate_glove.
const fits={
 '02':[-10,-56,34,0,-.5,-9.4],
 '08':[-10,-52,37,-6,1,-9.4],
 '09':[-8,-54,36,0,0,-12.4],
 '36':[5,-59,41,0,-4.5,-6.4]
}
export function trainingTool(prop,options={}){
 const guide=rail(prop)
 const receiver=prop.body.geometry.userData.parts.find(p=>p.name==='OliveShell')
 const guard=receiver?{half:21.5,floor:-1,start:16}:null
 const [hx,hy,hz,pitch,yaw,roll]=fits[prop.id]||[-2,-54,36,0,0,-12.4],deg=Math.PI/180
 const a={side:'R',point:V(),local:V(hx,hy,hz).multiplyScalar(.001),
   rotation:trigger.clone().multiply(spin(yaw*deg,pitch*deg,roll*deg)),orient:8.1,...options.handle}
 const b={side:'L',point:guide.point(V(),guide.min+.48*(guide.max-guide.min)),local:V(0,-.054,.035),rotation:spin(0,0,-.23).multiply(cradle).multiply(spin(0,0,.925)),orient:.27,...options.guard}
 const mass=options.mass??3.2
 const size=prop.range.getSize(V())
 // Principal moments about the local centre. Approximate the receiver
 // as the dense region and allow for the stock and barrel's long axis.
 const square=t=>t*t
 const w=square(.7*size.x),h=square(.54*size.y),l=square(.77*size.z)
 const inertia=V(l+h,l+w,w+h).multiplyScalar(mass/12)
 const center=V(0,.042,prop.stock.z+.45*(prop.muzzle.z-prop.stock.z))
 let aim=0,enabled=false,offset=0
 const mount={mass,center,inertia,coupling:288,primary:a,secondary:b,place,...options}
 const tool=createGrasp(mount),{status}=tool
 // Compact object hull in the anchor palm frame. The two solvers
 // use the same contact samples. Size and extent follow the prop.
 const inside=tool.inside,y=prop.stock.y,z=prop.stock.z
 const channel=(p,q,r)=>({from:inside(p),to:inside(q),radius:r})
 const guideEnd=prop.support.z
 const mag=prop.mag.geometry.boundingBox
 const centerline=Math.max(y,prop.muzzle.y)
 tool.load.shapes=[
    channel(V(0,y-.054,z+.018),V(0,y+.038,z+.018),.022),
    channel(V(0,y+.028,z+.022),V(0,y+.025,.133),.035),
    channel(V(0,y-.015,z+.029),V(0,y-.011,.126),.027),
    channel(V(0,prop.range.max.y-.024,-.071),V(0,prop.range.max.y-.024,.072),.027),
    channel(V(0,mag.min.y+.023,mag.min.z+.026),V(0,mag.max.y-.005,mag.max.z-.022),.029),
    channel(V(0,mag.min.y+.026,mag.max.z-.023),V(0,mag.max.y-.005,mag.min.z+.027),.027),
    channel(V(0,centerline,.101),V(0,centerline,guideEnd),.037),
    channel(V(0,centerline,guideEnd),V(0,prop.muzzle.y,prop.muzzle.z),.018)
 ]
 // The butt extends below the stock landmark. Use the real first
 // stations instead of inferring its bottom from the grip height.
 const rows=[],jacket=new Set(['chest','lumbar','pelvis'])
 for(let i=0;i<prop.shell.length;i+=6){
    const h=prop.shell[i+1],pos=prop.shell[i+2],r=prop.shell[i+3],v=prop.shell[i+4]
    if(pos>z+.131||v<.024)continue
    const radius=Math.min(.032,r+.0015)
    rows.push({p:V(0,h-v+radius,pos),radius})
 }
 for(let i=0;i<rows.length-1;i+=2){
    const start=rows[i],end=rows[Math.min(rows.length-1,i+2)]
    // This padded lower flange contacts the chest panel. The upper
    // arm already meets the hard butt channels above.
    tool.load.shapes.push({...channel(start.p,end.p,.5*(start.radius+end.radius)),only:jacket})
 }
 const point=V(),seat=V(),target=V(),front=V()
 const eye=V(-.049,-.017,.098)
 const stock=tool.inside(prop.stock)
 const sightHeight=prop.range.max.y-.013
 const optic=tool.inside(V(0,sightHeight,-.106))
 const low=V(-.044,-.038,.102)
 const pocket=m=>m.copy(low).lerp(target.set(-.009,.017,.088),aim)
 function place(k,cmd,goal,goals){
    const chest=k.byName.chest,shoulder=k.byName.armR
    const yaw=cmd.look??cmd.heading
    const ready=spin(yaw+.506,.452,-.14)
    const sight=spin(yaw,.01,-.042)
    goal.rotation.copy(ready).slerp(sight,aim)
    // Place the butt against the shoulder pocket, with a lower
    // resting station. Only the tool is commanded, never the joints.
    const pad=seat.copy(shoulder.pos)
    pad.add(pocket(point).applyQuaternion(spin(yaw)))
    goal.position.copy(prop.stock).applyQuaternion(goal.rotation).negate().add(pad)
    const w=status.weight**2
    const seatFrame=spin(yaw),basis=[V(1),V(0,1),V(0,0,1)].map(v=>v.applyQuaternion(seatFrame))
    goals.push({body:'handR',local:stock,position:point.clone(),relativeTo:'armR',relativeLocal:V(),weight:59*w,track:89*w},
       {body:'chest',rotation:chest.q.clone(),orient:.84*w},
       {body:'head',rotation:spin(yaw,.037,.129*aim),orient:1.26*w,track:3.07*w})
    const elbow=target.set(-.331,-.754,.12).normalize().multiplyScalar(k.profile.upper)
    goals.push({body:'foreR',relativeTo:'armR',relativeLocal:V(),position:elbow.clone().applyQuaternion(seatFrame),basis,
       scale:[1.9,.56,.13],weight:4.07*w})
    goals.push({body:'foreL',relativeTo:'armL',relativeLocal:V(),position:V(-.022,-.15,.168).applyQuaternion(seatFrame),basis,
       scale:[1,.23,.1],weight:9.03*w})
    if(aim>.001)goals.push({body:'handR',local:optic,position:basis[2].clone().multiplyScalar(.116),basis,
        relativeTo:'head',relativeLocal:eye,weight:59*aim*w,scale:[1,1,.106],track:142*aim*w})
 }
 function prepare(cmd,d,h){
    // Turn into the open side until the support wrist can reach the
    // rail without straightening the elbow. Compute from this anatomy
    // and the current object sockets, with a bounded approach rate.
    const across=2*d.shoulder
    const span=d.upper+d.lower
    const goal=spin(.506,.452,-.14).slerp(spin(0,.01,-.042),aim)
    const wrist=b.point.clone().sub(prop.stock).sub(point.copy(b.local).applyQuaternion(b.rotation)).applyQuaternion(goal)
    const pad=pocket(point)
    let best=0,cost=Infinity
    for(let i=0;i<=24;i++){
       const yaw=-.025*i
       const delta=seat.copy(pad);delta.x-=across
       delta.applyQuaternion(spin(yaw)).add(wrist)
       const beyond=Math.max(0,delta.length()-.88*span)
       const score=beyond*beyond+.0016*yaw*yaw
       if(score<cost){cost=score;best=yaw}
    }
    const delta=best*status.weight-offset
    offset+=clamp(delta*(1-Math.exp(-h*12)),-h*1.92,h*1.92)
    cmd.yaw+=offset
    cmd.heading+=offset*.32
    cmd.lean+=status.weight*(.063+.077*aim)*(1-smoothstep(.13,.59,cmd.lean))
    cmd.manipulate=tool.manipulate
    cmd.reserve=status.weight*.81
    cmd.passes=7
    // Counterbalance at the hips when the hands are occupied rather
    // than leaning over the carried object with outstretched shoulders.
    const lift=smoothstep(.17,.71,cmd.lean)*status.weight
    cmd.lean-=.347*lift
    cmd.pelvicPitch=(cmd.pelvicPitch??.34*cmd.lean)+.064*lift
    cmd.bounded=true
 }
 function step(motor,command,h,wantAimed=false){
    const dest=enabled&&wantAimed?1:0
    aim+=clamp((dest-aim)*(1-Math.exp(-h*12)),-h*3.1,h*3.1)
    const scene=tool.advance(motor.body,h,enabled)
    if(!status.active){motor.drive(command,h);return}
    const span=motor.profile.thigh+motor.profile.shin
    const ratio=clamp(mass/motor.profile.mass*18,.4,1.4)
    const stance={width:span*(.29+.023*ratio),lead:span*(.148+.048*ratio)}
    command={...command,stance,prepare,sway:.356}
    if(!command.kneel)command.crouch=Math.max(command.crouch||0,status.weight*(.032+.047*aim))
    motor.drive(command,h,scene)
    tool.read(motor.body.rig)
 }
 function present(motor,dt){
    const k=motor.body.rig,B=k.byName
    if(!status.active){prop.root.visible=false;return motor.present(dt)}
    const pose=tool.read(k),iq=pose.rotation.clone().invert()
    prop.root.position.copy(pose.position)
    prop.root.quaternion.copy(pose.rotation)
    prop.root.visible=true
    const grips={}
    for(const t of [a,b]){
       const left=t===b,hand=B['hand'+t.side]
       const on=left?status.closure*(1-smoothstep(.022,.119,status.gap)):status.weight
       const force=smoothstep(.37,1,on)
       const position=hand.pos.clone().sub(pose.position).applyQuaternion(iq)
       const rotation=iq.clone().multiply(hand.q)
       const pad=force>.001?fittedGlove(position,rotation,left,prop,left?t.point:null,force,0,left?null:guard):null
       const goal=t.point.clone().applyQuaternion(pose.rotation).add(pose.position)
       const axis=(left?V(.185,.62,1):V(.035,1,.4)).normalize().applyQuaternion(pose.rotation)
       grips[t.side]={goal,socket:t.local,close:.176+force*(left?.744:.769),pad,axis}
    }
    return motor.present(dt,grips)
 }
 function reset(){tool.reset();enabled=false;aim=offset=0;prop.root.visible=false}
 const direction=()=>front.set(0,0,1).applyQuaternion(tool.mount.rotation)
 return {tool,mount,prop,reset,step,present,direction,get enabled(){return enabled},set enabled(v){enabled=Boolean(v)},get aim(){return aim}}
}