import * as T from 'three';
import {footTrack,followTibia,soleFloor,rollDistance} from './ankle.js';
import {DEFAULT_RIG_PROFILE} from '../rig/profile.js';
const D = Math.PI/180, V=(...v)=>new T.Vector3(...v), axis=V(0,1,0);
const twist=(v,a)=>v.applyAxisAngle(axis,a*D);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const wrap=(x)=>x-360*Math.floor((x+180)/360);
const rot=(y,p=0,r=0)=>new T.Quaternion().setFromEuler(new T.Euler(p*D,y*D,r*D,'YXZ'));
const vec=(a,e)=>V(Math.sin(a*D)*Math.cos(e*D),Math.sin(e*D),Math.cos(a*D)*Math.cos(e*D));
const P={};
export { P as poses, D, V, rot, vec, clamp, mix, wrap };
// cm, degrees. The character faces +Z. Right limbs are on the negative X side.
// body: pelvis height, hips yaw, chest yaw, pitch, roll, local gaze and nod
// foot: lateral, forward, lift, toe heading, toe pitch, knee heading
// hand: shoulder-centre-relative XYZ, direction of the light stroke, elbow pole
export function pose(name,b,r,l,a,o){
  function foot(v){let [x,z,h=0,y=0,p=0,k=y]=v;return [x,z,h,y,p,k]}
  let [h,hy,y,p,bk=0,g=0,n=0]=b, [x,u,z,az,el,bend=0]=a,[ox,ou,oz,ob=0]=o;
  P[name]=[h,hy,y,p,bk,g,n,...foot(r),...foot(l),x,u,z,az,el,bend,ox,ou,oz,ob];
}
pose('stand',[99,0,-5,1,0,4],[-19,2,0,-13],[19,-2,0,14],[-33,-45,17,101,-6],[26,-52,6]);
export function variant(name,original,changes){
  const base=Array.from(P[original]);
  for(const [idx,val] of Object.entries(changes)) base[+idx]=val;
  P[name]=base;
}
variant('stand','stand',{0:98,1:-3,2:-8,3:0,4:2,5:5,6:3,7:-23,8:1,13:23,14:-1,19:-31,20:-45,21:-12,22:94,23:-4,25:28,26:-51,27:4});
// Shape-preserving cubic interpolation keeps held poses fixed and prevents overshoot at the ground.
export function curves(keys,circular=[]) {
  const count=keys.length, width=keys[0].length-1;
  for(let i=1;i<count;i++){
    if(keys[i][0]<=keys[i-1][0])throw Error('Key times must increase at '+keys[i][0]);
    for(const c of circular)keys[i][c+1]=keys[i-1][c+1]+wrap(keys[i][c+1]-keys[i-1][c+1]);
  }
  const tangents=keys.map((k,i)=>{
    const prev=keys[Math.max(0,i-1)],next=keys[Math.min(count-1,i+1)];
    const dt1=k[0]-prev[0],dt2=next[0]-k[0];
    return k.slice(1).map((v,j)=>{
      if(!i||i===count-1)return 0;
      const a=(v-prev[j+1])/dt1,b=(next[j+1]-v)/dt2;
      if(a*b<=0) return 0;
      const x=2*dt2+dt1,y=dt2+2*dt1;
      return (x+y)/(x/a+y/b);
    });
  });
  return (t)=>{
    if(t<=keys[0][0])return keys[0].slice(1);
    if(t>=keys[count-1][0])return keys[count-1].slice(1);
    let i=0;
    while(i<count-2 && keys[i+1][0]<t)i++;
    const a=keys[i],b=keys[i+1],dt=b[0]-a[0],f=clamp((t-a[0])/dt,0,1);
    const ss=f*f*(3-2*f),h0=dt*f*(1-f)*(1-f),h1=dt*f*f*(f-1);
    const vals=Array(width);
    for(let j=0;j<width;j++) vals[j]=mix(a[j+1],b[j+1],ss)+h0*tangents[i][j]+h1*tangents[i+1][j];
    return vals;
  };
}
// Degree of attachment to the waist mount. Draw and return are continuous channels.
const seated=new Set(('stand seal ready draw coil low load unfold walkBack relax4 pull4 return4 recover4 openKnee4 riseFrom4 settle4 '+
  'dashA dashB dashC skidF pushF dashLow dodge dodgeLoad recoil backFloat backReach spread stretch beforeS exLoad compressEx ground groundHold groundUp braced '+
  'legT peakT foldT boltT holdT lowerT balanceT landT overstepT setT run1 run2 run3 run4').split(' '));
