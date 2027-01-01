"""Sample machine load independently of browser tracing. No device settings changed."""
import time,threading,subprocess
class LoadProbe:
 def __init__(self):self.rows=[];self.stop=threading.Event()
 def __enter__(self):
    self.then=time.monotonic()
    self._browsers={}
    self.process=None
    try:
       self.process=subprocess.Popen(['nvidia-smi','--query-gpu=utilization.gpu,memory.used,power.draw,clocks.gr','--format=csv,noheader,nounits','-lms','500'],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    except OSError:pass
    self.task=threading.Thread(target=self.read,daemon=True)
    self.task.start()
    return self
 def read(self):
    try:
       import psutil
       psutil.cpu_percent()
    except ImportError:psutil=None
    while not self.stop.is_set():
       raw=self.process.stdout.readline() if self.process else ''
       load={'t':round(time.monotonic()-self.then,3)}
       if raw:
          try:load.update(zip(['gpu','memMB','watts','MHz'],[float(i.strip()) for i in raw.split(',')]))
          except ValueError:pass
       if psutil:
          load.update(cpu=psutil.cpu_percent(),ramFree=psutil.virtual_memory().available>>20)
          try:
             # Only read browser command lines, once per PID lifetime.
             # Walking every process's arguments distorted short captures.
             roots={}
             for p in psutil.process_iter(['name'],ad_value=None):
                 if p.info['name'] not in ('chrome.exe','msedge.exe'):continue
                 try:
                     key=(p.pid,p.create_time())
                     if key in self._browsers:roots[key]=self._browsers[key]
                     else:
                         args=p.cmdline()
                         roots[key]=any(s.startswith('--headless') for s in args) and not any(s.startswith('--type=') for s in args)
                 except (psutil.Error,TypeError):continue
             self._browsers=roots
             load['headless']=sum(roots.values())
          except (psutil.Error,TypeError):pass
       self.rows.append(load)
       if not raw:self.stop.wait(.5)
 def __exit__(self,*args):self.close()
 def close(self):
    if self.stop.is_set():return
    self.stop.set()
    if self.process and self.process.poll() is None:
       self.process.terminate()
       self.process.wait(timeout=4)
    self.task.join(2)
