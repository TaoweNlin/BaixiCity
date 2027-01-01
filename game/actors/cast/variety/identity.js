// Stable serials, with no reliance on route order, frame time or Math.random.
// There is no 1,000-entry geometry table. The studio can page through the
// first thousand and the city can use the same code beyond that range.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function dice(n){
 let k=(Math.imul(n,747796405)+2891336453)>>>0
 return ()=>{
    k=(Math.imul(1664525,k)+1013904223)>>>0
    let x=Math.imul(k^(k>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return ((x^(x>>>16))>>>0)/4294967296
 }
}
const colours=s=>s.split(' ').map((c)=>parseInt(c,16))
export const shades={
 hair:colours('422c31 5e3b39 302237 714333 7f3e35 313753 293040 413453 695364 a56843 92454d 544e6d 415962 777287 b59466 946448 514031 324148 6e597f 9f6364 584547 28304a 5c3744 643b33'),
 iris:colours('4c99b0 638c68 729d8d b5814a b6653e 8a6bb5 5069a0 bd8243 917854 a86073 6f7294 399387'),
 jacket:colours('cc6558 446f8e e9a13d 446f61 65548d 95444b 68a19c 3e5885 b87976 7c90b8 dfd0bc 394358 b27042 415e86 767248 d28834 995475 3e8299 6f5950 595c7c'),
 pants:colours('33364b 665056 373756 29404f 575161 686276 3a4657 464c54 595165 575e7c 504348 474762 354653 554152 545552 5e594d 3b3c52'),
 metal:colours('f2b754 f8deae fce1b4 aaced7 e99c5b d3dec4 d5dee9'),
 skin:[[1,.993,.99],[1,.967,.947],[.984,.901,.862],[.966,.934,.935],[.91,.81,.767],[.79,.665,.604],[.64,.49,.436],[.98,.962,.959],[1,.972,.931],[1,1,1],[.936,.869,.88],[.747,.61,.518]]
}
// Directional blends provide distinguishable facial landmarks even
// with the haircut, complexion and costume held constant.
export const faces=[
 ['柔圆',.53,.78,.43,-.84,.31,.21,-.29,.75,-.37,-.19,.29,.55],
 ['清峻',-.36,-.32,-.29,.64,.65,-.31,.68,-.66,.48,.1,.13,-.82],
 ['英气',.68,.08,.83,.22,.5,-.31,.8,.16,.46,.71,.53,-.35],
 ['秀长',-.76,-.36,-.78,.85,-.33,.36,-.16,.27,-.14,-.4,-.65,-.41],
 ['温和',.24,.39,.21,.05,-.09,.38,-.74,-.19,-.34,-.12,.12,.61],
 ['明快',-.06,.21,.07,-.46,.74,.14,.29,.67,.32,.1,.76,.87],
 ['沉稳',.72,-.25,.9,.52,.28,-.06,-.11,-.72,.13,.87,.51,-.79],
 ['灵巧',-.48,.47,-.7,-.61,-.42,-.31,.74,.57,-.51,.37,-.37,.47]]
export const builds=['匀称','轻巧','修长','健朗','宽肩','圆润','高挑','结实']
const bodyF=[ [1650,1,1,1,1],[1560,.924,.943,.939,.969],[1710,.93,.929,.917,1.035],[1680,1.067,1.041,1.037,.982],[1705,1.101,1.047,1.06,1],[1615,1.073,1.134,1.12,.966],[1755,.959,.995,.967,1.047],[1630,1.135,1.143,1.153,.985]]
const bodyM=[ [1780,.99,.982,1,1],[1690,.923,.947,.942,.962],[1855,.931,.94,.926,1.038],[1815,1.125,1.036,1.112,.986],[1845,1.155,1.066,1.108,1],[1740,1.108,1.152,1.16,.966],[1900,.973,.962,.99,1.04],[1755,1.166,1.13,1.146,.971]]
function makeSpec(number,choice={}){
 if(!Number.isSafeInteger(number)||number<1||number>99999999)throw Error('Invalid citizen id')
 const F=choice.F??Boolean(number&1),master=F?'xiaotang':'yuchuan'
 const n=(number-1)>>1
 const r=dice(number*7919+29),pick=a=>a[Math.floor(r()*a.length)],vary=()=>2*r()-1
 // Consume the same draws whether or not the operator locked one part.
 // A change of stature must never reshuffle the face, hair or garment dye.
 const bodyDraw=Math.floor(r()*8)
 const bodyIndex=choice.body??bodyDraw
 const build=(F?bodyF:bodyM)[bodyIndex]
 if(!build)throw Error('Missing body template')
 const statureDraw=Math.round(build[0]+vary()*32)
 const stature=choice.height??statureDraw
 const body={name:builds[bodyIndex],index:bodyIndex,stature,
   upper:build[1]+vary()*.027,hips:build[2]+vary()*.023,depth:build[3]+vary()*.029,
   legs:build[4]+vary()*.011,head:1.013+vary()*.027}
 const face={
    jaw:vary(),cheek:vary(),chin:vary(),length:vary(),nose:vary(),lips:vary(),
    eyes:vary(),space:vary(),tilt:vary(),open:vary(),brow:vary(),browHeight:vary(),
    mouth:vary(),iris:vary(),dimple:vary(),smile:vary(),browMass:vary(),ear:vary()
 }
 const group=choice.face??(Math.floor((number-1)/2)*5+(F?0:2)+Math.floor(number/16)*3)%faces.length
 const traits=['jaw','cheek','chin','length','eyes','space','tilt','open','brow','browMass','mouth','smile']
 for(let j=0;j<traits.length;j++){
    const k=traits[j]
    face[k]=clamp(face[k]*.45+faces[group][j+1],-1.07,1.07)
 }
 face.index=group;face.name=faces[group][0]
 const roll=(n*53+Math.floor(n/80)*23+(F?7:44))%80
 const hair=choice.hair??(roll%5),coat=choice.coat??Math.floor(roll/5)%4,bottom=choice.bottom??Math.floor(roll/20)%4
 const dye={hair:pick(shades.hair),iris:pick(shades.iris),outer:pick(shades.jacket),bottom:pick(shades.pants),metal:pick(shades.metal),skin:pick(shades.skin)}
 const accents=[0xede6da,0xfff1e6,0xf6f1ed,0xe7eff8,0x232e44,0x3d3b56,0xeac581]
 dye.accent=dye.outer===0xdfd0bc?0x475b75:pick(accents)
 if([0x394358,0x3e5885].includes(dye.outer)&&dye.accent<0x888888)dye.accent=0xf2e2bf
 const frames=r()<.215?1+Math.floor(r()*3):0
 const glasses=choice.glasses??frames
 if(choice.colours){
    for(const key of ['outer','bottom','accent','hair','iris','metal']){
       const hex=choice.colours[key]
       if(Number.isInteger(hex)&&hex>=0&&hex<=0xffffff)dye[key]=hex
    }
    if(Number.isInteger(choice.colours.skin)&&shades.skin[choice.colours.skin])dye.skin=shades.skin[choice.colours.skin]
 }
 if(choice.plain){
    Object.assign(dye,{hair:F?0x9b5048:0x343655,iris:0xa77245,outer:0x366579,accent:0xf7ebda,metal:0xffb349,bottom:0x474861,skin:[1,.982,.981]})
 }
 const tag=String(number).padStart(4,'0')
 return {number,tag,F,master,seed:(F?1:0)+2*Math.floor(r()*4),body,face,hair,coat,bottom,glasses,dye}
}
// Batch numbers are per channel. Changing an outfit cannot alter a face,
// and freezing a channel preserves the previous batch (including #0000).
export const channels=['face','body','hair','outfit']
export function identity(number,choice={}){
 const parts=choice.series
 if(!parts||parts.every(x=>x===0))return makeSpec(number,choice)
 if(!Number.isSafeInteger(number)||number<1||number>89999999||parts.length!==4||parts.some(x=>!Number.isInteger(x)||x<0||x>9999))throw Error('Invalid batch')
 const catalog=new Map(),get=k=>{
   if(!catalog.has(k))catalog.set(k,makeSpec(number+1000*k,choice))
   return catalog.get(k)
 }
 const [first,shape,hair,clothes]=parts.map(get)
 return {
    ...first,number,tag:String(number).padStart(4,'0'),
    body:shape.body,seed:shape.seed,hair:hair.hair,glasses:hair.glasses,
    coat:clothes.coat,bottom:clothes.bottom,
    dye:{...clothes.dye,skin:first.dye.skin,iris:first.dye.iris,hair:hair.dye.hair}
 }
}
export function roster(series,count=1000){
 const list=new Array(count)
 const start=performance.now()
 const faces=new Set(),bodies=new Set(),sets=new Set()
 for(let i=0;i<count;i++){
    const a=identity(i+1,{series})
    list[i]=a
    faces.add(JSON.stringify(a.face))
    bodies.add(JSON.stringify(a.body))
    sets.add([+a.F,a.hair,a.coat,a.bottom].join('-'))
 }
 return {list,series,faces:faces.size,bodies:bodies.size,sets:sets.size,ms:performance.now()-start}
}
export function verifyIdentities(count=1000){
 const start=performance.now()
 const sets={body:new Set(),face:new Set(),wardrobe:new Set(),cuts:new Set(),identities:new Set()}
 let min=1e6,max=0
 const sexes=[0,0],counts={}
 for(let i=1;i<=count;i++){
    const a=identity(i)
    const cut=[+a.F,a.hair,a.coat,a.bottom].join('-')
    sets.body.add(JSON.stringify(a.body))
    sets.face.add(JSON.stringify(a.face))
    sets.cuts.add(cut)
    sets.wardrobe.add([a.F,a.coat,a.bottom,a.dye.outer,a.dye.accent,a.dye.bottom,a.dye.metal].join('.'))
    sets.identities.add(JSON.stringify([a.face,a.body,a.hair,a.coat,a.bottom,a.glasses,a.dye]))
    counts[cut]=(counts[cut]||0)+1
    sexes[+a.F]++;min=Math.min(min,a.body.stature);max=Math.max(max,a.body.stature)
 }
 return {count,distinct:Object.fromEntries(Object.entries(sets).map(([k,s])=>[k,s.size])),male:sexes[0],female:sexes[1],minHeight:min,maxHeight:max,minPerSet:Math.min(...Object.values(counts)),maxPerSet:Math.max(...Object.values(counts)),ms:performance.now()-start}
}
