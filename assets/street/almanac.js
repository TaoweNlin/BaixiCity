import {press} from './press.js'
import {PlaneGeometry} from 'three'
import {drawOnce} from './kit.js'
import {coast,brush,typeset,paper,foil} from './print.js'
// Travel postcards used by the hotel and photo studio. Leave a broad
// warm paper border. The wall of the cinema carries its own film art.
let atlas
const panels=[]
export function postcard(q,no,x,y,z,w,h,angle=0){
 if(!typeset()){q.box(x,y,z,w,h,.006,0xb9ccb6,'paper');return}
 const image=postcardAtlas()
 const i=no%8
 if(!panels[i]){
   const f=new PlaneGeometry(),uv=f.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setXY(j,(i%4*256+3+uv.getX(j)*250)/1024,1-(Math.floor(i/4)*384+3+(1-uv.getY(j))*378)/768)
   f.afRigid=true;panels[i]=f
 }
 q.put(panels[i],x,y,z,w,h,1,0xffffff,image,0,0,angle)
}
export function postcardAtlas(){
 if(!atlas)atlas=drawOnce('沿线速写 / 旅人相簿',1024,768,g=>{
    const {text,rect,line,dot}=brush(g)
    for(const [k,name]of ['月岬','灯台','晴港','云湾','海角','南风','薄雾','初夏'].entries()){
       g.save();g.translate(k%4*256,Math.floor(k/4)*384)
       rect(0,0,256,384,paper)
       coast(g,9,9,238,318,k)
       for(const x of [19,224])dot(x,28,4,foil)
       text(press().initials+'  /  0'+(k+1),61,352,17,'#233439',89,'Georgia',750)
       line(101,351,151,351,'#b37a57',1)
       text(name,199,354,28,'#22334a',69,'SimSun',900);g.restore()
    }
 })
 return atlas
}
