// One authored strip per address. The lettering is drawn from the plan name,
// so a renamed storefront updates without importing a new bitmap.
import {PlaneGeometry} from 'three'
import {canvasMap,decalText} from '../library/kit.js'
import {drawing} from './plan.js'
const navy=0x113159
const themes=[
 ['#026be0','#ffdd36','#fbffff'],['#f44677','#9af8fa','#fff7ef'],['#ff8134','#fff24b','#fffdf5'],
 ['#fcf7ed','#f05961','#224168'],['#1a2851','#84f2ca','#fff6ed'],['#087a8b','#ffd278','#f9fdff'],
 ['#5941dc','#fc71c0','#fff8bf'],['#fff197','#fc4474','#16406c'],['#26314d','#ffc198','#e1ecfe'],
 ['#2e94cc','#8ceadc','#fffbfa'],['#f36034','#dec5ff','#fffaff'],['#138773','#ffff9f','#ffffff']]
const code=new Map(drawing.houses.map((h,i)=>[h.id,i]))
const pages=[],cache=new Map()
const cols=8,rows=16,dx=288,dy=86
function banner(g,h,j){
 const k=parseInt(h.id.slice(-3))+h.id.charCodeAt(0)
 const t=(j*23+Math.floor(h.h)+k)%themes.length
 const [bg,edge,fg]=themes[t]
 g.fillStyle=bg;g.fillRect(0,0,dx,dy)
 g.fillStyle=edge;g.beginPath();g.moveTo(0,0);g.lineTo(54,0);g.lineTo(71,dy*.5);g.lineTo(53,dy);g.lineTo(0,dy);g.closePath();g.fill()
 g.save();g.translate(30,43);g.fillStyle=bg;g.strokeStyle=bg;g.lineWidth=5;g.lineCap='round'
 if(k%5===0){
   for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.ellipse(9,-5,12,5,.44,0,Math.PI*2);g.fill()}
 }else if(k%5===1){
   for(let i=0;i<3;i++){g.rotate(Math.PI*2/3);g.beginPath();g.moveTo(0,-20);g.lineTo(16,7);g.lineTo(9,7);g.stroke()}
 }else if(k%5===2){
   for(let i=0;i<3;i++){g.beginPath();g.arc(-5,-10+9*i,16,.2,Math.PI*.81);g.stroke()}
 }else if(k%5===3){
   g.rotate(-.61);g.fillRect(-6,-21,12,42);g.fillRect(-21,-6,42,12)
 }else{
   g.beginPath();g.arc(0,0,17,0,Math.PI*2);g.stroke()
   g.fillRect(-8,-8,16,16)
 }
 g.restore()
 const str=h.name.split(' · ').at(-1)
 decalText(g,str,175,36,Math.min(37,198/str.length),fg,197,900)
 g.fillStyle=edge;g.fillRect(83,64,44,4);g.fillRect(233,64,37,4)
 decalText(g,h.id+'   /   BX',180,66,12,fg,96,700,'Arial')
}
function material(i){
 const n=Math.floor(i/(cols*rows))
 return pages[n]??=canvasMap(cols*dx,rows*dy,g=>{
    for(let k=0;k<cols*rows;k++){
       const j=n*cols*rows+k,h=drawing.houses[j];if(!h)break
       g.save();g.translate((k%cols)*dx,Math.floor(k/cols)*dy)
       banner(g,h,j);g.restore()
    }
 },{bright:1.14,name:'Baixi.street.labels.'+n})
}
export function marque(p,h,W,H,y,z){
 if(typeof document==='undefined'&&!p.root?.afWorld)return
 const i=code.get(h.id)
 let mesh=cache.get(i)
 if(!mesh){
    mesh=new PlaneGeometry(1,1)
    const u=mesh.attributes.uv,x=i%cols,q=Math.floor(i/cols)%rows
    for(let j=0;j<u.count;j++){
       u.setXY(j,(x+.005+.99*u.getX(j))/cols,1-(q+.023+.954*(1-u.getY(j)))/rows)
    }
    cache.set(i,mesh)
 }
 p.box(0,y,z,W+.14,H+.14,.189,navy,'metal')
 p.put(mesh,0,y,z+.102,W,H,1,0xffffff,material(i))
 p.box(0,y-H*.5-.045,z+.065,W+.095,.052,.085,0xf3f7ff,'lit')
}
export const streetLabels=h=>material(code.get(h.id))
