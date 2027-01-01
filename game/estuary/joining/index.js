import {cool,hills,soda,waymark,drizzle} from './courts.js'
import {Build} from '../../library/kit.js'
import {curbGrade} from '../periphery.js'
import {fringe} from './garden.js'
import {club} from './club.js'
import {shell} from './nautilus.js'
export const lots=[
 ['whitewave','白浪桨板会馆',1173,-79.5,.151,21,club],
 ['drizzle','雨庭',1166,-200,0,11,drizzle],
 ['ice','海盐冰室',-818.8,-127,1.571,11,soda],
 ['spring','涌泉公园',-813,-499,.193,9,hills],
 ['ginkgo','潮音小径',1165.614,-136.5,.166,9,cool],
 ['feather','白翼钟台',1166,-479,-.49,10,waymark],
 ['nautilus','云螺庭',1192,-6,0,16,shell]
]
export function finishGarden(t){
 fringe(t)
 for(const [id,name,x,z,a,radius,draw]of lots){
    const y=curbGrade(x,z)
    const make=lod=>{
       const b=new Build()
       const spinner=draw(b.at(x,y,z,a),lod)
       const model=b.finish({name})
       if(spinner)model.rotor=spinner
       return model
    }
    const run=id==='nautilus'?(model,dt,clock)=>{
       const v=model.rotor
       if(v){v.rotation.y=clock*.283+.34*Math.sin(clock*.277);v.rotation.z=.055*Math.sin(clock*.86)}
    }:null
    t.store(t.cells.add({id:'edge.'+id,x,y:y+3,z,radius,base:2,make,run,high:57,mid:166,reach:592}))
 }
}
