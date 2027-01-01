import {stanceProfile as P} from './profile.js'

// Classify the input at its original post. Never subtract a blind-fire pose
// offset from this distance. An explicit cross has its own route permission.
export function acquisition(q){
 if(!q||q.low||q.edge==null||q.edge<=P.quickEdge+1e-6)return 'local'
 return q.edge<=P.holdEdge+1e-6?'step':'manual'
}
export function rearm(q){
 q.leanAge=0;q.leanDirection=0;q.commit=0
}
// Hold permission and actual extension are independent. A tap beyond the
// near step cannot become a shot, even if the movement input later changes.
export function mayStep(q,dir,input,held,dt){
 const zone=acquisition(q)
 if(!held||input&&input!==dir){rearm(q);return false}
 if(q.auto||zone==='local'||input===dir&&zone==='step'){
   q.leanDirection=dir;q.leanAge=P.commit;q.commit=1
   return true
 }
 if(zone==='manual'||q.keepStation){rearm(q);return false}
 if(q.leanDirection!==dir){rearm(q);q.leanDirection=dir}
 q.leanAge=Math.min(P.commit,q.leanAge+dt)
 q.commit=q.leanAge/P.commit
 return q.commit>=1
}
