import {gallery,galleryWalls} from './gallery.js'
import {workshop,workshopContacts} from './fireclay.js'
import {cinema,cinemaContacts} from './cinema.js'
import {mission,bureau,sailCourt} from './nautical.js'
import {Build} from '../../library/kit.js'
import {doubleSail,sailWalls,sailCrown} from './double-sail.js'
export const sails=h=>h.id==='BL046'||h.id==='BL047'
export function building(b,h,lod){
 if(h.id==='BL068'){gallery(b,h,lod);return true}
 if(h.id==='BL069'){workshop(b,h,lod);return true}
 if(h.id==='BL057'){cinema(b,h,lod);return true}
 if(h.id==='BL058'){mission(b,h,lod);return true}
 if(sails(h)){doubleSail(b,h,lod);return true}
 return false
}
export function volumes(t,h,contact){
 if(h.id==='BL057'){cinemaContacts(t,h);contact(t,{...h,h:18.696});return true}
 if(h.id==='BL068'){galleryWalls(t,h,contact);return true}
 if(h.id==='BL069'){workshopContacts(t);contact(t,{...h,h:4.108});return true}
 if(h.id==='BL058'){bureau(t);return false}
 if(!sails(h))return false
 for(const {low,d,p}of sailWalls(h))contact(t,{...h,outline:p,holes:[],lo:low,y:low,h:d})
 sailCrown(t,h)
 return true
}
export function contact(t){
 const make=lod=>{
    const b=new Build()
    sailCourt(b,lod)
    return b.finish({name:'镜帆 · 罗盘广场'})
 }
 t.store(t.cells.add({id:'inlet.compass',x:387,y:1.3,z:-504,radius:58,base:2,make,high:38,mid:126,reach:383}))
}
