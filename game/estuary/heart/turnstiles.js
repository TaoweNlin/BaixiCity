// A pass-through ticket gallery. Three small readers leave four openings
// on the long axis. There are no barriers across the park queue or exit.
import {P,T,sin,cos,oval,point,white,pearl,satin,stone,tube,membrane,navy} from './form.js'
import {letters} from './retail.js'

const lemon=0xffce42,red=0xff672a,ink=0x11527c,sky=0x5cf9ef
// The four enamel wheels are actual holes in one flush paving surface.
// The bevel stays within the surveyed ticket gallery. The substantial
// queue ramp and its collision surface belong to the attraction itself.
function threshold(m,w){
 const {lod}=m,y=.041
 const g=m.page(stone)
 if(lod===2){
    w.band(g,0,0,-.138,y,0xb8dde6)
    m.cap(w.offset(-.138),y,0xd4e8ea,stone)
    return
 }
 w.profile(g,[[0,.002],[-.117,y,0xe6edeb],[-.22,y,0x4094be],
   [-.266,y,white],[-.327,y,0x79c6db]])
 const n=lod?12:24,bed=w.offset(-.327)
 const lanes=[-5.88,-1.968,1.968,5.88]
 const colors=[0xe57645,0xe6a031,0x1eaaac,0x3389c1]
 const seats=lanes.map(x=>oval(x,0,.661,.661,n))
 m.cap(bed,y,0xd7e6e5,stone,false,seats)
 for(const [i,x]of lanes.entries()){
    const outer=seats[i].slice().reverse()
    const ring=r=>oval(x,0,r,r,n).reverse()
    const rim=ring(.564),inner=ring(.499),hub=ring(.149)
    const color=colors[i]
    g.loft(outer,rim,y,y,color)
    g.loft(rim,inner,y,y,white)
    for(let j=0;j<n;j++){
       const k=(j+1)%n
       const tint=j%(n/6)===0?0x8abfce:0xe3f1ee
       g.quad(point(inner[j],y),point(inner[k],y),point(hub[k],y),point(hub[j],y),tint)
    }
    g.cap(hub,y,color)
 }
}
function reader(b,x,lod){
 const q=b.at(x,0,0)
 q.solid(0,0,.483,1.224,1.148,0,'park.reader')
 q.box(0,.112,0,.456,.206,1.172,ink,'metal')
 q.box(0,.641,0,.409,.942,1.12,white,'coat')
 q.box(0,1.119,0,.497,.121,1.226,red,'coat')
 if(lod===2)return
 for(const k of [-1,1]){
    const v=q.at(0,0,0,k===1?0:P)
    v.box(0,.848,.552,.298,.494,.118,navy,'coat')
    v.box(0,.848,.612,.248,.335,.027,0x0e577f,'glass')
    v.box(0,1.179,.428,.329,.122,.395,navy,'coat',0,0,.213)
    v.box(0,1.239,.441,.244,.033,.266,0x3bc1c6,'lit',0,0,.213)
    if(!lod){
       for(const side of [-1,1])v.line([.077*side,.824,.643],[0,.915,.643],.018,sky,'lit',true)
       v.box(0,.697,.631,.124,.021,.021,lemon,'lit')
       for(let i=0;i<3;i++)v.box(0,.192+i*.071,.601,.311,.022,.025,0x50727a,'metal')
    }
 }
}
function canopy(m,w){
 const {b,lod}=m
 const g=m.page()
 w.profile(g,[[0,4.062],[0,4.325,white],[-.041,4.37,white]])
 m.cap(w.loop,4.062,0xeee2c4,pearl,true)
 m.cap(w.offset(-.041),4.37,0xffdeb1)
 const cloth=m.page(membrane)
 const n=[26,14,6][lod],strips=lod===0?4:2
 const at=(u,v)=>[-8.146+u*16.292,4.368+(.287+.389*sin(P*v))*sin(P*u),-1.39+2.78*v]
 for(let j=0;j<n;j++){
   const s=j/n,t=(j+1)/n
   for(let k=0;k<strips;k++){
      const a=k/strips,c=(k+1)/strips
      const tint=(j+k)%3===0?lemon:j%2?red:0xff9941
      cloth.quad(at(s,a),at(s,c),at(t,c),at(t,a),tint)
      if(lod===0&&j%2===0)m.pipe(at(s,a),at(s,c),.027,white,pearl,5)
   }
   for(const k of [0,1]){
      const a=at(s,k),c=at(t,k)
      const l=[a[0],4.346,a[2]],r=[c[0],4.346,c[2]]
      if(k)g.quad(l,r,c,a,white)
      else g.quad(r,l,a,c,white)
      if(lod<2)m.pipe(a,c,.048,red,satin,5)
   }
 }
 if(!lod){
   w.panel(m.page(tube),.013,4.17,.046,lemon)
   for(let j=-6;j<=6;j++){
     b.box(j*1.234,4.037,0,.091,.071,2.645,white,'metal')
     if(j%2===0)b.box(j*1.234,3.986,0,.071,.044,1.855,0xfff3cc,'lit')
   }
 }
 b.solid(0,0,16.292,2.781,.327,4.043,'park.roof')
}
function branch(m,k){
 const {b,lod}=m
 const q=b.at(k*7.824,0,0)
 q.solid(0,0,.754,1.14,4.068,0,'park.support')
 q.box(0,.176,0,.766,.344,1.178,ink,'metal')
 q.box(0,2.109,0,.52,3.962,.826,white,'coat')
 for(const j of [-1,1]){
   q.line([0,2.23,.086*j],[-1.462*k,4.158,1.061*j],.114,white,'coat',true)
   if(lod<2){
     q.box(0,1.974,.426*j,.251,2.923,.069,red,'coat')
     q.box(0,2.593,.471*j,.173,1.332,.03,lemon,'lit')
   }
 }
}
function crest(m,k){
 const {b,lod}=m
 const q=b.at(0,3.692,k*1.121,k===1?0:P)
 q.box(0,0,0,8.132,.818,.113,navy,'coat')
 q.box(0,-.408,.058,8.129,.067,.091,lemon,'metal')
 if(lod===2)return
 letters(q,k<0?'星轮检票廊':'海风公园',0,.01,.113,4.641,.519,white,.076,lod)
 for(const i of [-1,1]){
   const at=q.at(i*3.451,.018,.061)
   at.rod(0,0,0,.327,.066,red,'coat',P*.5,0,true)
   at.rod(0,0,.061,.080,.071,lemon,'lit',P*.5)
   if(lod===0){
     for(let j=0;j<7;j++){
        const a=T*j/7,u=.252*sin(a),v=.252*cos(a)
        at.line([0,0,.058],[u,v,.058],.013,cream,'metal',true)
        at.put('globe',u,v,.064,.086,.093,.069,j%2?sky:lemon,'lit')
     }
   }
 }
 for(const x of [-5.782,5.782]){
    const f=q.at(x,.064,.021)
    f.box(0,.114,.0,.773,.614,.097,ink,'metal')
    for(const side of [-1,1])f.line([side*.164,.152,.079],[0,-.002,.079],.043,sky,'lit',true)
 }
}
const cream=0xffd58b
export function ticketGallery(m,w){
 threshold(m,w)
 canopy(m,w)
 for(const side of [-1,1]){
    branch(m,side)
    crest(m,side)
 }
 for(const x of [-3.936,0,3.936])reader(m.b,x,m.lod)
 m.b.anchor('light',0,3.437,0,0,{fixture:'canopy',color:0xffe0a3,power:2.804,reach:6.941})
}
