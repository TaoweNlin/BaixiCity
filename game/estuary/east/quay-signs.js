// Six enamel nameplates and one calibrated dial share a single chart.
import {BufferAttribute,BufferGeometry} from 'three'
import {drawOnce} from '../../library/kit.js'
import {turn} from './skin.js'

const navy='#12304c',milk='#fffbe6',opal='#70f0e6',skin='#fcdc98'
const plates=[
 ['screw','螺旋桨纪念碑','MARINE    PROPELLER',navy,'#ffb74b'],
 ['watch','代班水手','THE    RELIEF    SAILOR','#136794',skin],
 ['tide','潮汐水位表','TIDE    LEVEL     /     m','#126078',opal],
 ['rack','浪板选型','BELL    SURF    /    BOARDS','#be443b','#ffe275'],
 ['hire','铃响冲浪店','BELL    SURF    /    RENTAL','#175aba',opal],
 ['bench','浪板修整','BELL    SURF    /    REPAIR','#0c806f','#fff28c']
]
function print(g,text,x,y,size,width,color,weight=800){
 g.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",sans-serif'
 g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y,width)
}
function disc(g,x,y,r,c){
 g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,turn);g.fill()
}
function stroke(g,pts,c,w){
 g.strokeStyle=c;g.lineWidth=w
 g.beginPath();g.moveTo(...pts[0])
 for(const p of pts.slice(1))g.lineTo(...p)
 g.stroke()
}
function icon(g,id,c,base){
 g.save();g.translate(48,42)
 if(id==='screw'){
    for(let i=0;i<5;i++){
       g.rotate(turn/5)
       g.fillStyle=c;g.beginPath()
       g.moveTo(5,1);g.bezierCurveTo(10,-8,32,-9,32,1)
       g.bezierCurveTo(32,11,14,15,5,1);g.fill()
    }
    disc(g,0,0,8,milk);disc(g,0,0,3,base)
 }else if(id==='watch'){
    disc(g,0,0,28,c);disc(g,0,0,16,base)
    for(let i=0;i<4;i++){g.rotate(turn/4);g.fillStyle=milk;g.fillRect(-6,-29,12,14)}
 }else{
    disc(g,8,-7,19,c)
    for(const k of [-1,1]){
       g.strokeStyle=milk;g.lineWidth=5;g.beginPath()
       g.moveTo(-31,10+k*7)
       g.bezierCurveTo(-8,-11+k*7,3,31+k*7,30,5+k*7)
       g.stroke()
    }
 }
 g.restore()
}
function draw(g){
 g.fillStyle=navy;g.fillRect(0,0,1024,512)
 g.lineJoin='round';g.lineCap='round'
 for(const [i,[id,cn,en,bg,accent]]of plates.entries()){
    g.save();g.translate(0,i*85)
    g.fillStyle=bg;g.fillRect(0,0,512,85)
    icon(g,id,accent,bg)
    g.fillStyle=accent;g.fillRect(95,13,2,58)
    print(g,cn,292,30,39,336,milk,900)
    print(g,en,292,65,17,343,accent)
    for(let j=0;j<3;j++)stroke(g,[[464+j*11,48],[472+j*11,32]],accent,4)
    g.restore()
 }
 // Fixed metre graduations occupy the upper three quarters of the dial.
 g.save();g.translate(768,256)
 disc(g,0,0,254,navy);disc(g,0,0,239,milk);disc(g,0,0,230,'#174464')
 const theta=i=>turn*(-.37+i*.74/60)
 function radial(t,r){return [r*Math.sin(t),-r*Math.cos(t)]}
 for(let i=0;i<=60;i++){
    const t=theta(i),large=i%10===0,medium=i%5===0
    const c=i>=50?'#ffac61':large?milk:opal
    stroke(g,[radial(t,220),radial(t,large?188:medium?199:207)],c,large?7:3)
    if(large){const [x,y]=radial(t,158);print(g,String(i/10),x,y,43,40,c,900)}
 }
 for(const side of [-1,1]){
    g.beginPath();g.strokeStyle=side<0?opal:'#ffac61';g.lineWidth=7
    const a=side<0?0:32,b=side<0?30:60
    g.arc(0,0,115,theta(a)-turn*.25,theta(b)-turn*.25)
    g.stroke()
 }
 print(g,'米  /  m',0,64,26,138,milk)
 print(g,'白 汐 港',0,123,26,162,opal)
 print(g,'T I D E',0,160,21,145,milk)
 g.restore()
}
let material
const cache=new Map()
function tile(id){
 const row=plates.findIndex(q=>q[0]===id)
 const position=[],uv=[],index=[]
 if(row===-1){
    if(id!=='scale')throw Error('Unknown quay plaque '+id)
    position.push(0,0,0);uv.push(.75,.5)
    for(let j=0;j<64;j++){
       const c=Math.cos(turn*j/64),s=Math.sin(turn*j/64)
       position.push(.5*c,.5*s,0)
       uv.push(.75+c*249/1024,.5+s*249/512)
       index.push(0,j+1,1+(j+1)%64)
    }
 }else{
    const a=5/1024,c=507/1024,d=1-row*85/512
    position.push(-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0)
    uv.push(a,d-81/512,c,d-81/512,c,d-4/512,a,d-4/512)
    index.push(0,1,2,0,2,3)
 }
 const geo=new BufferGeometry()
 geo.setAttribute('position',new BufferAttribute(new Float32Array(position),3))
 geo.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2))
 geo.setIndex(index);geo.computeVertexNormals()
 return geo
}
export function quayAtlas(){
 if(!material){
    material=drawOnce('ESTUARY / QUAYSIDE',1024,512,draw)
    material.userData.cityAds=true
 }
 return material
}
export function badge(b,id,x,y,z,w,h,yaw=0,tilt=0){
 quayAtlas()
 if(!cache.has(id))cache.set(id,tile(id))
 b.put(cache.get(id),x,y,z,w,h,1,0xf2f2f2,material,tilt,yaw,0)
}
