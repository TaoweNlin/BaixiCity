import {I} from './hour/icons.js'
import {enabled as inlet} from '../estuary/plan.js'
import {zPanel} from '../fleet/zhuxi/panel.js'

// Share the vehicle's own instruments and isolate the city-wide key map
// here. The standalone demonstration still has its original controls.
export function transportPanel(game,command){
 const panel=zPanel(game,command)
 const hud=document.getElementById('hud')
 if(inlet)hud.querySelector('[data-z="zx.trial0"]').textContent='云海大道'
 const start=document.getElementById('zx-call'),launch=document.getElementById('launchKey')
 const row=document.createElement('div');row.id='mobility'
 start.id='zx-call';start.title='召出逐汐　Shift + I'
 start.className='hand'
 start.innerHTML='<i>'+I('wind')+'</i><small>逐汐</small><kbd>⇧ I</kbd>'
 row.className='handgroup'
 row.append(document.getElementById('express'),start,document.getElementById('call'),launch)
 hud.querySelector('.overlayGame').append(row)
 start.onclick=()=>{command('zx.call');start.blur()}

 return {draw(){
    panel.draw()
    start.hidden=game.a.status!=='free'||game.inside||game.movingBetween
 }}
}
