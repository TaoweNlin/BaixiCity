import {press} from './press.js'
import * as T from 'three'
import {seeded,PI,drawOnce,foot} from './kit.js'
import {brush,coast,typeset,paper,foil,ink} from './print.js'
const volumes=[
 null,['潮汐时刻','TIDELINE'],null,['环岛日记','FIELD NOTES'],
 ['沿海铁道','RAIL & SEA'],['海鸟图鉴','MIGRATION'],['星的来信','POLARIS'],['橙花汽水','ORANGE DAYS'],
 ['岛屿手帖','LOGBOOK'],['春日散步','SPRING WALK'],['远方来客','POSTCARDS'],['落日航线','SUNSET LINE'],
 ['雨的形状','RAINY DAY'],['风吹的街','STREET LIFE'],['海岸档案','ARCHIVE'],['给云的诗','VERSE']]
const tones=['#245363','#ad4536','#16888a','#28335a','#d68c42','#efe1b7','#9a3856','#486b52','#6a3d32','#f2ae82','#5aa0aa','#274a86','#e6d9cb','#b2624c','#1d373a','#75719b']
let material
export function covers(){
 if(material)return material
 if(!typeset())return new T.MeshStandardMaterial()
 const {code,feature,publisher,summer}=press()
 const assetName=feature+' / 初版书衣'
 const titles=volumes.slice()
 titles[0]=[feature,publisher]
 titles[2]=[summer,'BLUE HOURS']
 material=drawOnce(assetName,2048,1536,(g,w,h)=>{
   const {rect,text,line,ring,star}=brush(g)
   for(let i=0;i<16;i++){
     const [name,small]=titles[i],bright=[5,9,12].includes(i)
     const tone=tones[i],type=bright?ink:paper,ac=bright?'#9f492e':foil
     const x=i%8*256,y=Math.floor(i/8)*384
     g.save();g.translate(x,y)
     coast(g,0,0,256,384,i)
     rect(7,8,242,3,paper);rect(8,11,2,359,paper);rect(246,11,2,359,paper);rect(7,369,242,3,paper)
     text(code+'   /   SELECT    •    '+(i+1),131,26,12,paper,202,'Arial',640)
     text(name,128,306,46,paper,215,'SimSun',850)
     text(small,128,350,19,foil,202,'Georgia')
     g.restore()
     for(let j=0;j<2;j++){
        g.save();g.translate((i+j*16)*64,768)
        rect(0,0,64,736,tone)
        for(const v of [21,29,87,564,679,694])rect(3,v,58,v===564?10:4,ac)
        text(('0'+(i+1)).slice(-2),32,60,32,type,54,'Georgia')
        if(!j){
           const glyphs=[...name]
           for(let t=0;t<glyphs.length;t++)text(glyphs[t],32,167+t*256/glyphs.length,Math.min(49,214/glyphs.length),type,55,'SimSun')
        }
        else {g.save();g.translate(32,293);g.rotate(PI/2);text(small,0,0,41,type,348,'Georgia');g.restore()}
        ring(32,627,20,ac,3);star(32,627,10,type)
        rect(0,0,7,736,'#0d171c30');rect(55,0,5,736,'#ffffff35')
        g.restore()
     }
   }
   rect(0,1504,2048,32,'#efe8cf')
   for(let j=0;j<8;j++)rect(0,1505+j*4,2048,1,'#dccba8')
 },{unlit:false,name:assetName})
 material.emissiveMap=material.map;material.emissive.setRGB(.112,.099,.077)
 return material
}
const rows=new Map()
const cube=new T.BoxGeometry()
function stock(key,single){
 if(rows.has(key))return rows.get(key)
 const positions=[],normals=[],uv=[],ix=[],rng=seeded(13891+key*93)
 const add=(x,y,z,w,h,d,number)=>{
   const start=positions.length/3
   const {position:P,normal:N,uv:U}=cube.attributes
   for(let i=0;i<P.count;i++){
      const u=U.getX(i),v=U.getY(i)
      const nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i)
      positions.push(x+w*P.getX(i),y+h*P.getY(i),z+d*P.getZ(i))
      normals.push(nx,ny,nz)
      let X,Y
      if(single?Math.abs(nz)>.5:nx>0){
        X=(number%8)*256+3+u*250;Y=Math.floor((number%16)/8)*384+3+(1-v)*378
      }else if(single?nx<0:nz>0){
        X=(number%32)*64+2+u*60;Y=770+(1-v)*725
      }else{X=5+u*112;Y=1506+(1-v)*26}
      uv.push(X/2048,1-Y/1536)
   }
   for(const i of cube.index.array)ix.push(start+i)
 }
 if(single)add(0,0,0,1,1,1,key-64)
 else{
   const n=13+key%5
   let x=-.5
   for(let i=0;i<n;i++){
     const w=i===n-1?.5-x:(.5-x)/(n-i)*(.635+.633*rng())
     const h=.672+rng()*.315,d=.76+.205*rng()
     add(x+w*.5,h*.5,(d-1)*.5+rng()*.056,w*.963,h,d,Math.floor(rng()*32))
     x+=w
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 g.afRigid=true;g.name='书架 / '+key;rows.set(key,g);return g
}
export function edition(b,no,x,y,z,h=.386,lean=-.137,yaw=0){
 b.put(stock(64+Math.abs(no)%16,true),x,y,z,h*.676,h,h*.116,0xffffff,covers(),lean,yaw)
}
const brass=0xd6ab68
export function shelving(b,{w=2.5,height=2.45,start=.235,wood=0x945239,seed=35,lod=0,reveal=true,light=true}={}){
 const n=Math.max(1,Math.round(w/1.24)),m=Math.max(1,Math.floor((height-start)/.355))
 const step=(height-start)/m,u=w/n
 b.box(0,height*.5,-.154,w,height,.096,0x402726,'wood')
 b.box(0,start*.5,0,w,start,.38,wood,'wood')
 for(let j=0;j<=n;j++)b.box(j*u-w*.5,height*.5,.084,.066,height,.437,wood,'wood')
 for(let j=0;j<=m;j++){
    const Y=start+j*step
    b.box(0,Y,.086,w+.048,.045,.455,wood,'wood')
    if(!lod){
      b.box(0,Y+.011,.311,w+.051,.009,.022,brass,'brass')
      if(j&&light&&j%2===0)b.box(0,Y-.037,.25,w-.051,.026,.026,0xffce85,'lit')
    }
    if(j===m)continue
    for(let i=0;i<n;i++){
       const x=-w*.5+u*(i+.5),k=(seed+i*7+j*19)%12
       const show=reveal&&(k===3||k===7||k===9||k===6)
       const total=(u-.073)*(show?.665:1)
       b.put(stock(k,false),x-(u-.073-total)*.5,Y+.023,.089,total,step*.858,.315,0xffffff,covers())
       if(show)edition(b,seed+j*31+i*5,x+u*.295,Y+step*.475,.162,step*.865,-.151,.1)
       if(!lod&&j%2===0&&(seed+i+j)%3===0){
         b.box(x+.072,Y,.327,.129,.052,.018,0xfff2ca,'paper')
         b.box(x+.072,Y-.006,.34,.069,.015,.013,0x703639,'paint')
       }
    }
 }
}
export function newReleases(b,seed,lod,sign=1){
 b.box(0,.371,0,1.842,.73,.961,0x194246,'paint')
 b.box(0,.712,0,1.98,.113,1.047,0xcc8251,'wood')
 b.box(0,.101,0,1.896,.062,1.012,brass,'brass')
 for(let j=0;j<2;j++){
    const q=b.at(0,.771,0,j?PI:0)
    for(let i=0;i<5;i++){
       const x=(i-2)*.354,n=2+(seed+j+i*3)%5
       for(let k=0;k<n;k++)edition(q,seed+i+j*7,x,.022+k*.042,.323,.351,-PI*.5,.015*(k-3))
       q.box(x,.122,.039,.055,.29,.06,brass,'brass',0,0,-.176)
       edition(q,seed+i+j*7,x,.304,.13,.421,-.123)
    }
 }
 b.solid(0,0,1.994,1.073,1.29,0,'books.table')
 if(!lod)foot(b,0,0,2.61,1.53,1,.069)
}
