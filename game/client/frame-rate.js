// Count actual world passes and canvas submissions, not simulated ticks.
// The browser/compositor may still discard submitted frames.
export function frameRate(){
 const meter=document.getElementById('bx-frame-rate')
 const [realLabel,real,,outLabel,out]=meter.children
 let start=0,r0=0,p0=0,gen0=0
 function reset(){start=0;meter.hidden=true}
 function update(g,show,language){
   if(!show){if(start)reset();return}
   const now=performance.now(),period=now-start
   if(!start){
     const en=language==='en'
     realLabel.textContent=en?'Render':'渲染'
     outLabel.textContent=en?'Out':'输出'
     real.textContent=out.textContent='–'
     meter.hidden=false
     meter.dataset.active='no'
   }else if(period<900)return
   else{
     const hz=n=>String(Math.round(n*1000/period))
     real.textContent=hz(g.real-r0)
     out.textContent=hz(g.native+g.generated-p0)
     meter.dataset.active=g.generated>gen0?'yes':'no'
   }
   start=now;r0=g.real;p0=g.native+g.generated;gen0=g.generated
 }
 return {reset,update}
}