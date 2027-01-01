// Blink/Skia compiles the masked glass, blurred arcs and gradients on its
// raster thread independently of WebGPU. Use real nodes at full display
// size on the loading card. A zero-opacity or occluded layer is culled
// before raster, so keep a single alpha step under the card's grain.
export async function warmCombatHUD(){
 const card=document.getElementById('boarding')||document.getElementById('fieldTransfer')
 if(!card||!document.querySelector('#raidUi .r-live'))return
 const pane=document.createElement('div')
 pane.setAttribute('aria-hidden','true');pane.inert=true
 pane.style.cssText='position:fixed;inset:0;z-index:2147483600;contain:strict;isolation:isolate;pointer-events:none;opacity:.004;--blue:#82f6f9;--gold:#ffd490;--accent:#fdb450'
 const copy=(selector,parent=pane)=>{
   const el=document.querySelector(selector)?.cloneNode(true)
   if(!el)return
   el.hidden=false;el.removeAttribute('id')
   for(const child of el.querySelectorAll('[id]'))child.removeAttribute('id')
   parent.appendChild(el);return el
 }
 const tick=()=>new Promise(resolve=>{
   const token=setTimeout(resolve,document.hidden?4:180)
   if(!document.hidden)requestAnimationFrame(()=>{clearTimeout(token);resolve()})
 })
 try{
   const scoped=document.createElement('div')
   scoped.className='scoped';pane.append(scoped)
   copy('#tpsUi .optic36',scoped)
   const dot=copy('#tpsUi .tps-dot')
   dot.dataset.phase='wait';dot.dataset.reason='raise'
   dot.style.cssText='--gap:7px;--raise:62%'
   const marker=copy('#tpsUi .tps-impact')
   marker.style.cssText='--gap:10px;transform:rotate(45deg);opacity:.86'
   const live=document.createElement('div')
   live.className='r-live';pane.append(live)
   for(const name of ['vignette','bleach','bearings','direction','vitals','task','comms','values','foe','instruct','contact']){
      const group=copy('#raidUi .r-'+name,live)
      if(!group)continue
      group.style.opacity='.64'
      if(name==='bearings')for(const [index,child] of [...group.children].entries()){
        child.hidden=false;child.classList.toggle('red',!!(index%2))
        child.style.cssText='opacity:.82;transform:rotate('+(57*index+7)+'deg)'
      }
      if(name==='values'){
        const n=group.firstElementChild
        n.hidden=false;n.textContent='26';n.style.cssText='left:54%;top:44%'
      }
   }
   document.body.appendChild(pane)
   await tick();await tick()
   scoped.remove()
   dot.classList.add('target')
   dot.dataset.phase='ready';dot.dataset.reason=''
   const prompt=copy('#tpsUi .tps-prompt')
   if(prompt){prompt.style.opacity='.89';prompt.firstElementChild.textContent='换弹'}
   await tick();await tick()
 }finally{pane.remove()}
}
