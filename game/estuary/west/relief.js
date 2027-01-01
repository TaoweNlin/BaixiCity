import {pageant} from './maquette.js'
import * as T from 'three'
import {drawing} from '../plan.js'
import {Build,PI,TAU} from '../../library/kit.js'
import {drawOnce} from '../heart/ink.js'
import {ink,orange,steel,pale,lemon,porcelain,aqua,white,deep,turquoise,blue} from './envelope.js'

export const exhibition={x:-388.367,z:51.196,y:.937,width:13,depth:5.2}
const scale=1/150,centre=[175,-306]
const local=([x,z])=>[(x-centre[0])*scale,(z-centre[1])*scale]
const districts={NW:0xff8139,DY:0xff5648,JG:0xeaa034,BF:0x188f98,BL:0x3287d2,YG:0x5268c6,QS:0x58aa58}
const parks=new Set(['garden','park','orchard','grove','field','campus','play','pitch'])
// The physical base on the exhibition plinth shares coordinates and data
// with the city. At this scale narrow marks read better than 3D kerbs.
function printBase(){
 return drawOnce('白帆 · 内湾地籍图',2560,1024,c=>{
    const scale=2560/1950
    c.scale(scale,scale);c.translate(800,696)
    c.fillStyle='#b4d9b3';c.fillRect(-800,-696,1950,780)
    function loop(p){
       c.moveTo(...p[0])
       for(let i=1;i<p.length;i++)c.lineTo(...p[i])
       c.closePath()
    }
    function face(p,hue,holes=[]){
       c.beginPath();loop(p);for(const k of holes)loop(k)
       c.fillStyle=hue;c.fill('evenodd')
    }
    function way(p,w,hue){
       c.strokeStyle=hue;c.lineWidth=w;c.lineJoin='round'
       c.beginPath();c.moveTo(...p[0])
       for(let i=1;i<p.length;i++)c.lineTo(...p[i])
       c.stroke()
    }
    for(const s of drawing.spaces)face(s.outline,parks.has(s.k)?'#60c69f':s.k==='pool'?'#36abbc':'#ffefd2',s.holes)
    for(const p of [drawing.river,drawing.inlet]){
       face(p,'#0687c5')
       way(p,5,'#a8f2f5')
    }
    for(const r of drawing.ways)if(r.k!=='bridge'){
       const large=r.w>=8
       way(r.points,r.w,large?'#fdf7df':'#ebe7c7')
       if(large)way(r.points,r.w*.654,'#6686a1')
    }
    for(const r of drawing.ways)if(r.k==='bridge')way(r.points,r.w,'#ff9644')
    for(const t of drawing.trees){
       c.fillStyle=t[3]==='pink'?'#ee9691':'#339b79'
       c.beginPath();c.arc(t[0],t[1],Math.max(t[2],2.118),0,TAU);c.fill()
    }
    way(drawing.tram,4.1,'#fefcef')
    way(drawing.tram,2.2,'#ff643d')
    for(const [x,z]of drawing.stations){
       c.fillStyle='#e55333';c.fillRect(x-7,z-7,14,14)
       c.fillStyle='#fff8d9';c.fillRect(x-4,z-4,8,8)
    }
 },{bright:1.033})
}
let mini=null
function blocks(){
 if(mini)return mini
 const pos=[],norm=[],col=[],indices=[],color=new T.Color()
 const vertex=(p,y,n,tone)=>{
   pos.push(p[0],y,p[1])
   norm.push(...n);col.push(...color.set(tone).toArray())
 }
 const up=[0,1,0]
 const flat=p=>p.map(q=>new T.Vector2(...q))
 for(const site of drawing.houses){
    const outline=site.outline.map(local),holes=site.holes.map(k=>k.map(local)),all=[outline,...holes]
    const loops=all.flat(),foot=0,height=site.h*scale
    const block=districts[site.zone]??0x3363ac
    const tint=site.h>44||site.use==='文化'?0xffc036:site.roof==='green'?0xa9eea9:0xfff7e6
    let i=pos.length/3
    for(const v of loops)vertex(v,height,up,tint)
    const roof=T.ShapeUtils.triangulateShape(flat(outline),holes.map(flat))
    for(const [a,b,c]of roof)indices.push(i+c,i+b,i+a)
    for(const path of all){
       let a=path.at(-1)
       for(const v of path){
          const dx=v[0]-a[0],dz=v[1]-a[1],len=Math.hypot(dx,dz)
          if(len>.000002){
             const n=[-dz/len,0,dx/len]
             const b=pos.length/3
             vertex(a,foot,n,block);vertex(v,foot,n,block)
             vertex(v,height,n,block);vertex(a,height,n,block)
             indices.push(b,b+1,b+2,b,b+2,b+3)
          }
          a=v
       }
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 g.setIndex(indices)
 g.name='白汐内湾 / 1∶150 · '+drawing.houses.length
 g.computeBoundingSphere()
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.74})
 mat.name='白帆 · 沙盘树脂'
 return mini={g,mat}
}
function label(){
 return drawOnce('白帆 / 七区图例',2304,112,c=>{
    c.fillStyle='#112845';c.fillRect(0,0,2304,112)
    c.font='900 54px Microsoft YaHei';c.fillStyle='#fff'
    c.fillText('双湾七区',36,78)
    c.fillStyle='#7de3ff';c.font='bold 38px Arial';c.fillText('1 / 150',276,75)
    c.font='bold 47px Microsoft YaHei'
    let x=472
    for(const [id,title]of [['BF','白帆海岸'],['NW','霓湾'],['DY','东屿'],['JG','旧港船坞'],['QS','浅坂郊野'],['BL','白鹭北岸'],['YG','云港北岸']]){
       c.fillStyle='#'+districts[id].toString(16).padStart(6,'0')
       c.beginPath();c.roundRect(x,35,42,42,9);c.fill()
       c.fillStyle='#fff8e8';c.fillText(title,x+56,74)
       x+=title.length===2?196:286
    }
 })
}
function diorama(){
 const b=new Build(),{x,y,z,width:w,depth:d}=exhibition
 const q=b.at(x,0,z)
 for(const [W,Y,D,y0,color,mat]of [
    [w+.446,.183,d+.536,.092,ink,'metal'],
    [w+.236,.591,d+.257,.441,deep,'coat'],
    [w+.329,.061,d+.358,.318,turquoise,'lit'],
    [w+.368,.116,d+.384,.746,lemon,'lit'],
    [w+.649,.176,d+.626,.838,porcelain,'coat']
 ])q.box(0,y0,0,W,Y,D,color,mat)
 for(const sign of [-1,1]){
    const p=q.at(0,0,0,sign<0?PI:0)
    p.box(0,.977,d*.5+.169,w+.195,.108,.358,ink,'metal')
    p.box(w*.5+.114,.954,0,.157,.129,d+.643,steel,'metal')
    p.plane(0,1.047,d*.5+.249,10.7,.398,white,label(),0,-PI*.5)
    p.box(0,1.011,d*.5+.249,10.759,.066,.422,deep,'metal')
    for(let j=0;j<13;j++)p.box((j-6)*.967,.458,d*.5+.156,.013,.552,.047,steel,'metal')
    for(const k of [-1,1]){
       p.rod(k*5.992,1.038,d*.5+.179,.115,.036,orange,'lit',0,0,true)
       p.rod(k*5.992,1.058,d*.5+.179,.058,.026,pale,'lit')
    }
 }
 q.plane(0,y,0,w,d,white,printBase(),0,-PI*.5)
 const {g,mat}=blocks()
 q.put(g,0,y+.001,0,1,1,1,white,mat)
 for(const lane of drawing.ways.filter(r=>r.k==='bridge')){
    const bounds=lane.points.map(local)
    let a=bounds[0]
    for(const v of bounds.slice(1)){
       q.line([a[0],y+.021,a[1]],[v[0],y+.021,v[1]],.031,orange,'metal',true)
       a=v
    }
    for(const k of [.292,.708]){
       const x=bounds[0][0]+k*(a[0]-bounds[0][0]),z=bounds[0][1]+k*(a[1]-bounds[0][1])
       for(const s of [-1,1])q.rod(x+s*.033,y+.067,z,.012,.129,0xff5821,'coat')
       q.box(x,y+.132,z,.092,.014,.017,orange,'metal')
    }
 }
 const pin=local([x,z])
 q.rod(pin[0],y+.108,pin[1],.015,.208,0x181e3e,'metal')
 q.put('ball',pin[0],y+.242,pin[1],.101,.097,.101,0xff4a27,'lit')
 return b.finish({name:'白帆 / 双湾七区 · 地形沙盘'})
}
export function installRelief(town){
 const {x,z,width:w,depth:d}=exhibition
 // Build once during the loading screen. Looking around the pedestal can
 // never pay the triangulation cost or change the displayed neighbourhoods.
 const table=diorama()
 pageant(town,table.root,exhibition,scale)
 town.cells.static(table,{x,z,y:1,radius:7.871,reach:42,run:()=>{}})
 town.contacts.push({x,z,w:w+.616,d:d+.659,y:0,h:1.047,yaw:0,id:'relief.table'})
 const art={x,z,model:true,label:'双湾七区',note:'橙点是游客厅，蓝色列车同步云湾线'}
 for(const s of [-1,1])for(const u of [-4.775,-2.388,0,2.388,4.775]){
    town.anchors.push({name:'display',title:'环看双湾七区沙盘',x:x+u,y:0,z:z+4.05*s,action:'study',yaw:s>0?PI:0,art})
 }
}
