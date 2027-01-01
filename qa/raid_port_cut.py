"""Condensed comparison. The complete individual playthroughs keep their HUD and audio."""
from pathlib import Path
from raid_paths import out,root,labels
import subprocess,json,os,sys
def run(tag='release10'):
 sources=[];parts=[];join=[]
 # Cut on the actor's own input clock. Each sequence is at its original speed.
 clips=[('center',.57,5.05,'中路爆破','09 + 02','f8a43a'),
        ('left',1.76,7.06,'左路断讯','36 + 08','45e9db'),
        ('right',1.43,7.82,'右路吊装','02 + 41','83c9ff')]
 font=Path(os.environ.get('WINDIR',''))/'Fonts'/'msyhbd.ttc'
 if not font.exists():raise RuntimeError('Install Microsoft YaHei for the Chinese shot labels')
 face=font.as_posix().replace(':',r'\:')
 stamp=json.loads((root/'check/release.report.json').read_text(encoding='utf8'))['stats']['sha256']
 for i,(key,start,stop,title,weapon,color)in enumerate(clips):
    clip=out/('白汐市10_外港_'+labels[key]+'.mp4')
    info=json.loads((out/'runs'/tag/key/'timeline.json').read_text(encoding='utf8'))
    assert info['sha256']==stamp and info['view']==[1920,1080] and info['fps']==60
    assert info['info']['stage']=='shed' and info['seconds']>stop
    start=round(start*60)/60;length=round((stop-start)*60)/60
    sources+=['-threads','2','-ss',str(start),'-t',str(length),'-i',str(clip)]
    overlay="drawbox=x=802:y=25:w=316:h=60:color=0x071626@0.91:t=fill,drawbox=x=802:y=25:w=5:h=60:color=0x"+color+":t=fill"
    for x,y,txt,size,clr in [(827,37,title,32,'ffffff'),(976,41,weapon,24,color)]:
       overlay+=f",drawtext=fontfile='{face}':text='{txt}':fontsize={size}:fontcolor=0x{clr}:x={x}:y={y}"
    parts.append(f"[{i}:v]setpts=PTS-STARTPTS,{overlay}[v{i}]")
    parts.append(f"[{i}:a]asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st={length-.084}:d=0.082[a{i}]")
    join.append(f'[v{i}][a{i}]')
 parts.append(''.join(join)+'concat=n=3:v=1:a=1[v][a]')
 file=out/'白汐市10_三路实机片段.mp4'
 subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-hide_banner','-y',*sources,
     '-filter_complex_threads','2','-filter_complex',';'.join(parts),'-map','[v]','-map','[a]','-c:v','libx264',
     '-pix_fmt','yuv420p','-threads','3','-r','60','-crf','18','-preset','fast','-color_primaries','bt709',
     '-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','192k','-movflags','+faststart',str(file)],check=True)
 print(file,file.stat().st_size)
if __name__=='__main__':run(sys.argv[1] if len(sys.argv)>1 else 'release10')
