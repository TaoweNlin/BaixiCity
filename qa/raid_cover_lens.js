// Review lens only. Inputs still go through the shipping controller; the
// inspection camera is restored before advancing the simulation.
()=>{
 const save=cam.clone()
 const ui=['hud','raidUi','shade'].map(id=>document.getElementById(id)).filter(Boolean)
 let look
 const watch=(which,timestable=false)=>{
   if(!which||which==='play'){
     for(const o of ui)o.style.visibility=''
     look=null;go(0,{},true);return
   }
   for(const o of ui)o.style.visibility='hidden'
   hero.root.visible=true
   save.position.copy(cam.position);save.quaternion.copy(cam.quaternion);save.fov=cam.fov
   const q=st.cover
   const [u,n,v,level,fov]=({
     side:[-3.19,-1.98,1.31,.91,34.8],opposite:[3.22,-1.83,1.37,.909,34.8],
     along:[3.04,-2.46,1.245,.769,36.7],track:[-.468,-4.168,1.21,.86,34.8],
     glove:[.18,-2.774,1.276,1.31,16.7],grip:[-1.98,-1.27,1.297,1.27,19.9],
     reverseGrip:[1.98,-1.27,1.357,1.26,19.9],handLow:[1.23,-1.73,.746,.68,21.3],
     knee:[1.84,-1.17,.374,.342,23.5],leftLow:[-1.23,-1.73,.763,.66,22.6],
     guard:[.62,-2.97,1.11,.854,36.45],boot:[.014,-2.479,.481,.351,24],
     waist:[-.33,-2.82,1.12,1.15,19.2],leg:[.23,-2.27,.497,.38,23.9],
     standing:[.019,-3.17,.979,.89,35.4],low:[.088,-2.56,.813,.617,31.4],
     bend:[2.12,-1.71,.872,.626,33.1],sleeve:[2.11,-1.936,1.362,1.234,23.7],
     bside:[-2.23,-1.78,.922,.643,32.1],rear:[1.31,-3.44,1.39,.9,31.9],
     back:[-.77,-3.49,1.19,.87,34.8],high:[-.31,-2.17,3.28,.71,46],
     deck:[-4.45,-5.21,7.63,.62,51],front:[2.19,2.4,2.06,.86,40.8]
   })[which]
   const yaw=which==='deck'?Math.PI/2:q?.yaw??a.yaw
   const nx=Math.sin(yaw),nz=Math.cos(yaw)
   let x=a.x,z=a.z
   if(which==='deck'){x=703.2;z=104.5}
   const goal=[x-u*nz+n*nx,a.y+v,z+u*nx+n*nz,x,a.y+level,z]
   if(look?.kind!==which||!timestable)look={kind:which,p:goal}
   else goal.forEach((v,i)=>look.p[i]+=(v-look.p[i])*(i<3?.28:.5))
   const p=look.p
   cam.position.set(p[0],p[1],p[2]);cam.lookAt(p[3],p[4],p[5]);cam.fov=fov
   cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
   qa.look.draw(g.city,hero,a,g.clock)
   cam.position.copy(save.position);cam.quaternion.copy(save.quaternion);cam.fov=save.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 }
 function info(){
  const p=hero.pose,c=st.cover
  const pos=v=>v?.toArray?.().map(x=>+x.toFixed(4))
  return {now:rd.now,controller:c?.mode,state:c?.state,held:c?.box?.id,weight:c?.weight,dist:c?.dist,along:c?.along,stop:c?.stop,
   side:c?.side,edge:c?.edge,low:c?.low,port:c?.port,out:c?.peek,blind:c?.blind,ready:c?.ready,
   moving:a.speed,x:a.x,y:a.y,z:a.z,yaw:a.yaw,camYaw:v.yaw,view:pos(eq.lens.eye),pitch:v.pitch,shots:st.stats.shots,
   hp:rr.health.hp,shield:rr.health.shield,arm:st.cameraDistance,wall:st.coverBreach,bl:st.blocked,reason:st.obstruction,
   head:pos(p.head),chest:pos(p.chest),r:pos(p.right.ankle),l:pos(p.left.ankle),kneeR:pos(p.right.knee),kneeL:pos(p.left.knee),
   tip:pos(st.coverLine?.muzzle),stock:pos(st.coverLine?.stock),block:st.cover?.stopReason}
 }
 window.coach={watch,info}
}