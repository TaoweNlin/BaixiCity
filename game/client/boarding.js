import {localize,t,english} from './locale/index.js'
import {img} from './hour/origin.js'
import {starLogo,stars,I} from './hour/icons.js'
import './boarding.css'

// Show real boot milestones. Art comes from the same in-package print as the menu.
export function boarding(){

 const card=document.createElement('section')
 card.id='boarding'
 card.innerHTML=`<div class="entryStill"><img src="${img.hero}" alt="" draggable="false"></div>
 <div class="entrySilk"></div><div class="entryTitle" translate="no">${starLogo()}<span>BAIXI CITY</span> <b>19.6</b></div>
 <section class="entryName" translate="no">
  <span class="entryEdition">${stars()} <i></i>OUTER HARBOR <b>07</b></span>
  <h1>${english?'BAIXI':'白汐市'}</h1>
  <div class="entrySign"><i></i><b>${english?'OUTER HARBOR':'外 港 交 锋'}</b><u></u></div>
 </section>
 <div class="b-stub">
  <div class="entryPlace">${I('pin')}<b>杏花里</b><em></em><span>晴海书房</span></div>
  <header><small aria-live="polite">准备画面</small><i>02</i></header>
  <div class="b-distance"><i></i></div>
  <footer translate="no"><span><kbd>Tab</kbd>${english?'Menu':'主菜单'}</span><span><kbd>F2</kbd>${english?'Jobs':'委托'}</span><span><kbd>M</kbd>${english?'Map':'地图'}</span><span><kbd>F6</kbd>${english?'Operation':'外港'}</span></footer>
 </div>`

 localize(card)
 document.body.append(card)
 document.getElementById('preflight')?.remove()
 const fill=card.querySelector('.b-distance i'),caption=card.querySelector('header small'),count=card.querySelector('header i')
 const timing=[]
 async function stage(n,msg){
   timing.push({phase:msg,t:Math.round(performance.now())})
   fill.style.transform='scaleX('+n/100+')'
   caption.textContent=t(msg);count.textContent=String(n).padStart(2,'0')+'%'
   await new Promise(resolve=>{
     const handle=setTimeout(resolve,document.hidden?1:52)
     if(!document.hidden)requestAnimationFrame(()=>{clearTimeout(handle);setTimeout(resolve,0)})
   })
 }
 function end(immediate=false){
   if(immediate){card.remove();return}
   card.classList.add('b-end')
   setTimeout(()=>card.remove(),590)
 }
 return {stage,end,timing}
}
