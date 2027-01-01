"""Report CPU, compositor and GPU stalls aligned to QA frame indices."""
from pathlib import Path
from collections import Counter
import sys,json
d=Path(__file__).resolve().parents[1]/'output/raid10/perf'
tag=sys.argv[1]
data=json.loads((d/(tag+'.json')).read_text('utf8'))
events=json.loads((d/(tag+'.trace')).read_bytes())['traceEvents']
names={(e['pid'],e['tid']):e['args']['name'] for e in events if e['name']=='thread_name'}
marks={int(e['name'][10:]):e['ts'] for e in events if e['name'].startswith('stepengage')}
dur=[e for e in events if e.get('dur',0)>9000]
print('size',len(events),'frames',len(marks),'long',len(dur))
def describe(a,b):
    groups={}
    for e in dur:
        if e['ts']>=b or e['ts']+e['dur']<=a:continue
        name=names.get((e['pid'],e['tid']),e['tid'])
        duration=e['dur']/1000
        if duration<18 or duration>3800:continue
        groups.setdefault(name,[]).append((e['name'],round((e['ts']-a)/1000),round(duration)))
    for name,ev in groups.items():
        ev.sort(key=lambda e:-e[2])
        print(name,*ev[:9])
t0=marks[0];describe(t0-175000,t0)
for r in data['records']:
    if r['label']!='engage' or r['dt']<87:continue
    a=marks[r['i']-1];b=marks[r['i']]
    print('frame',r['i'],round((a-t0)/1000),round(r['dt']),round((b-a)/1000),'after',round(r['cpu']))
    describe(a,b)
