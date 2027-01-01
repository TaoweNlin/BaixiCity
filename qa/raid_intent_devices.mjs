import assert from 'node:assert/strict'
import {test} from 'node:test'
import {inputs} from '../game/client/keys.js'
import {PerspectiveCamera} from 'three'
import {meter} from '../game/raid/cover/instruments.js'

class Surface extends EventTarget{
 closest(){return null}
 setPointerCapture(){}
 emit(type,props={}){
   this.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),props))
 }
}
test('keyboard, middle and touch own a single gesture across repeats and focus loss',t=>{
 const canvas=new Surface(),stick=new Surface(),events=[]
 stick.firstElementChild={style:{}}
 const menu=new Surface()
 globalThis.document=Object.assign(new Surface(),{
   body:{dataset:{tps:'on',raid:'play'}},getElementById:()=>menu,hidden:false
 })
 globalThis.window=new Surface()
 t.after(()=>{delete globalThis.window;delete globalThis.document})
 const input=inputs(canvas,stick,e=>events.push(e))
 const key=()=>window.emit('keydown',{code:'KeyQ'}),up=()=>window.emit('keyup',{code:'KeyQ'})
 const middle=()=>canvas.emit('mousedown',{button:1,buttons:4})
 const middleUp=()=>window.emit('mouseup',{button:1,buttons:0})
 const check=(...list)=>assert.deepEqual(events.splice(0),list)
 const down='tps.shoulderDown',lift='tps.shoulderUp',cancel='tps.shoulderCancel'
 key();window.emit('keydown',{code:'KeyQ',repeat:true});key();middle();middleUp()
 check(down)
 up();up();check(lift)
 middle();key();up();check(down)
 middleUp();middleUp();check(lift)
 document.closest=sel=>sel==='[data-raid-shoulder]'?menu:null
 const touch=(type,pointerId=7)=>document.emit(type,{button:0,pointerId})
 touch('pointerdown');touch('pointerup',3);touch('pointerup');touch('lostpointercapture')
 check(down,lift)
 touch('pointerdown');touch('pointercancel');touch('pointerup');check(down,cancel)
 key();window.emit('blur');up();check(down,'tps.release','raid.pause')
 middle();document.hidden=true;document.emit('visibilitychange');middleUp()
 check(down,'tps.release')
 document.hidden=false;key();input.clear();up();check(down,'tps.release')
 key();document.body.dataset.raid='pause';up();middle();middleUp();check(down,cancel)
 document.body.dataset.raid='play';key();input.clear();up();check(down,'tps.release')
 delete document.body.dataset.raid
 key();up();middle();middleUp();check('tps.shoulder','tps.toggle')
 document.body.dataset.tps='off';key();up();check('bike')
})

test('close, offscreen and mobile route markers leave the status bars visible',t=>{
 t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight})
 const children=[{},{style:{}},{}],line={}
 const goal={style:{},children,firstElementChild:children[0],lastElementChild:children[2]}
 const rail={dataset:{},querySelector:()=>({setAttribute:(k,v)=>line[k]=parseFloat(v)}),lastElementChild:goal}
 const warning={lastElementChild:{}}
 const find=id=>id==='.r-rail'?rail:id==='.r-cover-block'?warning:{}
 const route={phase:'hold',elapsed:.2,progress:.65,dir:1,remaining:2.747,anchor:{x:2.747,z:0}}
 const held={mode:'post',side:-1,port:'side',cross:route}
 const s={sighted:true,held:false,shoulder:1,obstruction:'sight'}
 const game={a:{x:0,y:0,z:0},raid:{state:{mode:'play'},cover:{held}},tps:{state:s}}
 const cam=new PerspectiveCamera(50,1,.01,100)
 const draw=meter({find,game,cam})
 for(const [w,h] of [[1440,810],[360,720],[768,390]]){
   globalThis.innerWidth=w;globalThis.innerHeight=h
   cam.aspect=w/h;cam.updateProjectionMatrix()
   for(const z of [.46,-1,0,3.5]){
      cam.position.set(.8,1.55,z);cam.updateMatrixWorld()
      draw()
      assert.ok(!rail.hidden&&rail.dataset.stage==='hold')
      assert.ok(goal.firstElementChild.textContent.includes('2.7 m'))
      assert.ok(line.x2*w/100>=64&&(100-line.x2)*w/100>=64)
      for(const y of [line.y1,line.y2])assert.ok(y>=34&&y<=73)
      assert.equal(warning.lastElementChild.textContent,'墙体遮挡')
   }
 }
 s.obstruction='behind';draw()
 assert.equal(warning.lastElementChild.textContent,'目标过近')
 route.phase='move';s.obstruction='';draw()
 assert.ok(warning.hidden&&rail.dataset.stage==='move'&&goal.lastElementChild.textContent.includes('取消'))
 held.cross=null;draw()
 assert.ok(rail.hidden)
})
