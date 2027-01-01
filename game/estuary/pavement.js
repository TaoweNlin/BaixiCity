import * as T from 'three'
import {seededLawn} from '../library/topography.js'
import {borderRoad} from './periphery.js'
// Plan-extracted curb loops. Sidewalks and asphalt share the very same
// vertices at street junctions; bridges keep their original 17.0 decks.
import pieces from './terrain.json' with {type:'json'}
import paint from './paint.json' with {type:'json'}
import {Build} from '../library/kit.js'
import {Skin} from './shell.js'
import {ground,frame,drawing,within} from './plan.js'
import {grade} from '../world/datum.js'
const schema={
 road:[0x667184,'asphalt',-.055],kerb:[0xd8dfe3,'stone',0],
 walk:[0xf0ece4,'stone',0],fleet:[0x9baebd,'concrete',0],
 trail:[0xe9c297,'rubber',0],garden:[0x91ba76,'stucco',0],
 service:[0xa2b1c1,'concrete',0],deck:[0xe2b691,'wood',0],
 terrace:[0xe5d5be,'tile',0],quay:[0xe1d5c4,'stone',0],
 metal:[0xb5c4c9,'concrete',0],rural:[0xabcc89,'stucco',0],
 stone:[0xdddfe4,'stone',0]
}
function asPath(f){
 const q=[]
 for(let i=0;i<f.length;i+=2)q.push([f[i]*.01,f[i+1]*.01])
 return q
}
const key=(x,z)=>Math.floor(x/220)+'/'+Math.floor(z/220)
const squares=new Map()
function batch(x,z){
 const v=key(x,z)
 if(!squares.has(v))squares.set(v,{marks:new Skin(),paint:new Skin(),stripes:new Skin(),curbs:new Skin(),edges:new Skin()})
 return squares.get(v)
}
function mark(s,x,z,X,Z,w,above){
 const l=Math.hypot(X-x,Z-z);if(l<.015)return
 const u=(Z-z)*w*.5/l,v=(x-X)*w*.5/l
 const a=s.point(x-u,ground(x-u,z-v)+above,z-v,0,0,0,1,0)
 s.point(x+u,ground(x+u,z+v)+above,z+v,0,1,0,1,0)
 s.point(X+u,ground(X+u,Z+v)+above,Z+v,1,1,0,1,0)
 s.point(X-u,ground(X-u,Z-v)+above,Z-v,1,0,0,1,0)
 s.ix.push(a,a+2,a+1,a,a+3,a+2)
}
export const quayParking=[['R048',961,12.3],['R049',1044,10.3]]
export const quayStop=79.113
function wharfEnd(town){
 for(const [id,x,w]of quayParking){
    const b=new Build(),q=b.at(x,0,0)
    // The final stretch is a pedestrian apron. Terminate the driving
    // lanes before the continuous waterfront railing, leaving the full
    // promenade clear east to west.
    q.box(0,-.057,81.914,w+.307,.119,4.117,0xded3bf,'stone')
    q.box(0,-.053,79.87,w+.066,.136,.294,0xd1dad9,'concrete')
    q.box(0,-.031,quayStop,w-.181,.016,.257,0xffd85b,'paint')
    q.box(0,-.03,78.657,w-.181,.016,.095,0xffd85b,'paint')
    const amber=0xffab16,navy=0x293d56
    for(const u of [-1,1]){
       const a=q.at(u*w*.337,0,79.903)
       a.rod(0,.408,0,.109,.849,navy,'metal')
       a.rod(0,.862,0,.131,.111,amber,'lit')
       a.rod(0,.697,0,.117,.153,0xffffff,'coat')
       a.rod(0,.114,0,.167,.212,amber,'metal')
       a.solid(0,0,.275,.285,.933,0,'bollard')
    }
    const y=q.at(0,0,79.966)
    y.rod(0,.456,0,.056,.921,navy,'metal')
    y.box(0,1.063,0,1.562,.464,.133,navy,'metal')
    for(let i=-2;i<=2;i++)for(const a of [-1,1]){
       const u=i*.294
       y.line([u-.082,1.061+a*.166,-.082],[u+.064,1.061,-.082],.044,amber,'lit',true)
    }
    y.solid(0,0,1.561,.169,1.275,0,'bollard')
    const model=b.finish({name:'旧港 · 亲水步道 '+id})
    town.fixed(x,81,10,model,289)
 }
}
function markings(){
 for(const [width,pts] of paint[0]){
  const f=frame(pts)
  const bold=width>=16
  const side=(width-(width>=22?7.2:width>=18?6.4:4.7))/2
  function stroke(i,j,w,o,c,high=-.043){
    const {x,z}=f.at(i,o),{x:X,z:Z}=f.at(j,o)
    mark(batch(x,z)[c],x,z,X,Z,w,high)
  }
  const steep=pts.some(p=>p[0]<150&&p[1]<-500)
  const step=steep?3.2:7.2
  for(let s=0;s<f.length;s+=step){
    const end=Math.min(f.length,s+step)
    if(bold){
      for(const k of [-1,1]){
        stroke(s,end,.122,.127*k,'paint')
        stroke(s,end,.132,(side-.24)*k,'marks')
        if(side>5.85&&(!steep||Math.floor(s/step)%2===0))stroke(s,Math.min(s+2.98,end),.121,side*.509*k,'marks')
      }
    }else if(width>=10&&(!steep||Math.floor(s/step)%2===0))stroke(s,Math.min(s+2.95,end),.133,0,'marks')
  }
 }
 for(const [x,z,a,w] of drawing.zebra){
   const cs=Math.cos(a*Math.PI/180),sn=Math.sin(a*Math.PI/180)
   const n=Math.max(3,Math.floor(w/.844)),layer=batch(x,z).stripes
   for(let i=0;i<n;i++){
     const a=(i+.5-n*.5)*w/n
     mark(layer,x-sn*a-cs*1.59,z+cs*a-sn*1.59,x-sn*a+cs*1.59,z+cs*a+sn*1.59,.425,-.036)
   }
 }
 for(const loop of paint[1]){
  let [x,z]=loop[0]
  for(let i=1;i<loop.length;i++){
   const [X,Z]=loop[i],n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/5))
   for(let j=0;j<n;j++){
      const x1=x+(X-x)*j/n,z1=z+(Z-z)*j/n,x2=x+(X-x)*(j+1)/n,z2=z+(Z-z)*(j+1)/n
      const o=batch(x1,z1)
      const delta=ground(x2,z2)-ground(x1,z1)
      const base=ground(x1,z1)
      const k=o.curbs.p.length
      o.curbs.panel(x1,base-.135,z1,x2,base+.009,z2)
      if(o.curbs.p.length>k){
        o.curbs.p[k+4]+=delta;o.curbs.p[k+7]+=delta
        const m=k/3;o.curbs.ix.push(m,m+2,m+1,m,m+3,m+2)
      }
      mark(o.edges,x1,z1,x2,z2,.24,.012)
   }
   x=X;z=Z
  }
 }
}
export function* pave(town){
 wharfEnd(town)
 markings()
 // Close the exposed cross section even where an older slope tile has
 // a different lateral sampling frequency from the path or lawn.
 for(let x=-800;x<1150;x+=150){
    const b=new Build(),skirt=new Skin(),X=Math.min(1150,x+150)
    for(let a=x;a<X;a+=1.25){
       const S=a+1.25,z=-696
       if(borderRoad((a+S)*.5,z,.46))continue
       const y=ground(a,z),h=ground(S,z),i=skirt.p.length/3
       skirt.panel(a,y-.362,z,S,y-.004,z)
       skirt.p[i*3+4]+=h-y;skirt.p[i*3+7]+=h-y
       skirt.ix.push(i,i+2,i+1,i,i+3,i+2)
    }
    skirt.put(b,0x758068,'stone')
    town.fixed((x+X)*.5,-696,86,b.finish({name:'北岸 · 边坡',shadows:false}),557)
 }
 // Combine four strips per submission without altering points or UVs.
 let n=0
 const grid=new Map()
 for(const [i,j,polygon]of pieces){
   const I=Math.floor(i/2),J=Math.floor(j/2),slope=j*110+55<-450&&i*110+55<176
   const id=I+'/'+J+(slope?'/s':'')
   if(!grid.has(id))grid.set(id,{x:I*220+110,z:J*220+110,layers:{},slope})
   const layers=grid.get(id).layers
   for(const [id,path,...holes]of polygon){
      const s=layers[id]??=new Skin()
      const y=schema[id][2]
      s.lid(asPath(path),(x,z)=>ground(x,z)+y,holes.map(asPath))
   }
   if(++n%40===0)yield [54,'衔接台地与内湾岸线']
 }
 for(const [id,{x,z,layers,slope}]of grid){
   const b=new Build()
   for(const [k,g]of Object.entries(layers)){
      if(!g.ix.length)continue
      const mat=schema[k]
      const geo=g.geometry()
      if(slope)geo.computeVertexNormals()
      if(z< -500&&(k==='garden'||k==='rural')&&town.groundMats?.[0]){
          const terrain=new T.Mesh(seededLawn(geo,mat[0]),town.groundMats[0])
          terrain.name='浅坂 · 林缘草坡'
          terrain.receiveShadow=true;b.root.add(terrain)
      }else b.put(geo,0,0,0,1,1,1,mat[0],mat[1])
   }
   const name='云渡 · 地面 '+id
   const slab=b.finish({name,shadows:false})
   slab.root.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
   town.fixed(x,z,161,slab,Infinity)
 }
 for(const [id,{marks,paint,stripes,curbs,edges}]of squares){
    const b=new Build(),[x,z]=id.split('/').map(v=>Number(v)*220+110)
    marks.put(b,0xf7fcff,'paint');paint.put(b,0xffc43f,'paint')
    stripes.put(b,0xf4f7f2,'paint');curbs.put(b,0x778793,'concrete');edges.put(b,0xc0c2c7,'stone')
    const mark=b.finish({name:'云渡 · 车路 '+id,shadows:false})
    mark.root.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
    town.fixed(x,z,169,mark,718)
 }
 squares.clear()
}
