// Join deterministic gameplay samples at 30 Hz. No retiming or interpolation.
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../check/',import.meta.url))
const dir=join(root,process.argv[2]||'film')
const items=JSON.parse(readFileSync(join(dir,'path.json')))
const dest=join(root,'白汐市_18.3_街巷光影_实机漫游.mp4')
const fps=30
let count=0
const args=['-y','-hide_banner','-loglevel','error']
for(const {name,path} of items){
  assert.ok(path.length)
  for(const [i,step] of path.entries()){
    assert.equal(step.errors,0)
    if(i)assert.ok(Math.abs(step.time-path[i-1].time-1/fps)<.00005)
    assert.ok(existsSync(join(dir,name+'-'+String(i).padStart(3,'0')+'.jpg')))
  }
  args.push('-threads','2','-framerate',String(fps),'-start_number','0','-i',join(dir,name+'-%03d.jpg'))
  count+=path.length
}
const sources=items.map((_,i)=>'['+i+':v]').join('')
args.push('-filter_complex_threads','2','-filter_complex',sources+'concat=n='+items.length+':v=1:a=0,scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p[movie]',
  '-map','[movie]','-threads','4','-c:v','libx264','-preset','fast','-crf','16',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',dest)
const run=(exe,args)=>{
 const q=spawnSync(exe,args,{encoding:'utf8',windowsHide:true})
 if(q.status||q.error)throw q.error||Error(q.stderr)
 return q.stdout
}
run('ffmpeg',args)
const report=JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,nb_frames,duration,pix_fmt,codec_name,r_frame_rate','-of','json',dest])).streams[0]
assert.equal(Number(report.nb_frames),count)
assert.equal(report.r_frame_rate,'30/1')
assert.equal(report.width,1920)
assert.equal(report.height,1080)
run('ffmpeg',['-loglevel','error','-xerror','-i',dest,'-f','null','-'])
console.log('Verified',report)
