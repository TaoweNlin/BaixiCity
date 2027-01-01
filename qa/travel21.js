()=>new Promise((resolve,reject)=>{
 const pointerId=liveTrace.pointer
 if(pointerId===undefined||document.pointerLockElement||typeof qa!=='undefined'){
   reject(Error('The isolated camera drag did not start'));return
 }
 const down=new Set(), canvas=document.getElementById('city')
 const key=(code,on)=>{
    if(down.has(code)===on)return
    if(on)down.add(code);else down.delete(code)
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true,shiftKey:down.has('ShiftLeft')}))
 }
 const begin=performance.now()
 const input=()=>{
    const t=Math.min(1,(performance.now()-begin)/12000)
    const yaw=1.01*Math.sin(t*4*Math.PI)+.21*Math.sin(t*12*Math.PI)
    const pitch=.055*Math.sin(t*6*Math.PI)
    canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId,pointerType:'mouse',buttons:1,
       clientX:innerWidth*.5+yaw/.00406,clientY:innerHeight*.5+pitch/.00345,bubbles:true}))
    key('KeyW',t<.45)
    key('KeyS',t>=.45&&t<.90)
    key('ShiftLeft',(t>.07&&t<.31)||(t>.54&&t<.78))
    if(t<1)requestAnimationFrame(input);else resolve()
 }
 input()
})