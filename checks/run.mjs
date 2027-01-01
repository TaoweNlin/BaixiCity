import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../',import.meta.url))
for(const name of ['kit','render-graph','frames193','street-kit','street-parity','character-kit','character-parity','vehicle-transform','foliage-kit','motion-streams','relief','surfaces183','regions','local-shadow','pose183','contracts19','workshop191']){
 const r=spawnSync(process.execPath,['--no-maglev','checks/'+name+'.mjs'],{cwd,stdio:'inherit',windowsHide:true})
 if(r.error)throw r.error
 if(r.status!==0)process.exit(r.status??1)
}
