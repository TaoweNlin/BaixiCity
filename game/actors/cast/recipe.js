// A recipe may change a cut's colours, eye palette, stature and seed.
// It never copies a mesh or hand-authors a second set of joint origins.
import {Color} from 'three'
const validCode=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,35}$/.test(s)
export const swatches=['hair','outer','knit','bottoms','shoes','hardware']
export function recipe(base,entry){
 if(!base||!validCode(entry.id)||!entry.name||/[<>:"/\\|?*]/.test(entry.name)||entry.id==='qinglan')throw Error('Invalid cast recipe')
 const unit=entry.heightMM===undefined?base.unit:entry.heightMM*.001/(base.floor-base.crown)
 if(!(unit>0&&Number.isFinite(unit)))throw Error('A positive height is required')
 if(entry.iris&&!['jade','honey'].includes(entry.iris))throw Error('Missing iris palette')
 const colours=entry.colours||{}
 for(const [key,value] of Object.entries(colours)){
    if(!swatches.includes(key)||!/^#[a-f0-9]{6}$/i.test(value))throw Error('Invalid swatch '+key)
 }
 return {...base,id:entry.id,name:entry.name,unit,master:base.master??base.id,seed:entry.seed??base.seed,
    identity:entry.id,iris:entry.iris??base.iris,colours,plate:entry.plate??entry.name}
}
export function roster(source,entries){
 const result={...source}
 for(const entry of entries){
    if(entry.id in result||!(entry.from in source))throw Error('Duplicate id or missing base '+entry.id)
    result[entry.id]=recipe(source[entry.from],entry)
 }
 return result
}
const lim=x=>Math.max(0,Math.min(1,x))
const ramp=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)}
const profiles=new WeakMap()
function dyeSet(p){
 if(!p.colours)return null
 if(profiles.has(p))return profiles.get(p)
 const tones={}
 const rgb=c=>new Color(c).toArray()
 const origin=p.F?{hair:0x9b5048,outer:0xc64f57,knit:0xffefdf,bottoms:0x55516f,shoes:0xbf4c54,hardware:0xf1b454}:
  {hair:0x343655,outer:0x367e96,knit:0xf7f2fc,bottoms:0x46455f,shoes:0x367487,hardware:0xffb331}
 for(const [name,shade] of Object.entries(p.colours))tones[name]=[rgb(origin[name]),rgb(shade)]
 profiles.set(p,tones)
 return tones
}
export function finishPart(b){
 const d=dyeSet(b.spec)
 if(!d||b.material==='skin'||b.material==='face'||b.material==='ink')return
 const shoe=b.name.includes('trainer')||b.name.startsWith('Socks.')
 const token=b.material==='hair'?'hair':b.material==='metal'?'hardware':
    b.section==='jackets'?(/rib knit|neck rib|T-shirt|knit seams/.test(b.name)?'knit':'outer'):
    shoe?'shoes':b.section==='lower'?'bottoms':null
 if(!d[token])return
 const [a,w]=d[token],c=b.colors
 const level=v=>v[0]*.24+v[1]*.66+v[2]*.1
 const start=level(a)
 for(let j=0;j<c.length;j+=3){
    const r=c[j],g=c[j+1],v=c[j+2]
    const tone=(r*.24+g*.66+v*.1)/start
    const mask=token==='outer'||token==='shoes'?(b.F?ramp(.16,.47,(r-g)/Math.max(.01,r)):ramp(.11,.35,(g-r)/Math.max(.01,g))):
       token==='hardware'?ramp(.04,.36,(r-v)/Math.max(.04,r)):1
    for(let k=0;k<3;k++){
       const pigment=tone*w[k]+(c[j+k]-tone*a[k])*.37
       c[j+k]+=mask*(Math.min(1.32,Math.max(.0001,pigment))-c[j+k])
    }
 }
}

