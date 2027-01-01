"""Look from the exposed side of each tall post. No changes to pose or player state."""
from raid_drills import *
def check_pad(p,tag):
 folder=out/tag
 folder.mkdir(exist_ok=True,parents=True)
 boot(p);drill(p,0);drill(p,1)
 def cameras():p.evaluate((root/'qa/raid_cover_lens.js').read_text(encoding='utf8')
   .replace("     side:[","""     pocket:[-2.22,.643,1.535,1.309,23.5],gun:[-1.012,1.895,1.37,1.297,25.38],
     backL:[-1.925,-1.782,1.325,1.222,22.6],inner:[-.32,2.012,1.467,1.344,24.37],edgeL:[-2.33,.043,1.458,1.24,24.1],
     pocketR:[2.22,.643,1.535,1.309,23.5],gunR:[1.015,1.895,1.37,1.297,25.38],
     backR:[1.92,-1.782,1.325,1.222,22.6],innerR:[.32,2.012,1.467,1.344,24.37],edgeR:[2.33,.043,1.458,1.24,24.1],
     side:[""")
   .replace('x,a.y+level,z]',"x-.307*nz*(q?.side||1)*(q?.peek||0),a.y+level,z+.307*nx*(q?.side||1)*(q?.peek||0)]"))
 cameras()
 traces={}
 def seq(label,stop,views):
  j=0
  for end in stop:
    if end>j:task(p,'go('+str(end-j)+')')
    j=end
    key=label+('%02d'%end)
    snap=p.evaluate("""()=>{const u=st.prop.root,i=u.quaternion.clone().invert()
      return {...coach.info(),pads:[hero.pose.a.sh,hero.pose.o.sh,hero.pose.contacts[0].elbow,hero.pose.contacts[1].elbow,hero.pose.head,hero.pose.chest].map(pt=>pt.clone().sub(u.position).applyQuaternion(i).toArray().map(v=>Math.round(v*1e3)))}
    }""")
    traces[key]=snap
    for view in views:
      if 'quick' in sys.argv and not (label in ('B','C','D') and end in (3,7,9,27,31,33,34,36,41,71,114) or end in (10,14,30,45,60)):continue
      p.evaluate('v=>{coach.watch(v);coach.watch(v)}',view)
      shot(p,tag+'/'+key+'-'+view,94)
    p.evaluate("coach.watch('play')")
 key(p,'Space',0)
 seq('A',[7,10,12,14,16,21,32,57,89],['edgeL','backL','waist'])
 task(p,'routeTest.ads(true)')
 seq('B',[10,16,20,24,27,29,31,33,34,36,38,41,44,49,71],['pocket','gun','backL'])
 seq('B90-', [10], ['inner','edgeL','play'])
 cross_edge(p,0)
 seq('C',[3,5,7,9,12,16,20,26],['pocket','gun','backL'])
 seq('D',[39,66,82,90,98,114],['pocketR','gunR','backR'])
 seq('D90-', [6], ['innerR','edgeR','play'])
 task(p,'routeTest.ads(false);go(68)')
 drill(p,2);drill(p,0);cameras();key(p,'Space',0)
 seq('E',[19,25,28,30,32,34,38,42,60,90],['guard','bside'])
 task(p,'go(77,{side:-1});go(36);routeTest.ads(true)')
 seq('F',[17,22,25,28,34,45,60],['pocket','gun','backL','bside','bend'])
 (folder/'traces.json').write_text(json.dumps(traces,ensure_ascii=False,indent=1),encoding='utf8')
 assertjs(p,"!qa.look.native.errors.length")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(872,788),suffix='#audit-raid') as p:check_pad(p,sys.argv[2] if len(sys.argv)>2 else 'pads')