const seatOf=n=>typeof n!=='string'?0:seated.has(n)||n.startsWith('listen')?1:n==='setPoint4'?.65:n==='guideIn'?.47:n==='brake3'||n==='kneeT'?.46:0;
export function compile(keys) {
  const frames=keys.map(([t,name,z=0,x=0])=>{
    const data=typeof name==='string'?P[name]:name;
    if(!data||data.length!==29||data.some(v=>!Number.isFinite(v))) throw Error('Invalid pose '+name+' at '+t+' '+data?.length);
    return [t,...data,z,x,seatOf(name)];
  });
  const sample=curves(frames,[1,2,3,4,10,12,16,18,22,23]);
  const animate=t=>solve(sample(t));animate.channels=sample;return animate;
}
// Parameterized default RigProfile (legacy PILOT alias preserved for compatibility).
export const PILOT=DEFAULT_RIG_PROFILE;
export function joint(base,tip,pole,a,b,side=0,prior=null,dt=.01667,floor=.110,maxRate=side?31:42) {
  const normal=tip.clone().sub(base),d=clamp(normal.length(),Math.abs(a-b)+.0001,a+b-.0002);
  normal.normalize();tip.copy(base).addScaledVector(normal,d);
  pole.addScaledVector(normal,-pole.dot(normal));
  if(pole.lengthSq()<.0001) pole.crossVectors(normal,V(1,0,0));
  const h=(a*a-b*b+d*d)/(2*d);
  const mid=base.clone().addScaledVector(normal,h), radius=Math.sqrt(Math.max(0,a*a-h*h));
  pole.normalize();
  // Resolve the elbow/knee on its circle of possible locations. Retain the previous
  // bend side around a singularity, and restrict the arc to points above the floor.
  if(radius>.001){
    const up=V(0,1,0).addScaledVector(normal,-normal.y);
    if(up.lengthSq()<1e-7)up.copy(V(1,0,0)).addScaledVector(normal,-normal.x);
    up.normalize();
    const right=V().crossVectors(up,normal).normalize();
    const maxA=side?Math.acos(clamp((floor-mid.y)/Math.max(.00001,radius*up.y),-1,1)):Math.PI;
    let value=Math.atan2(pole.dot(right),pole.dot(up));
    if(prior){
      const q=prior.clone().sub(mid),px=q.dot(right),py=q.dot(up);
      if(px*px+py*py>.0000001){
        let last=Math.atan2(px,py);
        if(Math.abs(value)>maxA&&Math.abs(last)>1.32&&Math.abs(value-last)>Math.PI)value=Math.sign(last)*maxA;
        value=clamp(value,-maxA,maxA);last=clamp(last,-maxA,maxA);
        let diff=value-last;
        if(maxA>=Math.PI-.00001)diff=Math.atan2(Math.sin(diff),Math.cos(diff));
        const limit=clamp(dt,0,.065)*maxRate;
        value=last+clamp(diff,-limit,limit);
        if(maxA>=Math.PI-.00001)value=Math.atan2(Math.sin(value),Math.cos(value));
      }
    }
    value=clamp(value,-maxA,maxA);
    pole.copy(up).multiplyScalar(Math.cos(value)).addScaledVector(right,Math.sin(value));
  }
  return mid.addScaledVector(pole,radius);
}
// Steer the request itself when the limb folds tightly. In that configuration a
// centimetre of straight-line hand travel can otherwise reverse the entire pole.
function smoothstepCm(x,a,b){const f=clamp((x-a)/(b-a),0,1);return f*f*(3.-2.*f)}
const easePlant=clearance=>Math.max(0,1-clearance/14);
function approach(base,goal,oldBase,oldEnd,dt,maxTurn,minLength,maxDelta,ground,floorY=.083){
 if(!oldBase||!oldEnd)return;
 const prior=oldEnd.clone().sub(oldBase),want=goal.clone().sub(base);
 const length=clamp(want.length(),Math.max(minLength,prior.length()-maxDelta*dt),prior.length()+maxDelta*dt);
 const angle=prior.angleTo(want),cap=maxTurn*dt;
 if(angle>cap&&angle>1e-6){
   const q=new T.Quaternion().setFromUnitVectors(prior.normalize(),want.normalize());
   want.copy(prior).applyQuaternion(new T.Quaternion().slerp(q,cap/angle));
 }
 goal.copy(base).addScaledVector(want.normalize(),length);
 if(ground)goal.y=Math.max(floorY,goal.y);
}
// Transport the previous local frame onto the new segment and correct only twist.
// At a pole parallel to the limb, projected front vectors can reverse in a single
// frame even if both joints are continuous.
const basisX=V(1,0,0),basisZ=V(0,0,1);
function orientation(a,b,guide,old,dt,rate){
 const up=a.clone().sub(b).normalize();
 const target=guide.clone().addScaledVector(up,-guide.dot(up)),length=target.length();
 if(length<1e-5){
   target.copy(Math.abs(up.x)<.8?basisX:basisZ);
   target.addScaledVector(up,-target.dot(up))
 }
 target.normalize();
 if(old){
   const priorAxis=axis.clone().applyQuaternion(old);
   const transport=new T.Quaternion().setFromUnitVectors(priorAxis,up);
   const prior=basisZ.clone().applyQuaternion(old).applyQuaternion(transport);
   const roll=Math.atan2(V().crossVectors(prior,target).dot(up),prior.dot(target));
   const cap=clamp(dt,0,.052)*rate*clamp(length/.29,.028,1);
   target.copy(prior).applyAxisAngle(up,clamp(roll,-cap,cap));
 }
 const right=V().crossVectors(up,target).normalize();
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,V().crossVectors(right,up).normalize()));
}
export function orientRig(s,before,dt){
  const frames={},forward=basisZ.clone().applyQuaternion(s.bodyQ),side=basisX.clone().applyQuaternion(s.bodyQ);
  function add(id,a,b,guide,rate){
    frames[id]=orientation(a,b,guide,before?.[id],dt,rate);
  }
  for(const [name,leg,arm,sign] of [['R',s.right,s.a,-1],['L',s.left,s.o,1]]){
     const share=s.profile?s.profile.thigh/(s.profile.thigh+s.profile.shin):.509;
     const ray=leg.knee.clone().sub(leg.hip.clone().lerp(leg.ankle,share));
     const length=ray.length();
     const knee=ray.normalize().lerp(basisZ.clone().applyQuaternion(leg.q),.23*clamp(1-length/.14,0,1)).normalize();
     add('thigh'+name,leg.hip,leg.knee,knee,30);
     add('shin'+name,leg.knee,leg.ankle,knee,30);
     const ref=forward.clone().addScaledVector(side,sign*.45).normalize();
     add('arm'+name,arm.sh,arm.elbow,ref,24);
     add('fore'+name,arm.elbow,arm.hand,ref,29);
     if(sign<0){
       const f=frames.foreR,across=basisX.clone().applyQuaternion(f),up=axis.clone().applyQuaternion(f);
       const grip=s.dir.clone().addScaledVector(up,-up.dot(s.dir));
       if(across.dot(grip)<0)grip.negate();
       const bias=across.lerp(grip,.68).normalize();
       const guide=V().crossVectors(bias,up).normalize();
       add('handR',arm.elbow,arm.hand,guide,32);
     }
  }
  add('stroke',s.a.hand,s.end,s.a.hand.clone().sub(s.a.elbow).normalize(),39);
  return frames;
}
export function solve(j,prev=null,dt=1/60,withFrames=true,profile=null) {
  const rpSpec=profile??DEFAULT_RIG_PROFILE;
  const legThigh=rpSpec.thigh??.46,legShin=rpSpec.shin??.445;
  const legReach=Math.max(.2,legThigh+legShin-.002);
  const footFloor=rpSpec.footFloor??.083;
  const hipOffsetY=rpSpec.hipOffsetY??-.015;
  const hipWidth=rpSpec.hip??.102;
  const waistH=rpSpec.waistHeight??.147;
  const chestH=rpSpec.chestHeight??.266;
  const neckY=rpSpec.neckOffsetY??.091,neckZ=rpSpec.neckOffsetZ??.012;
  const headH=rpSpec.headHeight??.155,headZ=rpSpec.headOffsetZ??.014;
  const handFloor=rpSpec.handFloor??.075;
  let [h,hy,y,p,r,g,n,rx,rz,rh,ry,rp,rk,lx,lz,lh,ly,lp,lk,ax,ay,az,da,de,ab,ox,oy,oz,ob,front,side,seat=0]=j;
  const displace=V(side*.01,0,front*.01);
  const pivot=j.turn,stroke=pivot||j.stride;
  const runningRoll=stroke?mix(r*.21,stroke.roll,stroke.weight):r*.21;
  const support=j.balance;
  const hipRoll=support?mix(runningRoll,support.roll,support.weight):runningRoll;
  const rawPitch=wrap(p),tilt=rawPitch*mix(.2,1,clamp((Math.abs(rawPitch)-78)/68,0,1));
  const hipsQ=rot(hy,tilt,hipRoll),bodyQ=rot(y,p,r);
  let base=V(0,h*.01,0).add(displace);
  // The support layer translates the pelvis only. Ankle targets and the
  // travel planner remain in the original capsule frame.
  if(support){base.x+=support.x*support.weight;base.z+=support.z*support.weight;}
  const foot=(x,z,l,ang,d,k,i)=>{
    const toe=Math.max(0,Math.sin(d*D)*.144),heel=Math.max(0,-Math.sin(d*D)*.058);
    const sn=Math.sin(d*D),cs=Math.cos(d*D);
    const sole=Math.max(footFloor,.0665*cs+Math.max(.1555*sn,-.0575*sn)+.0167,
                          .064*cs+Math.max(.1585*sn,-.0565*sn)+.0185);
    // A lifted foot is tracked at the ankle. Fading out ground roll
    // prevents the boot turning over from pumping a fully extended knee.
    const grounded=profile?1-clamp((l-19)/51,0,1):1;
    const rise=stroke?mix(footFloor+toe+heel,sole,stroke.weight):footFloor+(toe+heel)*grounded;
    const target=V(x*.01,rise+Math.max(0,l*.01),z*.01).add(displace);
    const hull=profile?.soleMM;
    const track=hull?footTrack(j.stride,i,d,l,i<0?prev?.right:prev?.left,dt,ang):null;
    if(track){
      const ground=soleFloor(hull,track.roll);
      const blend=Math.max(1.-smoothstepCm(l,1.6,9.),track.drive*smoothstepCm(track.phase,10.04,11.28));
      target.x+=track.travel*Math.sin(ang*D);
      target.z+=track.travel*Math.cos(ang*D);
      const drop=track.drive*smoothstepCm(l,17.,54.)*.059;
      target.y=track.settle?ground:target.y+blend*(ground-rise)-drop;
    }
    let hip=V(i*hipWidth,hipOffsetY,0).applyQuaternion(hipsQ);
    if(l<12){
      const diff=target.clone().sub(displace).sub(hip);
      if(support){diff.x-=support.x*support.weight;diff.z-=support.z*support.weight;}
      const plane=Math.hypot(diff.x,diff.z);
      const maxY=Math.sqrt(Math.max(.025,legReach**2-plane**2))+target.y-hip.y;
      if(j.stride?.directed){
        // Near full extension a millimetre of reach becomes several
        // degrees of knee flexion. Ease the pelvis into the support arc
        // ahead of that point instead of hitting the rigid IK boundary.
        const near=.031;
        const loss=base.y-maxY+.003;
        const drop=loss<-near?0:loss>near?loss:(loss+near)**2/(4*near);
        base.y-=Math.min(.063,drop)*(1-smoothstepCm(l,1.4,12));
      }else if(maxY<base.y)base.y-=Math.min(.065,base.y-maxY)*clamp(1-l/12,0,1);
    }
    // Rotate the boot's support envelope as well as its ankle. The front of a
    // pitched foot can touch the floor while the ankle is still well above it.
    const floor=hull?soleFloor(hull,track.roll):j.stride?sole:Math.max(sole,footFloor*Math.abs(cs)+Math.max(.168*sn,-.074*sn));
    return {hip,target,q:rot(ang,d,0),k,i,l,floor,track,ang};
  };
  const R=foot(rx,rz,rh,ry,rp,rk,-1),L=foot(lx,lz,lh,ly,lp,lk,1);
  if(prev&&(j.stride?.directed||j.settling)&&dt>0){
    // Keep the plantar correction as the sole unloads. Releasing a
    // fully extended back leg must not pop the pelvis up in one frame.
    const cap=prev.base.y+dt*(j.settling?.62:.91+.49*(j.stride.gaitWeight??0));
    base.y=Math.min(base.y,cap);
  }
  // The hind foot can still be loaded while a diagonal launch rotates
  // the body through 90–130 degrees. Borrow the last few centimetres of
  // horizontal reach at the pelvis, then carry that offset into toe-off.
  // Only the visible skeleton moves. Capsule speed and the plant stay put.
  let stanceBias=null;
  if(j.stride){
    const stance=[R,L],feet=j.stride.feet;
    const bias=prev?.stanceBias?prev.stanceBias.clone().multiplyScalar(Math.exp(-dt*28)):V();
    for(let i=0;i<2;i++){
      const part=stance[i];
      if(!feet[i].contact||part.l>.03)continue;
      const d=part.target.clone().sub(part.hip).sub(base).sub(bias);
      const flat=Math.hypot(d.x,d.z);
      const room=Math.sqrt(Math.max(.0001,(legReach-.0005)**2-d.y*d.y));
      if(flat>room){
        const excess=(flat-room)/flat;
        bias.x+=d.x*excess;bias.z+=d.z*excess;
      }
    }
    if(prev&&dt>0&&j.stride.directed){
       const from=prev.stanceBias||V();
       bias.sub(from).clampLength(0,dt*.82).add(from);
     }
     if(bias.lengthSq()>.00000001){
       stanceBias=bias.clampLength(0,.114);base.add(stanceBias);
       for(let i=0;i<2;i++)if(!feet[i].contact)stance[i].target.addScaledVector(bias,clamp(stance[i].l/12,0,1));
    }
  }
  function leg({hip,target,q,k,i,l,floor,track,ang}) {
    hip.add(base);
    const past=i<0?prev?.right:prev?.left;
    const aiming=pivot?easePlant(pivot.feet[i<0?0:1].clear)*pivot.weight:0;
    // A measured sole already provides the lower bound. Applying the
    // old generic 83 mm floor only after a history sample caused a small
    // jump on the second simulation tick.
    approach(hip,target,past?.hip,past?.ankle,dt,36+aiming*10,.235,23+aiming*7,!track,footFloor);
    target.y=Math.max(target.y,floor);
    // Preserve contact first. When a pose is wider than the legs, correct in the horizontal plane.
    const d=target.clone().sub(hip),dist=Math.hypot(d.x,d.z);
    if(l<15 && d.length()>legReach&&dist>.001){
      const f=mix(Math.min(1,Math.sqrt(Math.max(.001,legReach**2-d.y*d.y))/dist),1,clamp(l/15,0,1));
      target.x=hip.x+d.x*f;target.z=hip.z+d.z*f;
    }
    // Roll through toe-off with some knee flexion left. When a
    // shortening stride meets a still extended shin, let a free heel
    // rise a little instead of accelerating the knee into full extension.
    if(track&&j.stride?.directed&&l>1.2){
      const swing=smoothstepCm(l,1.2,7.1);
      const span=target.distanceTo(hip);
      const excess=span-(legThigh+legShin-.024);
      const raise=excess<-.02?0:excess>.02?excess:(excess+.02)**2/.08;
      target.y+=Math.min(.044,raise)*swing;
    }
    const normal=target.clone().sub(hip).normalize();
    // In a relaxed stance the toes can point out while the thighs fall
    // almost vertically. Preserve the authored knee line under load.
    const soft=profile?clamp((base.y-.84)/.125,0,1)*clamp((-normal.y-.89)/.078,0,1)*clamp(1-l/12,0,1)*(1-(pivot?.weight||0)):0;
    // Work in pelvis space; authored rotations may have already passed 360°.
    const trackWeight=(j.stride?.cross??0)*(1.-(j.stride?.gaitWeight??0));
    const bend=mix(k-clamp(wrap(k-hy),-22,22)*.68*soft,hy*.43+i*8.,trackWeight);
    const basis=twist(V(i*.16,-1,.045),bend).normalize();
    const kneePole=twist(V(i*(.04-.043*soft),.043,1),bend).applyQuaternion(new T.Quaternion().setFromUnitVectors(basis,normal));
    const kneeAt=pole=>joint(hip,target,pole,legThigh,legShin,i,past?.knee,dt,rpSpec.kneeFloor);
    let knee=kneeAt(track?kneePole.clone():kneePole);
    if(track){
      const toe=followTibia(track,target,knee,ang,i);
      const minY=soleFloor(profile.soleMM,toe.pitch)+Math.abs(toe.bank)*.00123+track.gap;
      // Roll a loaded foot around the supporting sole instead of pushing
      // the toes through the floor. Re-solve the leg at the new point.
      const pin=(1.-smoothstepCm(l,.1,9.6))*(1.-smoothstepCm(target.y-minY,0,.059));
      const step=(rollDistance(toe.pitch)-rollDistance(track.roll))*pin;
      const slack=1.72*track.gap;
      const f=Math.max(0,slack-Math.abs(target.y-minY));
      const level=Math.max(minY+track.soleGap,target.y)+(slack>1.e-6?f*f/(4*slack):0);
      if(level>target.y+.000001||Math.abs(step)>.000001){
        target.y=level;
        target.z+=Math.cos(toe.yaw*D)*step;
        target.x+=Math.sin(toe.yaw*D)*step;
        knee=kneeAt(kneePole);
      }
      q=rot(toe.yaw,toe.pitch,toe.bank);
      return {hip,knee,ankle:target,q,pitch:toe.pitch,yaw:toe.yaw,cue:track.cue};
    }
    return {hip,knee,ankle:target,q};
  }
  const right=leg(R), left=leg(L);
    // While a lateral step changes direction, open both knees along
    // their bend circles. Keep the supporting soles and bone lengths.
    // Preserve part of the previous tangential velocity for a few ms.
    if(j.stride?.pass>.2&&dt>0){
      const gap=left.knee.x-right.knee.x;
      const opening=(j.stride.counter||0)*(1-smoothstepCm(gap,.094,.389));
      for(const sign of [-1,1]){
        const leg=sign<0?right:left,prior=sign<0?prev?.right:prev?.left;
        if(opening>.0001){
          const weight=opening*smoothstepCm(j.stride.pass,.3,.7);
          const axis=leg.ankle.clone().sub(leg.hip).normalize();
          leg.knee.sub(leg.hip).applyAxisAngle(axis,-sign*0.232*weight).add(leg.hip);
          if(prior?.kneeVelocity){
            const radial=leg.knee.clone().sub(leg.hip);
            const tangent=axis.clone().cross(radial);
            const forecast=prior.knee.clone().addScaledVector(prior.kneeVelocity,dt).sub(leg.knee);
            const angle=forecast.dot(tangent)/Math.max(.001,tangent.lengthSq());
            const carry=Math.exp(-dt*63)*smoothstepCm(weight,0,.25);
            leg.knee.copy(radial.applyAxisAngle(axis,clamp(angle,-.15,.15)*carry)).add(leg.hip);
          }
        }
        if(prior)leg.kneeVelocity=leg.knee.clone().sub(prior.knee).multiplyScalar(1/dt).clampLength(0,3.6);
      }
    }
  const spineQ=hipsQ.clone().slerp(bodyQ,pivot?mix(.70,.47,pivot.weight):.70);
  const waist=base.clone().add(V(0,waistH,0).applyQuaternion(spineQ));
  const chest=waist.clone().add(V(0,chestH,0).applyQuaternion(bodyQ));
  const neck=chest.clone().add(V(0,neckY,neckZ).applyQuaternion(bodyQ));
  const headQ=bodyQ.clone().multiply(rot(g,n-clamp(rawPitch*.58,-27,42)*clamp((175-Math.abs(rawPitch))/42,0,1),-r*.32));
  if(pivot){
     // Keep the gaze in world yaw when the torso is folded. Rotating around
     // the bent spine alone would roll the face over with the shoulders.
     const look=rot(y+g,clamp(.25*rawPitch+.46*n,-18,34),r*.46-hipRoll*.15);
     headQ.slerp(look,.81*pivot.weight*(1-(pivot.fold||0)));
  }
  const head=neck.clone().add(V(0,headH,headZ).applyQuaternion(headQ));
  seat=clamp(seat,0,1);
  const lower=clamp((.87-base.y)/.43,0,1),sweepBack=clamp(-Math.sin(hy*D),0,1);
  // During a sprint the tucked hand rides higher on the waist. Dampen
  // pelvic yaw here so the small wrist excursion never straightens the arm.
  const carry=profile?(j.carry??(j.stride?j.stride.sprint*j.stride.weight:0)):0;
  const beltQ=carry?rot(hy+wrap(y-hy)*.39*carry,tilt*(1-.3*carry),hipRoll):hipsQ;
  const mount=base.clone().add(V((rpSpec.dockX??0)+.074*carry,.007+.04*lower+.079*carry,(rpSpec.dockZ??-.171)+.012*carry).applyQuaternion(beltQ));
  const axisQ=beltQ.clone().multiply(rot((rpSpec.dockYaw??0)+3*carry,0,-5-lower*(9+29*sweepBack**2)));
  const carryAxis=V(1,0,0).applyQuaternion(axisQ);
  const grip=mount.clone().addScaledVector(carryAxis,-.306);
  function arm(x,v,z,bend,i) {
    const sh=chest.clone().add(V(i*(rpSpec.shoulder??.203),rpSpec.rise??-.009,.003).applyQuaternion(bodyQ));
    const hand=chest.clone().add(twist(V(x*.01,v*.01,z*.01),y));
    if(i<0&&seat>0)hand.lerp(grip,seat);
    hand.y=Math.max(handFloor,hand.y);
    const past=i<0?prev?.a:prev?.o;
    approach(sh,hand,past?.sh,past?.hand,dt,48,.162,24,false,handFloor);
    const basis=twist(V(i*.46,-.88,.17),y).normalize();
    const bendAxis=hand.clone().sub(sh).normalize();
    const reachBack=profile&&i<0?seat:0;
    const elbowPole=twist(V(i*(.53+bend*.012-(.81-.52*carry)*reachBack),0,-.94),y);
    elbowPole.addScaledVector(basis,-elbowPole.dot(basis));
    elbowPole.applyQuaternion(new T.Quaternion().setFromUnitVectors(basis,bendAxis));
    const elbow=joint(sh,hand,elbowPole,rpSpec.upper??.307,rpSpec.lower??.301,0,i<0?prev?.a.elbow:prev?.o.elbow,dt);
    return {sh,elbow,hand};
  }
  const a=arm(ax,ay,az,ab,-1),o=arm(ox,oy,oz,ob,1);
  const dir=vec(y+da,de);
  if(seat>0){
    const q=new T.Quaternion().setFromUnitVectors(dir,carryAxis);
    dir.applyQuaternion(new T.Quaternion().slerp(q,seat)).normalize();
  }
  if(prev?.dir){
    const separation=prev.dir.angleTo(dir),limit=dt*112;
    if(separation>limit&&separation>.000001){
       const turn=new T.Quaternion().setFromUnitVectors(prev.dir,dir);
       dir.copy(prev.dir).applyQuaternion(new T.Quaternion().slerp(turn,limit/separation)).normalize();
    }
  }
  // Leave room for the width of the light stroke, even on a blended cancel.
  const bottom=(.055-a.hand.y)/.924;
  if(dir.y<bottom+.027&&bottom> -1){
     const dist=dir.y-bottom;
     const dy=bottom+(dist<-.027?0:(dist+.027)**2/.108);
     const span=Math.sqrt(Math.max(0,1-dy*dy));
     const horizontal=Math.atan2(dir.x,dir.z);
     dir.set(Math.sin(horizontal)*span,dy,Math.cos(horizontal)*span);
  }
  const tip=a.hand.clone().addScaledVector(dir,.924);
  const end=a.hand.clone().addScaledVector(dir,-.145);
  const result={profile,stride:j.stride,stanceBias,carry,seat,mount,axisQ,carryAxis,grip,base,hipsQ,bodyQ,spineQ,waist,chest,neck,headQ,head,right,left,a,o,dir,tip,end,displace,y,hy,p,r};
  if(withFrames){
    result.frames=orientRig(result,prev?.frames,dt);
    // Filter the inertial chain here, so a direct seek, slow motion and normal
    // playback all give the same follow-through relative to the head.
    const lead=prev?.lead?prev.lead.clone().slerp(headQ,1-Math.exp(-dt*29)):headQ.clone();
    const drag=prev?.drag?prev.drag.clone().slerp(lead,1-Math.exp(-dt*18)):lead.clone();
    const d=lead.angleTo(headQ),e=drag.angleTo(headQ);
    if(d>.89)lead.slerp(headQ,1-.89/d);
    if(e>1.42)drag.slerp(headQ,1-1.42/e);
    result.lead=lead;result.drag=drag
  }
  return result;
}

