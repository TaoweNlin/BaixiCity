import {Vector3,Quaternion,Matrix4} from 'three';
import {clamp,smooth,wrap} from '@arcforge2/core';
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z),q=()=>new Quaternion();
const X=v(1,0,0),Y=v(0,1,0);
const dir=(a,b)=>a.clone().sub(b).normalize();
const swing=(a,b)=>q().setFromUnitVectors(a,b);
const turn=(axis,ang)=>q().setFromAxisAngle(axis,ang);
const projected=(vector,axis)=>vector.clone().addScaledVector(axis,-vector.dot(axis));
const basis=(x,y,z)=>q().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
function around(pole,guide,axis){
 return Math.atan2(axis.dot(pole.clone().cross(guide)),pole.dot(guide));
}
const lerpBound=v=>.36+2.12*(1-smooth((v-.06)/.59));
// Resolve the elbow on its joint circle using a combination of the
// authored elbow pole, forearm direction and incoming arm momentum.
function elbowOnCircle(u,wrist,palm,prior,dt,rescue=false){
 const a=u.sh.distanceTo(u.elbow),line=wrist.clone().sub(u.sh);
 const length=line.length();line.normalize();
 const b=clamp(u.elbow.distanceTo(wrist),Math.max(length-a+.0002,.222),.277);
 const h=(a*a-b*b+length*length)/(2*length);
 const radius=Math.sqrt(Math.max(0,a*a-h*h));
 const center=u.sh.clone().addScaledVector(line,h);
 const pin=projected(u.elbow.clone().sub(center),line);
 const ideal=projected(palm,line);
 const valid=pin.length()>.002;
 const pole=(valid?pin:ideal).normalize(),reference=pole.clone();
 const penalty=palm.angleTo(dir(u.elbow,wrist));
 const load=rescue ? .91 : smooth((penalty-.31)/.95);
 if(ideal.lengthSq()>.0001){
   const target=around(pole,ideal.normalize(),line);
   const max=Math.min(1.21,(rescue ? .153 : .119)/Math.max(.02,radius));
   pole.applyAxisAngle(line,clamp(target*load*.89,-max,max));
 }
 if(prior){
    const saved=projected(prior.clone().sub(center),line);
    if(saved.lengthSq()>.00003){
      const from=saved.normalize(),a=around(from,pole,line);
      const speed=dt*(17+18*smooth((.11-radius)/.1));
      pole.copy(from).applyAxisAngle(line,clamp(a,-speed,speed));
    }
 }
 if(valid){
    const limit=2*Math.asin(Math.min(1,(rescue ? .139 : .084)/Math.max(.0001,2*radius)));
    const deviation=around(reference,pole,line);
    pole.copy(reference).applyAxisAngle(line,clamp(deviation,-limit,limit));
 }
 return center.addScaledVector(pole,radius);
}

