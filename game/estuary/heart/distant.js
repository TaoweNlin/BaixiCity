// One low-cost legend sheet for signs which remain legible beyond the
// relief range. Dimensions and transforms are identical to the metal type.
import {PlaneGeometry} from 'three'
import {drawOnce} from './ink.js'
const words=[
 '星','环','百','货','酒','店','蓝','砂',
 '虎鲸百货','橙翼北座','星环光庭','星环酒店',
 '折光传媒','PRISM','STARFALL','白汐湾游艇会',
 '映月音乐厅','MOONRISE','潮音美术馆','落潮舞台',
 '白汐海关','弦月厅','潮音艺术中心','海关邮局',
 '钟楼甜品坊','港景照相馆','蓝调城客厅','玻璃海洋厅',
 '潮汐烘焙百货','海角电玩港','杏花里','映月厅',
 '游艇会','北连廊','创意中心','会员接待','蓝砂酒店','沙洲餐厅','南厅','海湾馆',
 '星轮检票廊','海风公园','橙翼广场','星环百货',
 '电声实验室','乐谱图书室','北岸音乐商店','黑盒子','东厅','创意工坊','澜音总部','星光剧场',
 '霓湾海月酒店','海月宴会厅'
]
const shapes=new Map()
const lines=Math.ceil(words.length/4)
let page
export function sheet(){
 if(page)return page
 page=drawOnce('Estuary / Type at distance',1024,64*lines,g=>{
    g.fillStyle='#fff';g.textBaseline='middle';g.textAlign='center'
    for(const [j,word] of words.entries()){
       g.save()
       const latin=/^[A-Z ]+$/.test(word)
       const font=latin?'Arial':'Microsoft YaHei'
       g.font='900 '+(latin?72:56)+'px "'+font+'",sans-serif'
       const v=g.measureText(word)
       g.translate((j%4)*256+128,Math.floor(j/4)*64+32)
       const scale=246/(v.actualBoundingBoxLeft+v.actualBoundingBoxRight||v.width)
       const hi=55/(v.actualBoundingBoxAscent+v.actualBoundingBoxDescent||56)
       g.scale(scale,hi)
       g.fillText(word,0,(v.actualBoundingBoxAscent-v.actualBoundingBoxDescent)/2)
       g.restore()
    }
 },{bright:1.141})
 page.alphaTest=.264
 return page
}
export function legend(b,title,x,y,z,width,height,tint){
 const j=words.indexOf(title)
 if(j<0)return
 let g=shapes.get(j)
 if(!g){
   g=new PlaneGeometry()
   const data=g.attributes.uv
   for(let i=0;i<data.count;i++){
     const u=(j%4+(4+248*data.getX(i))/256)/4
     const v=1-(Math.floor(j/4)+(60-56*data.getY(i))/64)/lines
     data.setXY(i,u,v)
   }
   g.afRigid=true
   shapes.set(j,g)
 }
 b.put(g,x,y,z,width,height,1,tint,sheet())
}
