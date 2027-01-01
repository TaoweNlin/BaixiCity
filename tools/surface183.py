"""Stationary on/off pairs, phase-aligned jitter and a repeat control."""
e("""()=>{window.sampleSurface=async(settings,live=false)=>{
 const saved=l.options
 Object.assign(saved,settings)
 // Hold the real play clock, billboard pose and jitter phase. Advance only
 // the renderer, as during the game's photo preview.
 const viewer=live?g.a:{...g.a,x:c.position.x,y:c.position.y,z:c.position.z,status:'free'}
 const fx=()=>l.draw(g.city,g.hero,viewer,g.clock)
 n.frame.reset()
 const start=n.timer.frames
 for(let i=0;i<16;i++){
  fx()
  if(i%4===3)await n.device.queue.onSubmittedWorkDone()
 }
 await n.device.queue.onSubmittedWorkDone()
 const s=qa.summary().draw
 return {errors:n.errors,opts:Array.from(n.frame.data.slice(252)),time:g.clock,eye:c.position.toArray(),hero:g.hero.root.visible,
 region:s.districtLight?.dominant,inside:s.districtLight?.indoor,active:s.districtLight?.active,lights:s.lights?.localShadows,
 library:s.surfaces?.library,frames:n.timer.samples.filter(v=>v.frame>start)}
}}""")
effects=dict(parallax=True,layers=True,localShadows=True,regionGrade=1,regionLight=1)
groups={'P':('parallax',),'B':('layers',),'L':('localShadows',),'C':('regionGrade',),'R':('regionLight',),
        'Z':('regionGrade','regionLight'),'M':('parallax','layers'),'A':tuple(effects),'F':()}
compare={}
items=os.environ.get('BXPAIRS','P.brick,B.joints,P.chip,M.road,B.wet_road,Z.square,Z.reading,L.night_lamp,L.night_streetlamp,L.night_indoor,L.night_lane,Z.night_square')
for k in items.split(','):
 mode,key=k.split('.')
 grade,_,name=key.rpartition('_')
 live=name in poses
 e("""async gname=>{
    const t=gname.endsWith('night')?'night':gname=='gold'?'gold':'day',w=gname.includes('wet')?2:gname.includes('rain')?1:0
    if(t!==l.grade)l.switchTime(t==='gold'?2:t==='night'?1:false)
    if(g.city.climate.mode!==w){g.city.climate.set(w,true);n.sky.invalidate()}
 }""",grade)
 e('a=>Object.assign(l.options,a)&&true',effects)
 view=e('async a=>await '+('pose' if live else 'lens')+'(a)',poses[name] if live else lenses[name])
 assert not view['errors'],view
 for seq in ['off','on']+(['repeat'] if os.environ.get('BXREPEAT') else []):
    opts=effects.copy()
    if seq=='off':
        for feature in groups[mode]:opts[feature]=False if isinstance(opts[feature],bool) else 0
    item=e('a=>sampleSurface(...a)',[opts,live])
    assert not item['errors'],item
    label=mode+'-'+key+'-'+seq
    compare[label]=item
    shot(label,ui=False,jpg=False)
    report(label,item.get('opts'),item.get('region'),item.get('lights'))
    e('()=>hud(true)')
    (out/'paired.json').write_text(json.dumps(compare,ensure_ascii=False),encoding='utf8')
