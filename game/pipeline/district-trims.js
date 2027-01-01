// Integer offsets relative to each area's authored day, dusk and night.
// A save never contains shader code, profile RGB arrays or map coordinates.
export const districts=Object.freeze({
  xinghua:'杏花里',bookshop:'晴海书房',market:'海棠市集',inlet:'潮光内湾',
  coast:'滨海大道',harbour:'东港',forest:'西岭',cbd:'金融城'
})
export const trims=Object.freeze({
  warmth:['冷暖',12,'regionGrade'],
  chroma:['饱和度',14,'regionGrade'],
  contrast:['对比度',10,'regionGrade'],
  sun:['主光',20,'regionLight'],
  fill:['环境光',20,'regionLight'],
  bulbs:['灯光',20,'regionLight']
})
export function validTrim(k,v){
  const n=trims[k][1]
  return Number.isFinite(v)?Math.max(-n,Math.min(n,Math.round(v))):0
}
export function readTrims(raw){
  const out={}
  for(const id of Object.keys(districts)){
    const q=raw?.[id]
    if(!q||typeof q!=='object')continue
    for(const key of Object.keys(trims)){
      const n=validTrim(key,q[key])
      if(n)(out[id]??={})[key]=n
    }
  }
  return out
}
export function editTrims(old,id,k,value){
  if(!Object.hasOwn(districts,id))return old
  const next={...old}
  if(k==='reset'){delete next[id];return next}
  if(!Object.hasOwn(trims,k))return old
  next[id]={...next[id],[k]:validTrim(k,value)}
  return readTrims(next)
}
// Operate on a fresh copy, even after loading an older preference file.
export function trimPalette(dest,delta){
 if(!delta)return dest
 const warmth=(delta.warmth||0)*.01
 for(const p of Object.values(dest)){
   const factor=k=>1+(delta[k]||0)*.01
   p[0]*=factor('sun')
   for(let j=1;j<=6;j++)p[j]*=factor('fill')
   for(let j=7;j<=9;j++)p[j]*=factor('bulbs')
   for(const j of [10,14]){
     const t=warmth*(j===10?.76:1)
     p[j]*=1+t;p[j+1]*=1+.115*t;p[j+2]*=1-t
   }
   p[13]*=factor('chroma');p[17]*=factor('contrast')
 }
 return dest
}
