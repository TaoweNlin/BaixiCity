// Pointer capture is never requested on startup, blur, or a simulated click.
// Explicit player deployment and resuming are the only entry points. On
// unsupported surfaces, canvas mousemove and edge-turn still work.
export function bindMouse(canvas,raid,command,audit){
 let pending=false,owned=false
 const allowed=()=>!audit&&document.body.dataset.ready==='yes'&&!!canvas.requestPointerLock&&matchMedia('(pointer:fine)').matches
 function capture(e){
   if(raid.study||!allowed()||!e.isTrusted||pending||document.pointerLockElement)return
   const m=raid.state.mode
   if(!['brief','fail','pause','win'].includes(m)||m==='brief'&&(!raid.state.ready||raid.state.dossier>=0))return
   pending=true
   try{canvas.requestPointerLock()?.catch?.(()=>{pending=false})}
   catch{pending=false}
 }
 function release(){
   if(document.pointerLockElement===canvas)document.exitPointerLock?.()
   owned=pending=false
 }
 function locked(){
   const was=owned
   pending=false
   owned=document.pointerLockElement===canvas
   if(owned&&(!raid.playing&&raid.state.mode!=='loading'))release()
   else if(!owned&&was&&raid.playing)command('raid.pause')
 }
 window.addEventListener('pagehide',release)
 document.addEventListener('pointerlockchange',locked)
 document.addEventListener('pointerlockerror',()=>{pending=false})
 window.addEventListener('keydown',e=>{
   if((e.code==='Enter'||e.code==='F7'&&raid.state.mode==='brief')&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&raid.state.mode!=='win')capture(e)
 },true)
 return {capture,release}
}
