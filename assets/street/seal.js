const TAU=2*Math.PI
export function words(g,text,x,y,height,ink,width,font='Arial',weight=800,align='center',angle=0){
 g.save()
 g.translate(x,y);g.rotate(angle)
 g.fillStyle=ink;g.textAlign=align;g.textBaseline='middle'
 g.font=weight+' '+height+'px "'+font+'","Microsoft YaHei","Noto Sans SC",sans-serif'
 g.fillText(text,0,0,width)
 g.restore()
}
export function sheet(g,co){
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 const line=(x,y,x1,y1,w,c)=>{g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 const ring=(x,y,r,c,w)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke()}
 const path=(cmd,c,stroke=0)=>{
   const p=new Path2D(cmd)
   if(stroke){g.lineWidth=stroke;g.strokeStyle=c;g.stroke(p)}
   else{g.fillStyle=c;g.fill(p)}
 }
 const text=(...args)=>words(g,...args)
 return {fill,dot,line,ring,path,text}
}
export function drawSeal(g,k,x,y,size,co,positive=true){
 const paper=positive?co.ink:co.face,dark=positive?co.face:co.ink,a=co.foil
 const {fill,line,dot,ring,text,path}=sheet(g)
 g.save();g.translate(x,y);g.scale(size/222,size/222)
 g.lineJoin='round';g.lineCap='round'
 if(k===0){
   ring(0,0,100,paper,5);ring(0,0,89,a,1.9)
   dot(22,-44,25,a)
   path('M-66 -34 Q-27 -52 -6 -23 Q12 -48 66 -21 Q23 -35 -5 0 Q-16 -29 -66 -34',paper)
   path('M-66 7 L49 7 Q46 63 -10 59 Q-62 56 -66 7',paper)
   path('M46 13 C82 3 71 45 39 37',paper,9)
   line(-49,66,35,66,5,a)
 }else if(k===1){
   path('M-92 -62 L18 -100 L99 -43 L84 56 L-22 95 L-99 40 Z',a)
   path('M-78 -44 L-12 0 L76 -33 L14 -78 Z M-83 -25 L-19 17 L-19 76 L-86 37Z M-2 14 L78 -12 L74 41 L-4 72 Z',dark)
   path('M-44 -43 L-24 -30 L37 -48 L18 -61Z',paper)
 }else if(k===2){
   dot(-11,18,74,a);dot(17,13,74,a)
   path('M-2 -52 Q-30 -88 -82 -82 Q-65 -43 -2 -46 M-5 -46 Q41 -124 91 -80 Q62 -38 -5 -46',paper)
   line(-28,-10,-26,7,7,dark);line(28,-10,30,7,7,dark)
   path('M-17 26 Q2 46 22 23',dark,6)
   path('M-63 3 Q-66 39 -39 47',paper,7)
 }else if(k===3||k===7){
   ring(0,0,93,paper,10);ring(0,0,70,a,3)
   for(let i=0;i<6;i++){g.rotate(TAU/6);path('M0 -21 L61 -32 Q32 -66 -2 -64 L-33 -25Z',i===0?co.tone:paper)}
   dot(0,0,29,dark);dot(0,0,9,a);dot(-11,-12,5,paper)
 }else if(k===4){
   dot(0,0,98,paper);dot(0,0,89,dark);dot(0,0,41,a)
   for(let k=0;k<6;k++)ring(0,0,49+k*6,paper,k%2?1.8:.8)
   path('M-10 -65L-106 25L-12 17L-19 84L106 -10L3 -12Z',co.tone)
   dot(0,0,9,dark)
 }else if(k===5){
   dot(0,0,99,paper);dot(0,0,82,dark)
   path('M-66 45V-53L-31 -53L1 -11L34 -54L66 -54V45H34V-5L1 38L-34 -7V45Z',paper)
   line(-51,57,52,57,9,a)
 }else{
   ring(0,0,99,a,4);dot(0,-13,53,a);dot(19,-32,49,dark)
   path('M-80 1Q-34 -3 0 23Q37 -4 79 1L78 52Q29 46 0 71Q-30 47 -79 52Z',paper)
   path('M0 19L0 59 M-59 15Q-30 11 -9 34 M8 33Q31 14 62 15 M-66 27Q-29 26 -10 47 M9 47Q29 28 65 27',dark,4)
   path('M32 -70L38 -56L52 -51L39 -44L33 -29L27 -43L12 -49L27 -54Z',a)
 }
 g.restore()
}
