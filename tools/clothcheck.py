# Supplemental check after main game actions, using the actual loaded game's XPBD buffers.
if e("g.zx.active"):tap("Shift+i",7)
tap('5',5)
assert e("g.location==='杏花里'")
assert e("g.hero.outfit==='relay'")
gear={}
for outfit in ('tide','lune','festival','echo','relay'):
    tap('c',6)
    assert e("g.hero.outfit")==outfit
    result=e("""async()=>{
      const a=g.a,x=a.x,z=a.z,top=g.hero.wardrobe.pieces?.cloth
      await walk(28,{fwd:.67,side:.08},7,3)
      const panels=(top?.panels??[]).map(({sheet:s})=>{
         if(!s.links||!s.vel||!s.pos||!s.output)return {xpbd:false}
         return {xpbd:true,capacity:s.count,iterations:s.iterations,rate:Math.round(1/s.h),finite:[s.output,s.vel,s.pos].every(v=>v.every(Number.isFinite)),velocity:Math.max(...s.vel.map(Math.abs)),displacement:Math.max(...s.output.map((v,i)=>Math.abs(v-s.goal[i])))}
      })
      return {outfit:g.hero.outfit,panels,move:Math.hypot(a.x-x,a.z-z),bones:g.hero.rig.skeleton.bones.length,finite:g.hero.rig.skeleton.bones.every(q=>q.matrixWorld.elements.every(Number.isFinite)),errors:n.errors.slice()}
    }""")
    gear[outfit]=result
    cache('outfits',gear)
    assert result['finite'] and result['move']>.03 and not result['errors']
    if outfit=='tide':
        assert result['panels'] and all(r['xpbd'] and r['finite'] and r['rate']==240 and r['iterations']==4 and r['velocity']>.000001 and r['displacement']>.000001 for r in result['panels']),result
        shot('xpbd-tide',ui=True)
    if outfit=='lune': shot('lune',ui=True)
    tap('5',7)
cache('after-cloth',e('n.errors'))
