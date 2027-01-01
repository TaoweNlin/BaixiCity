import {Build} from '../../library/kit.js'
import {tiles,bush} from './lots.js'
import {Skin} from '../shell.js'
import {curbGrade} from '../periphery.js'
import {shrub} from './shrubs.js'
const path=flat=>{
 const a=[]
 for(let i=0;i<flat.length;i+=2)a.push([flat[i]*.01,flat[i+1]*.01])
 return a
}
const dress=[[0xe3e5e5,'stone',.009],[0xe4b286,'rubber',.013],[0x99a9b5,'concrete',.009],[0x8cbb75,'stucco',.005],[0xccd5cb,'stone',.006]]
export function fringe(t){
 for(const [i,j,patches]of tiles){
   const b=new Build(),layers=new Map()
   for(const [kind,p,...holes]of patches){
      if(!layers.has(kind))layers.set(kind,new Skin())
      const skin=layers.get(kind)
      skin.lid(path(p),(x,z)=>curbGrade(x,z)+dress[kind][2],holes.map(path))
   }
   for(const [kind,g]of layers){
      if(g.ix.length<3)continue
      const body=g.geometry();body.computeVertexNormals()
      const [c,m]=dress[kind]
      b.put(body,0,0,0,1,1,1,c,m)
   }
   const a=b.finish({name:'滨海花园 / '+i+'/'+j,shadows:false})
   a.root.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
   t.fixed(i*138+69,j*138+69,138,a,Infinity)
 }
 const groups=new Map()
 for(const [x,z,seed]of bush){
   const i=Math.floor(x/62),j=Math.floor(z/62),key=i+j*1024
   if(!groups.has(key))groups.set(key,{x:i*62+31,z:j*62+31,rows:[]})
   groups.get(key).rows.push([x,curbGrade(x,z),z,seed])
 }
 for(const [k,{x,z,rows}]of groups){
   const make=lod=>{
      const b=new Build()
      for(const a of rows)shrub(b,...a,lod)
      return b.finish({name:'湾道 · 花丛 '+k})
   }
   t.cells.add({id:'seeding.'+k,x,z,y:curbGrade(x,z)+1,radius:49,reach:265,high:21,mid:69,base:2,make})
 }
}
