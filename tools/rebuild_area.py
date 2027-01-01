"""Recreate the seven inputs for the estuary in a separate clean worktree."""
from __future__ import annotations
import argparse, os, hashlib, sys, subprocess, tempfile, json, shutil, time
from pathlib import Path

root=Path(__file__).resolve().parents[1]
files=['drawing','profiles','terrain','paint','approaches','fringe','verges']
scripts=['synthesis','profiles','approaches','surfaces','fringe','verges']
def digest(path:Path):
    return hashlib.sha256(path.read_bytes()).hexdigest() if path.is_file() else None

def generate(work:Path,refresh:bool=False):
    env={**os.environ,'PYTHONUTF8':'1','PYTHONHASHSEED':'0','PYTHONDONTWRITEBYTECODE':'1',
         'OPENBLAS_NUM_THREADS':'1','MKL_NUM_THREADS':'1','OMP_NUM_THREADS':'1'}
    pkg=work/'src';assets=work/'game/estuary'
    check=work/'check'
    check.mkdir(exist_ok=True,parents=True);assets.mkdir(exist_ok=True,parents=True)
    shutil.copytree(root/'src',pkg,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
    # Freeze the survey of the neighbouring city unless explicitly resampling.
    if refresh:
        source=(root/'tools/ahead.mjs').read_text(encoding='utf8')
        url=Path(root/'game').as_uri()+'/'
        source=source.replace('../game/',url)
        (work/'tools').mkdir(exist_ok=True)
        runner=work/'tools/ahead.mjs'
        runner.write_text(source,encoding='utf8')
        subprocess.run(['node',str(runner)],cwd=work,check=True,env=env)
    else:
        shutil.copyfile(root/'check/outer.json',check/'outer.json')
    for entry in scripts:
        t=time.monotonic()
        subprocess.run([sys.executable,str(pkg/(entry+'.py'))],cwd=pkg,env=env,check=True,
           creationflags=getattr(subprocess,'BELOW_NORMAL_PRIORITY_CLASS',0))
        print(entry,round(time.monotonic()-t,2),'s',flush=True)
    status={}
    for name in files:
        file=name+'.json'
        actual=digest(assets/file);wanted=digest(root/'game/estuary'/file)
        status[name]=dict(generated=actual,saved=wanted,match=bool(actual) and actual==wanted)
        if not actual:raise RuntimeError(file)
        print(file,'matched' if actual==wanted else 'changed',actual[:12],flush=True)
    (work/'input-hashes.json').write_text(json.dumps(status,indent=1),encoding='utf8')
    return all(record['match'] for record in status.values())
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--out',type=Path)
    p.add_argument('--verify',action='store_true')
    p.add_argument('--new-survey',action='store_true')
    q=p.parse_args()
    if q.out:
        folder=q.out.resolve()
        folder.mkdir(exist_ok=False,parents=True)
    else:
        (root/'check').mkdir(exist_ok=True)
        folder=Path(tempfile.mkdtemp(prefix='design-',dir=root/'check'))
    print('Output',folder,flush=True)
    ok=generate(folder,q.new_survey)
    if q.verify and not ok:sys.exit(1)
