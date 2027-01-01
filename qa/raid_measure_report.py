"""Compare recorded production bundles. Exclude traces, development builds and screenshot recordings."""
import sys,json,statistics,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
base=root/'output/raid10'
perf=base/'perf'
def read(p):return json.loads(p.read_text(encoding='utf8'))
def median(items):
 return round(statistics.median(items),2) if items else None
def row(data,tag):
 r=[o for o in data['records'] if o['label']=='engage']
 p=data['press'];rep=data['summary']['engage'];hw=data.get('system',[])
 load=lambda k:median([x[k] for x in hw if k in x])
 stats=data['meta']['gpu']
 total=sum(o['dt'] for o in r)
 return dict(run=tag,sha256=data['sha256'],simSeconds=round(p['seconds'],2),elapsed=round(total*.001,3),
    frames=len(r),fps=round(len(r)*1000/total,2),deployMs=round(p['entry'],2),
    activeAudio=p.get('active'),activationMs=round(p.get('entryTrace',{}).get('cost',{}).get('sound.enabled',0),2),
    gameClockSteps=sum(o['steps']for o in r),shots=p['shots'],over100=rep['above100'],
    over50=sum(o['dt']>50 for o in r),p50=rep['raf'][0],p95=rep['raf'][1],worst=rep['raf'][2],
    cpuP50=rep['cpu'][0],cpuP95=rep['cpu'][1],callsDuringCombat=len(data['create']),
    startupSeconds=round(data['bootSeconds'],2),GPU=load('gpu'),CPU=load('cpu'),
    browserCount=[min((x.get('headless',1)for x in hw),default=1),max((x.get('headless',1)for x in hw),default=1)],
    videoMemoryMB=load('memMB'),bones=stats['actor']['bones'],meshes=stats['actor']['meshes'])
def bundle(sha):
 out=[]
 for path in sorted(perf.glob('*.json')):
    if not path.stem.startswith(('disk','release')):continue
    d=read(path)
    if d.get('sha256')!=sha or 'system' not in d or 'press' not in d or 'entryTrace' not in d['press']:continue
    out.append((row(d,path.stem),d['meta']))
 return out
def aggregate(rows):
 return {k:median([r[k]for r in rows])for k in ['fps','p50','p95','worst','over100','over50','deployMs','activationMs','cpuP50','cpuP95','callsDuringCombat','startupSeconds','CPU','GPU']}
def report():
 release=read(root/'check/release.report.json')
 current=release['stats']['sha256']
 assert hashlib.sha256((root/'dist'/release['file']).read_bytes()).hexdigest()==current
 previous=perf/'disk09a.json'
 labels=[('10',current)]
 if previous.exists():
    before=read(previous)['sha256']
    assert before!=current
    labels.insert(0,('09',before))
 proof={'说明':'同机离线 Chrome。高画质 1440 × 810。按游戏时钟贴靠、探身、开火、换弹、盲射、切枪再瞄准。单浏览器和并发分开统计。每次启用新的独立上下文，不把帧步进录像当作实测帧率。','单位':'帧间隔、排队与部署耗时用毫秒，帧率按整个实测区间计算。CPU 和 GPU 为整机占用中位百分比。'}
 settings=None
 for version,sha in labels:
    batch=bundle(sha)
    assert batch
    clean=[];concurrent=[]
    for result,m in batch:
       assert result['activeAudio'] and result['shots']>0
       assert [m['quality'],m['gpu']['width'],m['gpu']['height'],m['gpu']['backend']]==['high',1440,810,'WebGPU']
       if settings is None:settings=m['opt']
       assert m['opt']==settings
       assert result['simSeconds']==11 and result['gameClockSteps']>=658
       record=read(perf/(result['run']+'.json'))
       count=[s['headless'] for s in record['system'] if 'headless' in s]
       if len(count)>=5 and set(count)=={1}:clean.append(result)
       elif max(count,default=0)>1:concurrent.append(result)
    proof[version]=dict(all=[r for r,_ in batch],singleBrowser=aggregate(clean) if clean else None,
           concurrent=aggregate(concurrent) if concurrent else None,isolatedRuns=len(clean),otherLoadRuns=len(concurrent))
    print(version,len(clean),'isolated',len(concurrent),'overlap',proof[version]['singleBrowser'])
 proof['options']=settings
 if (base/'realtime.json').exists():proof['directUI']=read(base/'realtime.json')
 (base/'外港10_性能实测.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False),encoding='utf8')
if __name__=='__main__':report()
