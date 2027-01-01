import {districts,trims} from '../pipeline/district-trims.js'
import {writeText} from './locale/index.js'

export const districtPanel=`<details id="districtFinish">
 <summary><span>本区微调</span><b id="trimArea"></b></summary>
 <div id="trimKnobs">${Object.entries(trims).map(([id,[label,n]])=>
    '<label><span>'+label+'</span><input type="range" data-trim="'+id+'" aria-label="'+label+'" min="-'+n+'" max="'+n+'" value="0" step="1"><output>0</output></label>').join('')}</div>
 <div class="trimFooter"><small>按区域保存</small><button id="trimReset" type="button">还原本区</button></div>
</details>`

export function districtControls(panel,push){
 const block=panel.querySelector('#districtFinish')
 const inputs=[...block.querySelectorAll('[data-trim]')]
 let area=''
 for(const slider of inputs){
   slider.addEventListener('input',()=>push('trim.'+area+'.'+slider.dataset.trim+'.'+slider.value))
 }
 block.querySelector('#trimReset').addEventListener('click',()=>push('trim.'+area+'.reset'))
 block.addEventListener('toggle',()=>{
   if(block.open&&!panel.hidden)block.scrollIntoView({block:'nearest',inline:'nearest'})
 })
 return (opened,pref,game,look)=>{
   if(!opened){block.open=false;return}
   const r=look.native?.frame?.regions
   const a=game.a,eye=look.cam?.position
   const self=r&&a?r.sample(a.x,a.y+.96,a.z).dominant:null
   const camera=r&&eye?r.sample(eye.x,eye.y,eye.z).dominant:null
   area=self==='bookshop'||!Object.hasOwn(districts,camera)?self:camera
   block.hidden=!Object.hasOwn(districts,area)
   if(block.hidden)return
   writeText(block.querySelector('#trimArea'),districts[area])
   for(const slider of inputs){
     const key=slider.dataset.trim
     const [,range,category]=trims[key]
     const n=pref.districtTrims?.[area]?.[key]??0
     slider.disabled=!pref[category]
     slider.value=String(n)
     slider.style.setProperty('--pos',((n+range)*50/range)+'%')
     slider.nextElementSibling.textContent=(n>0?'+':'')+n
   }
 }
}
