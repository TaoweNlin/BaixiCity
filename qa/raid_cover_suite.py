"""Repeatable regression for the active raid. Use --full for detailed skin
sampling and --play to run isolated headless release acceptance, serially."""
from pathlib import Path
import argparse,os,json,hashlib,sys,time,subprocess
from concurrent.futures import ThreadPoolExecutor,as_completed
root=Path(__file__).resolve().parents[1]
dest=root/'output'/'raid10'
dest.mkdir(parents=True,exist_ok=True)
args=argparse.ArgumentParser()
args.add_argument('--full',action='store_true')
args.add_argument('--play',action='store_true')
args.add_argument('--play-only',action='store_true',help='Run the packaged WebGPU inputs separately from CPU and mesh sweeps.')
args.add_argument('--quick',action='store_true')
args.add_argument('--jobs',type=int,choices=range(1,5),default=1,
                  help='Independent CPU checks only. Browser checks always run in isolation.')
a=args.parse_args()
env=dict(os.environ,PYTHONUTF8='1')
opts={'creationflags':subprocess.BELOW_NORMAL_PRIORITY_CLASS|subprocess.CREATE_NO_WINDOW} if sys.platform=='win32' else {}
node=['node','--no-maglev']
build=json.loads((root/'game/game.json').read_text(encoding='utf8'))['output']
book={'game':build,'checks':[]}
suite='release-ui.json' if a.play_only else 'cover-suite.json'
pending=[]
def run(label,command):
 pending.append((label,command))

def execute(label,command):
 start=time.perf_counter()
 print('Test',label,flush=True)
 path=dest/('gate-'+label+'.log')
 with path.open('wb') as f:
  proc=subprocess.run(command,stdout=f,stderr=subprocess.STDOUT,cwd=root,env=env,**opts)
 row={'id':label,'elapsed':round(time.perf_counter()-start,2),'log':path.name,'code':proc.returncode}
 return row

def flush(workers):
 # Every CPU case owns its own process and report. The coordinator is the
 # only writer to the suite file and collects every failure before exiting.
 if workers>1:
  # Start the long, independent skeletal sweeps first.
  pending.sort(key=lambda pair:0 if pair[0] in ('joints','motion-120','motion-60') else 1)
 def collect(row):
  book['checks'].append(row)
  (dest/suite).write_text(json.dumps(book,ensure_ascii=False,indent=1),encoding='utf8')
  if row['code']:
   print('Failed',row['id'],(dest/row['log']).read_text(encoding='utf8',errors='replace')[-2100:],flush=True)
  else: print('Pass',row['id'],row['elapsed'],flush=True)
 if workers==1:
  for job in pending:
   result=execute(*job);collect(result)
   if result['code'] and not a.play_only:raise SystemExit(result['code'])
 else:
  with ThreadPoolExecutor(max_workers=workers) as pool:
   futures=[pool.submit(execute,*job) for job in pending]
   for f in as_completed(futures):collect(f.result())
 pending.clear()
 failed=[r['id'] for r in book['checks'] if r['code']]
 if failed:raise SystemExit('Failing groups '+', '.join(failed))

files=['rules','speech','awareness','acoustics','cover_cases','cover_posts','cover_ballistics']
run('controller',node+['--test','--test-concurrency=1','packages/gameplay/tests/runtime.test.js']+['qa/raid_'+s+'.mjs' for s in files])
run('gestures',node+['--test','--test-concurrency=1','qa/raid_intent_devices.mjs','qa/raid_intent_rail.mjs','qa/raid_aim_lens.mjs','packages/physics/tests/stride.test.js'])
run('trigger',node+['--test','--test-concurrency=1','qa/raid_trigger.mjs','qa/raid_trigger_edges.mjs'])
run('squad',node+['qa/raid_squad.mjs'])
run('apron',node+['qa/raid_navigation.mjs'])
run('reaction',node+['qa/raid_reaction.mjs'])
run('switches',node+['qa/raid_approaches.mjs'])
run('ferries',node+['qa/raid_ferries.mjs'])
run('teams',node+['qa/raid_teams.mjs'])
run('modules',node+['qa/raid_modules.mjs'])
run('calibres',node+['qa/raid_arsenal.mjs'])
run('traversal',node+['qa/raid_traversal.mjs']+(['--geometry'] if a.quick else ['--full'] if a.full else []))
if not a.quick:
 run('actors',node+['qa/raid_squad.mjs','--rig'])
 run('volumes',node+['qa/raid_cover_angles.mjs','dense'])
 run('supports',node+['output/wallmotion/pins.mjs'])
 run('skin-weights',node+['qa/raid_skin_guard.mjs'])
 run('gloves',node+['qa/raid_gloves.mjs','gate','verbose','field'])
 run('aim',node+['qa/raid_aim_pose.mjs'])
 if a.full:
  run('exchange',node+['qa/raid_exchange.mjs','gate'])
  run('stow',node+['qa/raid_stow_bounds.mjs','gate'])
 for side in ['right','left']:
  key='joints-'+side
  run(key,node+['qa/raid_pose_metrics.mjs',key,'skin','gate']+(['flip'] if side=='left' else [])+(['shell'] if a.full else []))
 for rate in ([30,60,120] if a.full else [60]):
  for gun in (['02','08','09','36','41'] if rate==60 and a.full else ['02']):
   run('turn-'+gun+'-'+str(rate),node+['qa/raid_turns.mjs',gun,'@'+str(rate),'gate'])
 if a.full:
  for hz in [90,144,165]:
   run('pivot-'+str(hz),node+['qa/raid_turns.mjs','02','@'+str(hz),'gate','pivot'])
 run('joints',node+['output/wallmotion/verify.mjs']+([] if a.full else ['@60']))
 for hz in ([60,30,120] if a.full else [60]):
  run('motion-'+str(hz),node+['qa/raid_cover_motion.mjs','hz='+str(hz)]+(['mesh=21'] if hz==60 and a.full else []))
if a.play_only:pending.clear()
else:flush(a.jobs)
if a.play or a.play_only:
 target=root/'dist'/build
 check=json.loads((root/'check/release.report.json').read_text(encoding='utf8'))
 book['html']=hashlib.sha256(target.read_bytes()).hexdigest()
 assert book['html']==check['stats']['sha256'] and check['stats']['strictWebGPU']
 for name in ['checkpoints','cover_accept','landing','feel','shared','city_actions','drills','regression','real']:
  run('release-'+name,[sys.executable,'-u','qa/raid_'+name+'.py',build])
 if a.full:run('release-exchange',[sys.executable,'-u','qa/raid_exchange_review.py',build,'swap-input','--fast'])
 room=json.loads((root/'anatomy/game.json').read_text(encoding='utf8'))['output']
 run('release-room',[sys.executable,'-u','qa/raid_stage.py',room,'body-studio'])
 flush(1)
print('Passed',len(book['checks']),'groups')
