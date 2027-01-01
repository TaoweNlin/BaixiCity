import {localize} from './locale/index.js'
// The same display is recovered in place. No page navigation, lost control
// capture or silent resolution change during a live session.
export function graphicsStatus(title,reason,retry){
 let surface=document.getElementById('gpu-state')
 if(!surface){
    surface=document.createElement('section')
    surface.id='gpu-state';surface.setAttribute('role','alert')
    surface.innerHTML='<article><small>白汐市　/　WEBGPU</small><h2></h2><p></p><button type="button"></button></article>'
    document.body.append(surface)
 }
 surface.querySelector('h2').textContent=title
 surface.querySelector('p').textContent=String(reason??'').slice(0,270)
 const b=surface.querySelector('button')
 b.hidden=!retry;b.textContent='重新连接'
 localize(surface)
 b.onclick=retry??null
 if(retry)b.focus({preventScroll:true})
 return ()=>surface.remove()
}
