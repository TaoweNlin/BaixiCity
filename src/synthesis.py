from roof import *
from access import obj,packxy,shape
from shapely import to_wkt
import pickle
def stats(d):
 # No terrain or size quotas. The tests operate on the actual designed geometry.
 geo=[h.g for h in d.houses]
 envelopes=unary_union(geo)
 allStreets=list(q for q in d.ways if q.k in motor)
 mixed=unary_union([s.surf for s in d.ways]).intersection(site)
 continuous=unary_union([s.surf for s in allStreets]).intersection(site)
 rows={b.id:b for b in d.ways}
 opens=[a.g for a in d.spaces if a.k in ('garden','play','park','grove','field','orchard','sand','pool','pitch','courtball')]
 garden=unary_union(opens).intersection(dry).difference(mixed.union(envelopes))
 assert not collisions(d)
 assert len(geo)==len(set(b.id for b in d.houses))
 assert all(b.g.is_valid for b in d.houses)
 assert len(list(ps(continuous)))==1 and len(list(ps(mixed)))==1
 assert abs(sum(h.g.area for h in d.houses)-envelopes.area)<.01
 assert all(LineString(h.approach).intersects(rows[h.link].surf)for h in d.houses)
 assert all(not q.surf.intersects(wet.buffer(-.05))for q in d.ways if q.k not in ('bridge','deck'))
 assert not any(q.surf.intersection(wet).area>.001 for q in d.ways if q.k not in ('bridge','deck'))
 assert all(axis(j[0]).equals(next(w.g for w in d.ways if w.name==j[1]))for j in [(4,'滨河北路'),(5,'滨河南路'),(26,'上庭大道'),(28,'云海大道')])
 assert all(round(1e6*abs(geo[j].distance(Point(h.entry))))==0 for j,h in enumerate(d.houses))
 assert all(b.g.distance(tram(d))>2.6 for b in d.houses)
 edge=sh.STRtree(geo)
 clearance=1000
 for j,b in enumerate(d.houses):
  q=LineString(b.approach)
  assert all(c==j for c in edge.query(q,predicate='dwithin',distance=.73)),b.id
  assert b.g.intersection(q).length<.05
  for k in edge.query(b.g,predicate='dwithin',distance=12):
   if k!=j:clearance=min(clearance,b.g.distance(geo[k]))
 print('verified',len(d.houses),'entrances',len(allStreets),'roads',len(d.forest),'trees')
 return {'site_m2':site.area,'ground_m2':dry.area,'water_m2':wet.area,'cove_m2':cove.area,'buildings':len(d.houses),'footprint_m2':round(envelopes.area,1),'street_km':round(sum(w.g.length for w in allStreets)/1000,3),'streets':len(allStreets),'walks':len(d.ways)-len(allStreets),'transportCrossings':len(d.stripes),'trees':len(d.forest),'streetComponents':len(list(ps(continuous))),'pathAndStreetComponents':len(list(ps(mixed))),'publicGreenAndCourts_m2':round(garden.area,1),'interbuilding_gap_m':round(clearance,3),'minROWGap_m':round(min(b.g.distance(d.road)for b in d.houses),3),'buildingPaths':len(d.houses),'vehicleWaterOverlapsOffBridge':0,'buildingsByArea':dict(Counter(h.zone for h in d.houses)),'access_max_m':round(max(LineString(h.approach).length for h in d.houses),3)}
def compile_design():
 d=load()
 assert not approaches(d)
 prepare(d);planting(d)
 report=stats(d)
 native=dict(houses=[obj(b)for b in d.houses],icons=[obj(s)for s in d.icons],spaces=[obj(a)for a in d.spaces],ways=[dict(id=w.id,name=w.name,k=w.k,w=w.w,points=packxy(w.g.coords))for w in d.ways],trees=d.forest,inlet=shape(cove)['outline'],river=shape(river.simplify(.2))['outline'],tram=packxy(tram(d).coords),stations=stations(),zebra=[[round(c,3)for c in q]for q in d.stripes])
 (root/'game/estuary/drawing.json').write_text(json.dumps(native,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 def table(name,rows):
  with (root/'data'/name).open('w',encoding='utf-8-sig',newline='')as f:csv.writer(f).writerows(rows)
 def norm(g):return to_wkt(g,rounding_precision=4)
 table('building.csv',[['编号','分区','楼名','主用途','楼层','檐高或总高_m','基座Y_m','屋面','占地_m2','入口X','入口Z','衔接道路','通道长_m','轮廓_WKT_XZ','入口通道_WKT_XZ']]+[[b.id,zoneNames[b.zone],b.name,b.use,b.floors,b.h,round(b.y,2),b.roof,round(b.g.area,2),*packxy([b.entry])[0],b.linkname,round(line(b.approach).length,2),norm(b.g),norm(line(b.approach))]for b in d.houses])
 table('streets.csv',[['编号','名称','类型','总宽_m','中心线长度_m','中心线_WKT_XZ']]+[[w.id,w.name,w.k,w.w,round(w.g.length,2),norm(w.g)]for w in d.ways])
 table('landscape.csv',[['编号','名称','类型','面积_m2','轮廓_WKT_XZ']]+[[w.id,w.name,w.k,round(w.g.area,2),norm(w.g)]for w in d.spaces+d.icons])
 table('vegetation.csv',[['坐标X','坐标Z','树冠半径_m','树型']]+d.forest)
 (root/'data/checks.json').write_text(json.dumps(report,ensure_ascii=False,indent=1),encoding='utf8')
 (root/'check/plandata.bin').write_bytes(pickle.dumps(d))
 p=cityart(d)
 (root/'check/art.txt').write_text(''.join(p.v),encoding='utf8')
 p.save(root/'plates/00-master.svg',5925,2595,'-810 -706 1975 865')
 return d
if __name__=='__main__':compile_design()
