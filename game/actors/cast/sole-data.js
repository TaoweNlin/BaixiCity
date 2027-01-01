import {createKit} from './core.js'
import {shoe,soleMesh} from './bottoms/sole.js'
const cache=new WeakMap()
export function loadSole(p){
 if(cache.has(p))return cache.get(p)
 const part=createKit(p),soles=new Map()
 soleMesh(shoe(part,1))
 const raw=part.parts.find(m=>m.name.endsWith('layered sole'))
 const u=p.unit,cz=p.foot[2],hy=p.floor-p.foot[1],tip=(p.toe[2]-cz)*u,top=(p.floor-p.toe[1]-hy)*u
 for(let j=0;j<raw.count;j++){
    const y=(p.floor-raw.points[3*j+1]-hy)*u,z=(raw.points[3*j+2]-cz)*u
    const wt=raw.weights[j],w=typeof wt==='string'?+(wt==='toe1'):wt.toe1??0
    const f=Math.round(z*5000)
    if(y<(soles.get(f)?.y??Infinity))soles.set(f,{y,z,w})
 }
 const values=Array.from(soles.values())
 const s={values,tip,top};cache.set(p,s)
 return s
}
