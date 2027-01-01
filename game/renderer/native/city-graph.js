import {RenderGraph} from '@arcforge2/render-graph'
import {passColor,passDepth} from '@arcforge2/gpu'

// City passes own persistent probes, histories and cached bind groups. Describe
// those resources as imports to avoid a second set of full-resolution surfaces.
// The graph compiles only on size changes. Conditional passes decide at draw
// time, so a debug view, a jump cut or a shadow toggle needs no graph rebuild.
export function createCityGraph(engine,{
  scene,frame,sky,water,assets,streams,bank,materials,light,probe,enclosure,
  feet,screen,character,effects,spray,rain,air,temporal,display,generator
}){
  const graph=new RenderGraph(engine)
  const {timer}=engine
  const options=frame.settings
  const clearWeather={cloud:0}
  let t,clearGroup,shadows,prepass,current,actor
  let worldSource=null,worldRev=-1
  function pass(id,kind,reads,writes,execute,enabled){
    graph.addPass({id,kind,reads,writes,execute,enabled,sideEffect:id==='display'})
  }

  pass('sky','compute',['frame'],['skyLut'],({encoder})=>{
    // Keep a clear-sky camera independent of the generator's nominal cloud
    // coverage when a standalone preview scene has no climate controller.
    const weather=frame.weather
    if(!weather)frame.weather=clearWeather
    sky.encode(encoder,frame)
    frame.weather=weather
    frame.solarSky=sky
    frame.probe=probe.field
    frame.localLight=light
  })
  pass('surface-pages','transfer',['skyLut'],['pages','instances'],({encoder,world:city})=>{
    water.prepare(frame,city)
    assets.record(encoder)
    streams.collect(city.renderRoot??scene,frame,t)
  })
  pass('solar-map','render',['instances'],['solarMap'],({encoder,world:city})=>{
    light.solar.encode(encoder,streams,frame,city)
  })
  pass('light-bake','compute',['skyLut','solarMap','instances','pages'],['drawLists','lightGrid','ground'],({encoder,world:city})=>{
    if(worldSource!==city||worldRev!==(city.giRevision??0)){
      worldSource=city;worldRev=city.giRevision??0
      probe.setWorld({root:city.giRoot??scene,contacts:city.contacts??city.colliders??[],anchors:city.anchors||[],proxies:city.proxies||[],cells:city.district?.cells?.cells})
      enclosure.setWorld(probe.world,city.renderRoot??scene)
    }
    light.bake(encoder,frame,timer,probe.world)
    probe.update(frame,city)
    enclosure.update(frame,city)
    bank.prepare(encoder)
    materials.prepare(water)
    light.update(frame,city,streams.lamps,streams.living)
    streams.encode(encoder,timer)
    const posts=frame.cam.userData.bxPosts
    prepass=streams.envelopes?.length&&(!posts||!(posts[3]+posts[7]>.01))&&!frame.skipEnvelope
  })
  pass('shadow-csm','render',['drawLists'],['shadowMap'],({encoder,stamp})=>{
    for(let i=0;i<shadows.length;i++){
      const p=encoder.beginRenderPass({label:'Stable shadow '+i,colorAttachments:[],
        depthStencilAttachment:passDepth(shadows[i],1),timestampWrites:stamp('shadow'+i)})
      streams.draw(p,'shadow',i)
      character.shadow(p,i)
      p.end()
    }
  },()=>options.shadows)
  pass('blocks-z-prepass','render',['drawLists'],['depth'],({encoder,stamp})=>{
    const p=encoder.beginRenderPass({label:'Opaque city blocks / Z',colorAttachments:[],
      depthStencilAttachment:passDepth(t.depth),timestampWrites:stamp('blocksZ')})
    streams.draw(p,'shell')
    p.end()
  },()=>prepass)
  pass('geometry-mrt','render',['drawLists','depth','pages','ground'],['depth','base','normal','emission','flow'],({encoder,stamp})=>{
    const p=encoder.beginRenderPass({label:'Geometry / MRT',colorAttachments:t.gbuf.map(v=>passColor(v)),
      depthStencilAttachment:passDepth(t.depth,prepass?null:0),timestampWrites:stamp('geometry')})
    streams.draw(p,'opaque')
    p.end()
  })
  // Examine current-frame, depth-tested kind tags. Visibility, shadow and
  // main packets precede the test. Only the reflected indirect list can be
  // suppressed, and the mirror is still cleared before the gloss composite.
  pass('water-consumers','compute',['drawLists','emission'],['mirrorLists'],({encoder})=>{
    water.checkConsumers(encoder,t,streams,timer,frame)
  })
  pass('water-planar','render',['mirrorLists','skyLut','shadowMap'],['waterPlane'],({encoder})=>{
    water.encode(encoder,t,timer,streams)
  })
  pass('radiance-probes','compute',['skyLut','normal','depth','lightGrid'],['radiance'],({encoder})=>{
    enclosure.encode(encoder,frame,t,timer)
  })
  pass('direct-light','compute',['base','normal','emission','depth','shadowMap','skyLut','solarMap','ground','lightGrid'],['direct','indirect'],({encoder})=>{
    light.encode(encoder,t,timer)
  })
  pass('irradiance-gi','compute',['base','normal','depth','skyLut','direct'],['irradiance'],({encoder})=>{
    probe.encode(encoder,frame,t,timer)
  })
  pass('screen-light','compute',['direct','indirect','irradiance','normal','depth','radiance','waterPlane'],['main','range','surface'],({encoder})=>{
    screen.encode(encoder,t,frame,timer)
  })
  pass('contact-ao','render',['depth','normal','main'],['main'],({encoder})=>{
    feet.encode(encoder,t,frame,timer,streams.living)
  })
  pass('characters','render',['depth','main','flow','lightGrid','irradiance','skyLut'],['main','flow','depth'],({encoder,stamp})=>{
    character.fringe(encoder)
    const p=encoder.beginRenderPass({label:'Characters and velocities',
      colorAttachments:[passColor(t.main,null),passColor(t.flow,null)],
      depthStencilAttachment:passDepth(t.depth,null),timestampWrites:stamp('actors')})
    character.draw(p)
    p.end()
  },()=> (options.debug===0||options.debug===6)&&streams.living.length>0)
  pass('forward-transparent','render',['depth','skyLut','normal','range','radiance','surface','main'],['main'],({encoder,stamp})=>{
    const p=encoder.beginRenderPass({label:'Transparent surfaces',colorAttachments:[passColor(t.main,null)],
      depthStencilAttachment:{view:t.depth,depthReadOnly:true},timestampWrites:stamp('forward')})
    p.setBindGroup(2,clearGroup)
    streams.draw(p,'clear')
    p.end()
  },()=>options.debug===0)
  pass('vfx','render',['depth','main'],['main'],({encoder,world:city})=>{
    effects.encode(encoder,t,frame,timer,city.fx)
    spray.encode(encoder,t,frame,timer,city,actor)
  })
  pass('precipitation-air','compute',['depth','skyLut','shadowMap','main','range'],['air'],({encoder})=>{
    rain.encode(encoder,t,frame,timer)
    air.encode(encoder,t,frame,timer)
  })
  pass('temporal','compute',['air','flow','depth'],['resolved'],({encoder})=>{
    current=temporal.encode(encoder,t,timer,frame)
  })
  pass('display','render',['resolved','flow','past','present'],['backbuffer'],({encoder})=>{
    if(generator)generator.encode(display,encoder,t,timer,frame,current)
    else display.encode(encoder,t,engine.context.getCurrentTexture().createView(),timer,frame,current)
  })

  function resize(targets,transparent,shadowViews){
    t=targets
    clearGroup=transparent
    shadows=shadowViews
    graph.importBuffer('frame',frame.uniform)
    graph.importBuffer('lightGrid',light.grid)
    graph.importTexture('shadowMap',frame.shadowMap)
    graph.importTexture('skyLut',sky.view)
    graph.importTexture('solarMap',light.solar.view)
    graph.importTexture('radiance',enclosure.view)
    graph.importTexture('irradiance',probe.view)
    for(const id of ['base','normal','emission','flow','depth','direct','indirect','main','air','waterPlane','range','surface','past','present']){
      graph.importTexture(id,t[id+'Tex']??t[id])
    }
    const plan=graph.compile({width:t.w,height:t.h})
    if(plan.culled.length)throw Error('Unconnected city passes: '+plan.culled.join(', '))
  }
  function encode(encoder,city,player){
    actor=player
    graph.execute(encoder,frame,city)
  }
  return {graph,resize,encode}
}