export function gripArm(s,m,dt,anchor){
 const u=s.a,d=s.dir.clone().normalize();
 const oldFore=dir(u.elbow,u.hand),upper=s.frames.armR,lower=s.frames.foreR;
 const projectedY=projected(oldFore,d);
 const span=projectedY.length();
 if(span<.005)projectedY.copy(projected(Y.clone().applyQuaternion(s.bodyQ),d));
 if(projectedY.lengthSq()<1e-7)projectedY.copy(projected(X,d));
 const n=projectedY.normalize();
 // Parallel transport through the moment the handle and the forearm
 // become collinear. Never invert the grip when projection changes sign.
 if(m.normal){
   const prev=m.normal.clone().applyQuaternion(swing(m.dir,d));
   const twist=around(prev,n,d);
   const cap=Math.max(dt*(4+26*smooth((span-.02)/.44)),Math.abs(twist)-lerpBound(span));
   n.copy(prev).applyAxisAngle(d,clamp(twist,-cap,cap));
 }
 m.normal=n.clone();m.dir=d.clone();
 const beta=clamp(Math.asin(clamp(oldFore.dot(d),-1,1))*.42,-.255,.236);
 const slope=m.slope=m.slope==null?beta:m.slope+clamp(beta-m.slope,-dt*6,dt*6);
 const c=Math.cos(slope),f=Math.sin(slope);
 const x=d.clone().multiplyScalar(-c).addScaledVector(n,f);
 const y=n.clone().multiplyScalar(c).addScaledVector(d,f);
 const palm=basis(x,y,x.clone().cross(y));
 // The contact is an axis, so a sweep past the forearm pole has two
 // equivalent solutions. Preserve the current side until the opposite
 // solution saves more than a right angle of radial rotation.
 if(m.cuff){
   const transported=swing(m.fore,oldFore).multiply(m.cuff);
   const want=swing(y,oldFore).multiply(palm);
   const difference=around(X.clone().applyQuaternion(transported),X.clone().applyQuaternion(want),oldFore);
   const margin=(m.reversed?-.05:.05);
   m.reversed=Math.abs(difference)>Math.PI*.5+margin;
 }
 if(m.reversed)palm.multiply(turn(Y,Math.PI));
 const socket=anchor.clone();
 const wrist=u.hand.clone().sub(socket.clone().applyQuaternion(palm));
 const elbow=elbowOnCircle(u,wrist,y,m.elbow,dt);
 const fore=dir(elbow,wrist);

 const limit=.631;
 // Solve axial rotation in a transported forearm frame. The handle can
 // pass through a pole during a spin, but a wrist cannot roll 180 degrees
 // just because a projected guide crossed that point.
 const aligned=swing(y,fore).multiply(palm);
 if(m.cuff){
   const last=swing(m.fore,fore).multiply(m.cuff);
   const delta=around(X.clone().applyQuaternion(last),X.clone().applyQuaternion(aligned),fore);
   const cap=dt*25+.14*m.fore.angleTo(fore)+.13*(m.actualDir?.angleTo(d)||0);
   const relaxed=clamp(delta,-cap,cap);
   palm.premultiply(turn(fore,relaxed-delta));
 }
 wrist.copy(u.hand).sub(socket.clone().applyQuaternion(palm));fore.copy(dir(elbow,wrist));
 // Preserve the grip at contact. At a near-straight reach distribute the
 // remaining swing between the wrist and the diagonal across the palm.
 for(let pass=0;pass<3;pass++){
   const current=Y.clone().applyQuaternion(palm);
   const amount=current.angleTo(fore);
   if(amount<=limit)break;
   palm.premultiply(q().slerp(swing(current,fore),1.-limit/amount));
   wrist.copy(u.hand).sub(anchor.clone().applyQuaternion(palm));
   fore.copy(dir(elbow,wrist));
 }
 // With a steep grip, move the contact across the palm towards the
 // thumb saddle rather than letting the index metacarpal intersect it.
 m.actualDir=d.clone();
 const inHand=d.clone().applyQuaternion(palm.clone().invert());
 socket.y+=.015*smooth((Math.abs(inHand.y)-.16)/.52);
 socket.z+=.015*smooth((Math.abs(inHand.z)-.08)/.58);
 for(let i=0;i<3;i++){
    wrist.copy(u.hand).sub(socket.clone().applyQuaternion(palm));
    fore.copy(dir(elbow,wrist));
    const current=Y.clone().applyQuaternion(palm),mag=current.angleTo(fore);
    if(mag<=limit+.009||i===2)break;
    palm.premultiply(q().slerp(swing(current,fore),1.-limit/mag));
 }
 if(m.cuff&&dt>0){
   const poleCap=dt*22+.14*m.fore.angleTo(fore);
   const bendCap=dt*16;
   for(let i=0;i<3;i++){
     const pole=swing(m.fore,fore).multiply(m.cuff);
     const cuff=swing(Y.clone().applyQuaternion(palm),fore).multiply(palm);
     const relative=cuff.clone().invert().multiply(palm);
     const roll=around(X.clone().applyQuaternion(pole),X.clone().applyQuaternion(cuff),fore);
     if(Math.abs(roll)<poleCap&&m.relative.angleTo(relative)<bendCap)break;
     const local=m.relative.clone().rotateTowards(relative,bendCap);
     palm.copy(pole).multiply(turn(Y,clamp(roll,-poleCap,poleCap))).multiply(local);
     wrist.copy(u.hand).sub(socket.clone().applyQuaternion(palm));
     fore.copy(dir(elbow,wrist));
   }
 }
 const solved=d.clone().applyQuaternion(palm.clone().invert());
 const endY=smooth((Math.abs(solved.y)-.19)/.45),endZ=smooth((Math.abs(solved.z)-.065)/.39);
 socket.y=anchor.y+.004*endY+.003*endZ;
 socket.z=anchor.z+.010*endZ+.006*endY;
 wrist.copy(u.hand).sub(socket.clone().applyQuaternion(palm));
 fore.copy(dir(elbow,wrist));
 // First solve phalangeal flexion in palm space. Its actual contacts
 // determine the final wrist and forearm pose, before writing any bones.
 const solutions={elbow,wrist,palm,fore,socket,finish};
 function finish(sol,retry){
    palm.multiply(swing(sol.axis,d.clone().applyQuaternion(palm.clone().invert()))).normalize();
    socket.copy(sol.point);
    wrist.copy(u.hand).sub(socket.clone().applyQuaternion(palm));
    fore.copy(dir(elbow,wrist));
    // Spend remaining freedom on the elbow circle, then around the
    // line of contact. A correction here must preserve segment lengths.
    const protect=.660;
    if(Y.clone().applyQuaternion(palm).angleTo(fore)>protect-.05||elbow.distanceTo(wrist)<.225){
       const nearest=elbowOnCircle(u,wrist,Y.clone().applyQuaternion(palm),elbow,dt,true);
       const pressure=smooth((Y.clone().applyQuaternion(palm).angleTo(fore)-protect+.05)/.23);
       const need=smooth((.225-elbow.distanceTo(wrist))/.013);
       elbow.lerp(nearest,Math.max(pressure,need));
       const a=u.sh.distanceTo(u.elbow);
       elbow.sub(u.sh).setLength(a).add(u.sh);fore.copy(dir(elbow,wrist));
    }
    for(let i=0;i<3;i++){
       const now=Y.clone().applyQuaternion(palm);
       const amount=now.angleTo(fore);
       if(amount<protect)break;
       const az=around(projected(now,d).normalize(),projected(fore,d).normalize(),d);
       const phi=clamp(az,-Math.min(.091,amount-protect),Math.min(.091,amount-protect));
       palm.premultiply(turn(d,phi));
       wrist.copy(u.hand).sub(socket.clone().applyQuaternion(palm));fore.copy(dir(elbow,wrist));
    }
    for(let i=0;i<5;i++){
       const now=Y.clone().applyQuaternion(palm);
       const amount=now.angleTo(fore);
       if(amount>protect)palm.premultiply(q().slerp(swing(now,fore),1.-protect/amount));
       const next=swing(Y.clone().applyQuaternion(palm),fore).multiply(palm);
       if(m.cuff){
         const pole=swing(m.fore,fore).multiply(m.cuff),roll=around(X.clone().applyQuaternion(pole),X.clone().applyQuaternion(next),fore);
         const cap=dt*27+.08*m.fore.angleTo(fore);
         if(Math.abs(roll)>cap)palm.premultiply(turn(fore,clamp(roll,-cap,cap)-roll));
       }
       wrist.copy(u.hand).sub(socket.clone().applyQuaternion(palm));fore.copy(dir(elbow,wrist));
    }

    // A hard swing / twist stop leaves less angular freedom. Refit the
    // centre with higher rotational inertia rather than forcing the joint.
    const objective=d.clone().applyQuaternion(palm.clone().invert());
    if(sol.axis.angleTo(objective)>.001||sol.gap>.45){
       const late=retry(objective,socket);
       socket.copy(late.point);sol.point.copy(socket);sol.axis.copy(late.axis);sol.gap=late.gap;
       wrist.copy(u.hand).sub(socket.clone().applyQuaternion(palm));fore.copy(dir(elbow,wrist));
    }
    for(let pass=0;pass<3;pass++){
       const current=Y.clone().applyQuaternion(palm),swingAngle=current.angleTo(fore);
       if(swingAngle<=.675)break;
       palm.premultiply(q().slerp(swing(current,fore),1-.675/swingAngle));
       wrist.copy(u.hand).sub(socket.clone().applyQuaternion(palm));fore.copy(dir(elbow,wrist));
    }
    m.elbow=elbow.clone();
    m.axis=sol.axis.clone().applyQuaternion(palm);
    m.fore=fore.clone();
    m.cuff=swing(Y.clone().applyQuaternion(palm),fore).multiply(palm);
    palm.normalize();m.cuff.normalize();m.relative=m.cuff.clone().invert().multiply(palm).normalize();
    const base=swing(oldFore,fore).multiply(lower);
    const guide=projected(X.clone().applyQuaternion(palm),fore).normalize();
    const ref=X.clone().applyQuaternion(base);
    const desired=around(ref,guide,fore);
    // Pronation is shared by humerus, radioulnar rotation and the cuff.
    const neutral=-1.92;
    let turnTo=wrap(desired-neutral);
    if(m.spin!==undefined)turnTo=m.spin+wrap(turnTo-m.spin);
    const wanted=clamp(turnTo,-2.28,2.28);
    const roll=m.spin=m.spin===undefined?wanted:m.spin+clamp(wanted-m.spin,-17*dt,17*dt);
    const twist=clamp(roll,-1.51,1.53),shoulder=clamp(roll-twist,-.79,.79);
    const newArm=dir(u.sh,elbow);
    const armQ=swing(dir(u.sh,u.elbow),newArm).multiply(upper).multiply(turn(Y,shoulder*.54));
    const radialQ=m.cuff.clone().multiply(turn(Y,-neutral));
    const foreQ=radialQ.clone().multiply(turn(Y,-twist));
    Object.assign(solutions,{armQ,foreQ,radialQ,twist,reach:elbow.distanceTo(wrist),shoulder});
 }
 return solutions;
}