// The study player and exported animation sample the same local solutions. Seeking
// backwards discards no degrees of freedom, and keeps the travel channel separate.
let currentClip=null,currentProfile=null,checkpoints=[];
export function clearSampleCache(){currentClip=null;currentProfile=null;checkpoints=[]}
export function resolveSample(c,t,inPlace=false,profile=null){
 if(currentClip!==c||currentProfile!==profile){currentClip=c;currentProfile=profile;checkpoints=[]}
 const f=clamp(t,0,c.dur-1),count=Math.floor(f*16);
 const build=(time,prev,dt)=>{
   const key=c.channels(time),travel=V(key[30]*.01,0,key[29]*.01);
   key[29]=key[30]=0;
   const s=solve(key,prev,dt,true,profile);
   s.travel=travel;s.contact=key.turn||key.stride;return s
 };
 while(checkpoints.length<=count){
   const n=checkpoints.length;
   checkpoints.push(build(n/16,checkpoints[n-1],1/480))
 }
 const fraction=f-count/16;
 const s=fraction<.00001?checkpoints[count]:build(f,checkpoints[count],fraction/30);
 if(inPlace)return s;
 const move=p=>p.clone().add(s.travel);
 const limb=(p,fields)=>{const o={...p};for(const k of fields)o[k]=move(o[k]);return o};
 const v=limb(s,['base','waist','chest','neck','head','tip','end','mount','grip']);
 v.displace=s.travel.clone();
 for(const leg of ['left','right'])v[leg]=limb(s[leg],['hip','knee','ankle']);
 for(const arm of ['a','o'])v[arm]=limb(s[arm],['sh','elbow','hand']);
 return v
}
