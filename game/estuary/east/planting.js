// Flower baskets, trays and hanging greenery use two small shared meshes
// and the ordinary foliage palette. Positions follow each stall's own rack.
import {BufferAttribute,BufferGeometry} from 'three'
import {turn,steel} from './skin.js'
const cerise=0xea4971,cream=0xfff2cc,tangerine=0xff824d,lemon=0xffd236
const bouquets=[[cerise,0xff7ca6,cream],[tangerine,lemon,cream],[0x9b77e1,0xd4b3f3,0xeff3ff],[0xf76b5a,0xffacc1,0xf04261]]
const greens=[0x5b9c49,0x208461,0x83ba55,0x39874d,0x226957]
let flower,leaf
function mapped(points,faces){
 const g=new BufferGeometry()
 g.setAttribute('position',new BufferAttribute(new Float32Array(points.flat()),3))
 g.setAttribute('uv',new BufferAttribute(new Float32Array(points.flatMap(([x,y,z])=>[x+.5,z+.5])),2))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}
function blades(){
 if(leaf)return leaf
 // Slightly cupped lanceolate blade. Separate back vertices keep the
 // normals of the two faces from cancelling at the sharpened edge.
 const path=[[0,0,0],[-.18,.19,.428],[0,.29,.466],[.18,.19,.428],[0,.143,.93]]
 const front=[0,1,2,0,2,3,1,4,2,2,4,3]
 leaf=mapped([...path,...path.map(([x,y,z])=>[x,y-.013,z])],[...front,...front.slice().reverse().map(q=>q+path.length)])
 return leaf
}
function blossom(){
 if(flower)return flower
 const pts=[[0,.114,0],[0,-.154,0]],ix=[]
 const n=15
 for(let j=0;j<n;j++){
   const t=(j/n)*turn,r=j%3===0?.279:.492
   pts.push([r*Math.sin(t),j%3===0?.104:.291,r*Math.cos(t)])
   const a=j+2,c=(j+1)%n+2
   ix.push(0,a,c,1,c,a)
 }
 flower=mapped(pts,ix)
 return flower
}
export function blooms(b,lod,x,y,z,w,seed){
 const colors=bouquets[seed%4]
 if(lod===2){
    b.box(x,y,z,w*.794,w*.481,w*.543,colors[0],'coat')
    return
 }
 const n=lod?4:9
 for(let i=0;i<n;i++){
    const a=i*2.4+seed*.919
    const offset=(.25+.027*(i%4))*w
    const h=(.112+.026*((3*i+seed)%5))*w
    if(!lod)b.put(blades(),x,y-.175*w,z,w*.685,w*.656,w*(.417+.034*(i%3)),greens[(i+seed)%5],'green',.076-((i+seed)%6)*.085,a)
    const d=(lod?.438:.346)*w
    const X=x+Math.sin(a)*offset,Z=z+Math.cos(a)*offset
    b.put(blossom(),X,y+h,Z,d,d,d,colors[(i+seed)%3],'coat',.251+(i%4)*.123,a,0)
    if(!lod&&i%2===0)b.put('globe',X,y+h+d*.146,Z,d*.233,d*.187,d*.228,lemon,'paint')
 }
 if(!lod){
   b.put(blossom(),x,y+w*.297,z,w*.427,w*.47,w*.427,colors[2],'coat',.12,seed)
   b.put('globe',x,y+w*.102,z,w*.688,w*.415,w*.76,greens[(seed+3)%5],'green')
 }else b.put('globe',x,y+w*.016,z,w*.857,w*.621,w*.942,greens[seed%5],'green')
}
export function trough(b,lod,x,y,z,w,seed,planted=true){
 const p=b.at(x,y,z)
 p.box(0,.197,0,w,.39,.584,cream,'stone')
 p.box(0,.389,0,w+.037,.079,.616,steel,'metal')
 p.box(0,.438,0,w-.09,.059,.471,0x584535,'wood')
 if(!planted)return
 const n=Math.max(2,Math.round(w/.67)),step=w/n
 for(let i=0;i<n;i++){
    const X=step*(i+.5-n*.5)
    if(i%3===1){
       p.put(lod?'globe':'frond',X,.664,0,.807,.699,.62,greens[(seed+i)%5],'green')
    }else blooms(p,lod,X,.572,0,step*.973,seed+i)
 }
}

// A cut-flower spray faces the window. The main stem and the alternate
// leaves all meet at the same node, even for asymmetric silhouettes.
export function spray(b,x,y,z,size,seed,lean=0){
 const colors=bouquets[seed%4],green=greens[(seed+1)%5]
 const axis=t=>[x+lean*t*size,y+size*t,z+.122*t*size]
 b.line(axis(0),axis(.951),.018*size,green,'green',true)
 const count=seed%2?5:4
 for(let j=0;j<count;j++){
    const t=.223+.118*j,s=(j+seed)%2?1:-1
    const a=axis(t),d=(.425-.044*j)*size
    const c=[a[0]+s*d,a[1]+d*.674,a[2]+d*.146]
    b.line(a,c,.013*size,green,'green',true)
    b.put(blades(),...a,d*1.221,d*.934,d*1.192,greens[(j+seed)%5],'green',-.489,s*1.292,.173*s)
    if(j===0&&!(seed%2))continue
    const width=size*(.297+.057*((j+seed)%3))
    b.put(blossom(),...c,width,width*.847,width,colors[j%3],'sign',.872+.073*j,s*.383)
    b.put('globe',c[0],c[1]+width*.134,c[2]+width*.154,width*.274,width*.25,width*.21,lemon,'paint')
 }
 const [X,Y,Z]=axis(.946),d=.421*size
 b.put(blossom(),X,Y,Z,d,d,d,colors[(seed+1)%3],'sign',1.024,-.19)
 b.put('globe',X,Y+d*.073,Z+d*.183,d*.299,d*.281,d*.164,lemon,'paint')
}
export function hanging(b,lod,x,y,z,seed,drop=.72){
 if(lod===2)return
 const p=b.at(x,y,z)
 p.rod(0,.104,0,.284,.213,0xcf754d,'paint')
 p.rod(0,.208,0,.322,.066,cream,'paint')
 for(const a of [0,turn/3,turn*2/3])p.line([Math.sin(a)*.312,.196,Math.cos(a)*.312],[0,drop,0],.013,steel,'metal',true)
 blooms(p,lod,0,.269,0,.872,seed)
 if(!lod)for(let i=0;i<6;i++){
    const a=turn*i/6
    for(let j=0;j<3;j++)p.put(blades(),.289*Math.sin(a),.251-j*.123,.289*Math.cos(a),.433,.329,.362,greens[(i+j+seed)%5],'green',1.217-j*.097,a+j*.241)
 }
}
