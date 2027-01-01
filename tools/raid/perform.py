"""Render game dialogue using local Qwen3-TTS CustomVoice checkpoints.
The game embeds the final mix and never loads Python or a neural model."""
from pathlib import Path
import sys,os,json,ctypes,random,time
home=Path(sys.argv[1]).resolve()
out=home/(sys.argv[2] if len(sys.argv)>2 else 'takes')
out.mkdir(parents=True,exist_ok=True)
for k,v in {'HF_HUB_OFFLINE':'1','TRANSFORMERS_OFFLINE':'1','HF_HUB_DISABLE_TELEMETRY':'1','NUMBA_CACHE_DIR':str(home/'jit'),'CUDA_CACHE_PATH':str(home/'jit'),'PYTORCH_CUDA_ALLOC_CONF':'max_split_size_mb:256','OMP_NUM_THREADS':'3','OPENBLAS_NUM_THREADS':'1'}.items():os.environ[k]=v
if os.name=='nt':ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
import numpy as np,torch,soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(3)
performers={
 '遥织':('Vivian','年轻女通讯员，普通话，游戏角色沉浸式对话，像在跟熟悉的同事说话，语气干练自然，避免播音腔，连贯快速。'),
 '青岚':('Serena','二次元动作游戏里的年轻成年女主角，普通话，性格爽朗自信，声音清亮，像是面对同伴的即兴交流。'),
 '锚王':('Uncle_Fu','动作游戏的反派首领，声音浑厚低沉，有轻微的沙哑，充满威胁感，标准普通话。'),
 '卫队':('Dylan','战斗中的青年男队员，急促的普通话，像在嘈杂的环境中跟战友喊话，自然口语，语速快。'),
 '精英':('Eric','骁勇强硬的成年男队长，嗓音略带沙哑，坚定有力，标准普通话，短促而响亮。'),
 '女卫队':('Vivian','果断的成年女性战斗员，声线清脆尖锐，语气凌厉，普通话现场喊话，语速快。'),
 '女精英':('Serena','身经百战的成年女性战斗员，沉稳的中音，语气凶狠，普通话，命令感，语速快。')
}
fx={
 'pain':'突然中弹，压抑的痛呼，急促地倒吸一口气，短促有爆发力，只有痛呼声，不读字。',
 'grunt':'被击中时突然发出的压抑的短促闷哼，嘴唇抿住，极短的一声。',
 'death':'突然被击倒时的痛叫，声音迅速变弱，最后呼出一口气。',
 'fall':'被打中后倒下的声音，低哑的痛呼，声音最后渐弱，力竭。',
 'gasps':'突然吃痛，咬牙切齿快速喊出来。',
 'last':'即将倒地，断断续续地说完最后几个字，无力地呼气，声音变弱。'
}
def entries():
 catalog=json.loads(Path(__file__).with_name('cast-dialogue.json').read_text(encoding='utf8'))
 catalog.update({'f'+k:['女'+v[0],*v[1:]] for k,v in catalog.items() if v[0] in ['卫队','精英']})
 return catalog
if __name__=='__main__':
 source=entries()
 if len(sys.argv)>3 and sys.argv[3].endswith('.json'):
   selected=json.loads(Path(sys.argv[3]).read_text(encoding='utf8'))
   source={k:source[k] for k in selected if k in source}
   source.update(selected)
 else:
   order=sys.argv[3:] or ['start','arrival','second','gate','ready','boss','phase2','guardH1','guardD1','hurtA','fguardD2','flank','coverFire','danger']
   source={k:source[k] for k in (order if len(sys.argv)>3 else dict.fromkeys(order+list(source)))}
 cpu=os.environ.get('QINGLAN_TTS_DEVICE')=='cpu'
 if not cpu:
   free,_=torch.cuda.mem_get_info()
   print('Available MiB',free//1048576,flush=True)
   if free<5230*1048576:raise RuntimeError('GPU already occupied')
   torch.cuda.set_per_process_memory_fraction(.726)
   torch.backends.cuda.matmul.allow_tf32=True
 else:
   torch.set_num_threads(2)
 model=Qwen3TTSModel.from_pretrained(str(home/'weights'),device_map='cpu' if cpu else 'cuda:0',
   dtype=torch.float32 if cpu else torch.bfloat16,attn_implementation='sdpa',local_files_only=True)
 print('Ready, voices',model.get_supported_speakers(),flush=True)
 for idx,(key,v) in enumerate(source.items()):
   if (home/'pause').exists():break
   if not cpu and torch.cuda.mem_get_info()[0]<911*1048576:
     print('Yielding GPU to another app',flush=True);break
   path=out/(key+'.wav')
   if path.exists() and path.stat().st_size>1024:continue
   role,txt,mood,*custom=v
   speaker,persona=performers[role]
   if custom:speaker=custom[0]
   style=persona+fx.get(mood,mood)
   seed=custom[1] if len(custom)>1 else 763+idx*3
   if key=='boss':seed=482;style=mood
   if key=='guardH1':
    style='枪战游戏中成年男角色突然中弹，压抑的痛呼，急促地倒吸一口气。只有痛呼，干声，不读字。';seed=484
   if key=='callC':speaker='Dylan';seed=483;style=mood
   torch.manual_seed(seed);np.random.seed(seed);random.seed(seed)
   start=time.monotonic()
   cap=min(158,32+len(txt)*4)
   with torch.inference_mode():
     samples,rate=model.generate_custom_voice(text=txt,language='Chinese',speaker=speaker,instruct=style,
      non_streaming_mode=True,temperature=.846,top_p=.943,top_k=42,repetition_penalty=1.065,max_new_tokens=cap)
   a=samples[0]
   if not np.isfinite(a).all() or abs(a).max()<.009:raise ValueError(key)
   sf.write(str(path),a,rate)
   print(idx,key,speaker,round(len(a)/rate,2),round(time.monotonic()-start,2),'s','CPU' if cpu else str(round(torch.cuda.max_memory_allocated()/1048576))+' MiB',flush=True)
   (out/(key+'.json')).write_text(json.dumps([role,txt,speaker,style,seed],ensure_ascii=False),encoding='utf8')

