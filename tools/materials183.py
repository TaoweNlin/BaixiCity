"""Use the real offline render pipeline at fixed lenses. See tools/viz.py."""
poses={
 'square':['sakura',0,0,0,.16,4.18],
 'lane':[442.512,-57.819,-1.577,0,.105,4.15],
 'paper':[445.85,-43.,1.57,.05,.1,2.92],
 'alley':[440.97,-43.84,3.083,0,.476,3.54],
 'aisle':[449.8,-45.93,-2.46,.06,.325,3.78],
 'lamp':[441.03,-43.52,1.44,0,.361,4.44],
 'indoor':[449.6,-45.38,1.28,.06,.23,3.65],
 'streetlamp':[440.82,-43.34,2.642,.01,.384,4.27],
 'step':[443.25,-42.94,1.41,.04,.23,3.45],
}
lenses={
 'walk':[441.54,.61,-36.6,441.02,.02,-39.65,57],
 'brick':[441.8,.314,-39.62,443.13,.02,-42,51],
 'joints':[442.15,.264,-44.42,442.89,-.06,-45.12,54],
 'chip':[442.44,.165,-42.84,442.16,-.06,-43.15,48],
 'curb':[442.82,.52,-50.4,439.91,-.07,-52.18,52],
 'road':[438.2,.46,-57.67,433.7,-.12,-59.73,57],
 'garden':[407,1.8,-86,434,1.48,-82,51],
 'rim':[1165,6,-5,1132,3,-45,58],
 'tower':[1716,113,-906,1648,63,-977,55],
 'hill':[-718,372,-2247,-423,173,-988,61],
 'inlet':[233.5,3.28,-14.59,218.8,2.11,-25.25,55],
 'entry':[442.18,1.53,-40.01,445.96,1.26,-44.8,68],
 'bay':[-532,486,-605,100,64,490,61],
 'board':[449.36,.326,-45.57,451.02,.026,-46.128,52],
 'timber':[448.06,.205,-45.81,448.99,.03,-45.25,56],
 'reading':[446.45,1.55,-43.15,452.2,1.1,-42.9,66],
}
# Used also by the same-camera feature isolation test.
data={}
show(e('()=>[Object.keys(n),n.frame.settings,qa.roadFloor(441,-38,0),qa.roadFloor(438,-57.6,0)]'))
defaultViews='' if 'surface183' in sys.argv else 'square,walk,brick,joints,curb,road,entry,reading,lane,gold_walk,wet_road,night_square,night_lane,night_step,night_reading'
for key in filter(None,os.environ.get('BXVIEWS',defaultViews).split(',')):
 grade,_,name=key.rpartition('_')
 e("""async gname=>{
    const t=gname.endsWith('night')?'night':gname=='gold'?'gold':'day',w=gname.includes('wet')?2:gname.includes('rain')?1:0
    if(t!==l.grade)l.switchTime(t==='gold'?2:t==='night'?1:false)
    if(g.city.climate.mode!==w){g.city.climate.set(w,true);n.sky.invalidate()}
 }""",grade)
 shot(key,poses[name] if name in poses else lenses[name],name in poses,False,False)
 data[key]=e("""()=>({eye:c.position.toArray(),frames:n.timer.frames,flags:Array.from(n.frame.data.slice(248)),lights:qa.summary().draw.lights,area:n.frame.regions?.status?.(),weather:Array.from(n.frame.data.slice(224,228))})""")
 e('()=>hud(true)')
 (out/'lenses.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
