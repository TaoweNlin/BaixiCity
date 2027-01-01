import {BufferAttribute,Vector3} from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {count,pieces,payload} from './head-geo.js'
const bell=x=>Math.exp(-x*x),sat=x=>Math.min(1,Math.max(0,x))
const ramp=(a,b,u)=>{const f=sat((u-a)/(b-a));return f*f*(3-2*f)}
const V=(...a)=>new Vector3(...a)
let cache
function open(){
 if(cache)return cache
 const data=unzlibSync(Uint8Array.from(atob(payload),x=>x.charCodeAt(0)))
 const attr=(Ctor,width,offset)=>new Ctor(data.buffer,data.byteOffset+offset*count,count*width)
 const cells=new Uint16Array(data.buffer,data.byteOffset+24*count,(data.byteLength-26*count)/2)
 if(cells.length!==4*(count-2*pieces.length))throw Error('Control mesh version mismatch')
 const shade=data.subarray(data.length-count*2)
 return cache={shade,p:attr(Int16Array,3,0),basis:attr(Int16Array,3,6),
   bones:attr(Uint8Array,4,12),weights:attr(Uint16Array,4,16),cells}
}
// Load all of the hair from the editable Blender control mesh.
export function replaceGroom(g){
 const {p,basis,bones,weights,cells,shade}=open()
 const end=count
 const attrs={}
 for(const [name,a] of Object.entries(g.attributes)){
    const m=a.itemSize,v=new a.array.constructor(m*end)
    attrs[name]=new BufferAttribute(v,m,a.normalized)
 }
 const {position:pos,fiber,uv,normal,skinIndex,skinWeight,comb,chart,color,rootNormal, strandAxis}=attrs
 skinIndex.array.set(bones);skinWeight.array.set(weights)
 for(let i=0;i<count;i++)pos.setXYZ(i,p[3*i]/75000,1.662+p[3*i+1]/75000,p[3*i+2]/75000)
 const order=[]
 for(let i=0;i<cells.length;i+=4){
    const a=cells[i],b=cells[i+1],c=cells[i+2],d=cells[i+3]
    order.push(a,b,c,a,c,d)
 }
 for(const [key,a] of Object.entries(attrs))g.setAttribute(key,a)
 g.setIndex(order)
 g.computeVertexNormals()
 const d=V(),a=V(),b=V(),radial=V()
 for(let i=0;i<cells.length;i+=4){
   for(let j=0;j<4;j++){
      const u=cells[i+j],v=cells[i+(j+1)%4]
      const slope=(basis[3*v+1]-basis[3*u+1])/32762
      if(Math.abs(slope)<.000001)continue
      d.subVectors(a.fromBufferAttribute(pos,v),b.fromBufferAttribute(pos,u)).normalize().multiplyScalar(slope)
      for(const k of [u,v]){const axis=a.fromBufferAttribute(strandAxis,k).add(d);strandAxis.setXYZ(k,axis.x,axis.y,axis.z)}
   }
 }
 for(const [id,group,value,base,len] of pieces){
    const seed=(id*.57159+.134)%1,fringe=group===1||group===4,temple=group===2,loose=group===5
    const layer=group===0?0:group===7?3:1
    for(let i=base;i<base+len;i++){
       d.fromBufferAttribute(strandAxis,i)
       if(d.lengthSq()<1e-10)d.set(0,-1,0)
       d.normalize();strandAxis.setXYZ(i,d.x,d.y,d.z)
       const u=basis[3*i]/32762,t=basis[3*i+1]/32762,f=basis[3*i+2]/32762
       const x=pos.getX(i)*1000,y=pos.getY(i)*1000,z=pos.getZ(i)*1000
       radial.set(x,(y-1672)*.94,(z-29)*.785).normalize()
       rootNormal.setXYZW(i,radial.x,radial.y,radial.z,loose?.3:.789)
       const edge=ramp(.58,.935,Math.abs(u)),centre=bell((u-.2*Math.sin(7*seed+3.84*t))/.683)
       const low=ramp(1740,1595,y)
       const lift=bell((y-1740)/49)
       const streak=bell((u-.372+.296*Math.sin(4.22*t))/.103)
       const ao=shade[2*i]/255,shadowRay=shade[2*i+1]/255
       const root=group===1?(.185*bell((t-.095)/.153)+.201*bell((t-.185)/.28)):.128*bell((t-.19)/.239)
       const diffuse=(.92+.134*centre-.089*edge+.053*streak)*(1-.176*low)*value
       const shell=(1-root)*(1-.38*ao-.097*shadowRay)*diffuse
       const shadow=shell*(1-.057*edge)
       const wash=bell((y-1767)/67)
       const shift=bell((t-.4)/.31)
       const arc=1734.9-4.7*(x/112)**2+(id===10?-2:id===5?2:id===8?6:id===3?9:1)
       const notch=id===10||id===5?-1:1
       const wedge=notch*(6.78*bell((u+.34)/.22)+7.9*bell((u-.63)/.196)-4.13*bell((u-.064)/.231))
       const cutMark=id===10?8.3*(Math.abs(u)-.27)-4*bell((u+.24)/.24):wedge
       const height=y-arc+cutMark
       const shape=(1-ramp(.73,.986,Math.abs(u)))
       const sheen=(.43+.54*shape)*(fringe?.98:temple?.65:.25)*(1-.623*ao)
       const width=(id===10?9.96:id===5||id===8?9.4:7)*(.48+.71*Math.abs(Math.cos(4.164*u+.073*id)))
       const flare=(.223*bell(height/width)+.777*ramp(1.24,.568,Math.abs(height)/width))*(1-.747*edge)*sheen
       const tip=ramp(.61,1,t)
       const warmth=tip*(fringe?1:.34)
       let R=.029+.003*wash+.006*lift-.004*flare+.039*warmth
       let G=.068+.012*lift+.011*wash+.194*flare-.009*low
       let B=.22+.021*lift+.037*wash+.255*flare+.027*warmth
       if(loose&&id===76){
          const gleam=bell((t-.59)/.296)
          G+=.154*gleam;B+=.164*gleam
       }
       if(group===7){
          const end=ramp(.34-.046*Math.cos(id*2.35),.885,t*(id===63||id===70?.54:1))
          const silk=.54+.46*centre,top=bell((t-.145)/.133),bright=[61,62,63,70,75].includes(id)
          const k=(.93+.21*centre)*(1-.231*edge)*(1-.24*ao-.041*shadowRay)
          const crown=bell((t-.194+.012*Math.sin(u*5+id))/.053)
          const g=(bright?.82:.58)*crown*centre
          const tint=1+.117*centre
          color.setXYZ(i,k*(.025*tint+.009*top+.011*g-.016*end), k*(.063*tint+.054*top+.126*g+.409*end*silk), k*(.193*tint+.1*top+.166*g+.542*end*silk))
          comb.setXYZW(i,0,.53*end+.014,.118+.142*ao+.144*edge+.115*bell((t-.47)/.268)+.129*(1-ramp(0,.29,t))-.111*end,.31)
          rootNormal.setXYZW(i,normal.getX(i),normal.getY(i),normal.getZ(i),.54)
          chart.setXYZW(i,seed*41,t,radial.y,0)
          uv.setXY(i,(1+u)*.5,t);fiber.setXYZ(i,u,t,layer+seed)
          continue
       }
       const backwash=group===3||group===6?low:0
       const seam=1-(.17+.20*(id===10))*ramp(.49,.891,Math.abs(u))-.095*bell((u+.59)/.079)*ramp(0,.79,t)
       const crown=(.278*bell((t-.115)/.185)+.079*wash)*ramp(1660,1731,y)
       const sun=temple?.345*low:0
       const glint=loose&&id===76?.88*bell((t-.57)/.126):0
       const light=shadow*seam*(1-.615*crown)
       color.setXYZ(i,R*light*(1+.87*backwash+.24*sun-.117*lift),
         (G+.038*glint)*light*(1+1.58*backwash+sun-.121*lift),
         (B+.024*glint)*light*(1+.82*backwash+sun*.72-.091*lift))
       comb.setXYZW(i,fringe?(.11+.277*tip):.027,.018,.036+.247*ao+.061*edge+.103*low+.071*(1-shift),.123+.038*seed)
       chart.setXYZW(i,seed*41,t,radial.y,1.508-radial.y)
       uv.setXY(i,(1+u)*.5,t)
       fiber.setXYZ(i,u,t,layer+seed)
    }
 }
 g.userData.groom={pieces,count,cells}
 g.computeBoundingBox();g.computeBoundingSphere()
}
