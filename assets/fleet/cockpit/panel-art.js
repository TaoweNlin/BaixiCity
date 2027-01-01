// Fixed painted dial markings share the existing fleet atlas. The live
// pointer, LED bars, telltales, gear and speed are composited by the material.
export const panelKeys=['speedGT','speedS2','drivePower','gearPrint','digitPrint','climate','buttonKit','steerBadge']
export function paintInstrument(c,key){
 const color={green:'#7cffe1',cyan:'#8cd8ed',ice:'#faffff',coral:'#ff6c3d',amber:'#ffb048',ink:'#08111d',rule:'#2b3948',steel:'#879cae'}
 const {green,cyan,ice,coral,amber,ink,rule,steel}=color
 const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const stroke=(points,col,size=2)=>{
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.strokeStyle=col;c.lineWidth=size;c.stroke()
 }
 const text=(name,x,y,h,col,w=360,weight=900)=>{
  c.font=weight+' '+h+'px "Arial","Microsoft YaHei",sans-serif'
  c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
  c.fillText(name,x,y,w)
 }
 const ring=(x,y,r,stroke,start=0,end=2*Math.PI,size=2)=>{
  c.beginPath();c.arc(x,y,r,start,end)
  c.strokeStyle=stroke;c.lineWidth=size;c.stroke()
 }
 const meter=(x,y,r,scale,units)=>{
  const point=(t,d)=>[x+d*Math.cos(Math.PI*(.75+1.5*t)),y+d*Math.sin(Math.PI*(.75+1.5*t))]
  ring(x,y,r,rule,.75*Math.PI,2.25*Math.PI,6)
  ring(x,y,r-8,rule,.75*Math.PI,2.25*Math.PI,1)
  for(let i=0;i<=scale*4;i++){
   const t=i/(scale*4),major=i%4===0
   stroke([point(t,r+2),point(t,r+(major?9:6))],t>.79?coral:major?ice:steel,major?2.3:1.2)
   if(major&&i%8===0){
    const p=point(t,r-14)
    text(String(i/4),...p,11,t>.79?coral:ice)
   }
  }
  text(units,x,y+r*.721,12,cyan,51)
  ring(x,y,7,steel,0,Math.PI*2,2)
 }
 if(key==='gearPrint'||key==='digitPrint'){
  const glyphs=key==='gearPrint'?'PRND12345678':'0123456789'
  const width=384/glyphs.length
  box(0,0,384,128,'#000')
  for(let i=0;i<glyphs.length;i++)text(glyphs[i],width*(i+.5),69,127,ice,width*.80)
  return
 }
 box(0,0,384,128,ink)
 if(key==='speedGT'||key==='speedS2'){
  const bike=key==='speedS2'
  const layer=c.createLinearGradient(0,0,0,128)
  layer.addColorStop(0,'#182c3e');layer.addColorStop(.45,'#0b1421');layer.addColorStop(1,'#0f202c')
  box(0,0,384,128,layer)
  for(let y=9;y<123;y+=5)box(7,y,370,1,'#03132249')
  for(const side of [-1,1]){
   const x=192+side*83
   stroke([[x,13],[x-13*side,22],[x-13*side,94],[x-27*side,108]],rule,2)
   for(let j=0;j<4;j++)stroke([[x+side*(4+j*4),101],[x+side*(9+j*4),93]],j===0?amber:steel,1.5)
  }
  if(!bike){
   meter(81,65,35,9,'RPM')
   text('×1000',81,112,11,steel)
   text('GEAR',301,30,13,steel,63)
   text('LOAD',303,108,12,cyan,61)
  }else{
   text('S2',62,49,33,ice,66)
   text('EV',62,76,17,green)
   text('POWER',65,106,12,steel,79)
   text('READY',313,30,13,green)
   text('LOAD',315,105,12,cyan)
  }
  text('KM/H',192,91,15,cyan,66)
  box(137,107,110,1,'#58889a')
  stroke([[8,8],[64,8],[96,14]],bike?green:coral,3)
  stroke([[374,8],[327,8],[292,14]],bike?green:amber,3)
  stroke([[17,115],[81,115],[94,109]],cyan,2)
  stroke([[368,115],[321,115],[305,110]],cyan,2)
  return
 }
 if(key==='drivePower'){
  text('R I V A   /   GT',72,19,17,ice,127)
  text('动力监测',323,18,15,green,89)
  box(13,34,356,1,'#385665')
  for(let i=0;i<4;i++)box(15,49+i*16,355,1,'#12242e')
  // Side elevation of the same fastback, at a shallow drawing angle.
  const path=[[36,91],[42,76],[77,68],[108,52],[165,52],[209,71],[238,75],[255,84],[255,93],[39,93],[36,91]]
  stroke(path,cyan,2.1)
  stroke([[90,66],[114,56],[163,56],[196,71],[90,66]],steel,1.8)
  stroke([[68,73],[140,73],[204,74],[237,82]],'#4e6e83',1.8)
  stroke([[139,57],[139,72],[138,88]],steel,1.5)
  box(36,80,18,4,coral)
  box(235,80,16,3,ice)
  for(const center of [79,212]){
   ring(center,91,14,cyan,0,Math.PI*2,3)
   ring(center,91,8,steel,0,Math.PI*2,2)
   for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5
    stroke([[center,91],[center+7*Math.cos(a),91+7*Math.sin(a)]],ice,1)
   }
  }
  text('驱动',304,54,14,ice,48)
  text('制动',345,54,14,ice,48)
  box(268,41,1,78,'#344755')
  box(302,72,5,39,'#294452')
  box(343,72,5,39,'#463344')
  return
 }
 if(key==='climate'){
  for(const x of [61,316])text('22.5°',x,66,56,ice,97)
  for(let i=0;i<5;i++)box(137+20*i,71-i*7,14,13+i*7,i<3?green:steel)
  return
 }
 if(key==='buttonKit'){
  text('MODE',191,67,76,ice,302)
  return
 }
 if(key==='steerBadge'){
  box(0,0,384,128,'#000000')
  text('R I V A',153,66,88,ice,233)
  text('GT',314,66,72,coral,93)
 }
}
