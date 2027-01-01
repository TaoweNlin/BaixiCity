// The city's actual movement integrator and skinned actor. Substitute
// only an obstacle-free calibration surface for the streamed world.
export function createWalkSurface({walkStep,actor,createInteraction,createCityHero},{outfit='relay',floorAt=()=>0,physics=true}={}){
 const hero=createCityHero({outfit}),g=createInteraction(hero)
 const a=actor()
 let clock=0
 const world={move(m,delta){
   m.x+=delta.x;m.y+=delta.y;m.z+=delta.z
   const h=floorAt(m.x,m.z),grounded=m.y<=h+.0002||m.grounded&&m.vy<=0&&m.y<h+.311
   if(grounded)m.y=h
   return {grounded}
 }}
 function step(input={},dt=1/60){
    const prior=a.vy
    walkStep(a,{fwd:0,side:0,...input},dt,world,input.heading||0)
    clock+=dt
    hero.root.position.set(a.x,a.y,a.z)
    hero.root.rotation.set(0,a.yaw,0,'YXZ')
    const sf=Math.sin(a.yaw),cf=Math.cos(a.yaw)
    const physical={enabled:physics,x:a.x,z:a.z,y:a.y,yaw:a.yaw,vx:a.vx,vy:a.vy,vz:a.vz,
      turn:a.turn,ground:a.grounded,altitude:a.y-floorAt(a.x,a.z),impact:a.grounded&&a.land>=.174&&prior<-.3?-prior:0,near:[],strike:a.strike}
    const context={speed:a.speed,turn:a.turn,forward:a.vx*sf+a.vz*cf,side:a.vx*cf-a.vz*sf,
      floorAt,mode:a.mode,vy:a.vy,land:a.land,phase:a.phase,clock,physics:physical,
      field:{active:true}}
    g.update(dt,context);hero.root.updateMatrixWorld(true)
    return hero.pose
 }
 function dispose(){g.dispose();hero.dispose()}
 return {step,a,hero,dispose,world,floorAt,get clock(){return clock}}
}
