// Decode only numeric, bounded styling choices. No expressions, file
// names or URLs from a user-saved look are ever used as source input.
export function validChoice(value){
 const out={}
 for(const [key,limit] of Object.entries({body:8,face:8,hair:5,coat:4,bottom:4,glasses:4})){
    if(value?.[key]==null)continue
    if(!Number.isInteger(value[key])||value[key]<0||value[key]>=limit)throw Error('无效的造型参数')
    out[key]=value[key]
 }
 if(value?.series!==undefined){
    const row=value.series
    if(!Array.isArray(row)||row.length!==4||row.some(x=>!Number.isInteger(x)||x<0||x>9999))throw Error('无效批次')
    if(row.some(x=>x!==0))out.series=row.slice()
 }
 if(value?.colours){
   out.colours={}
   for(const key of ['hair','outer','bottom','iris','accent','metal','skin']){
      const c=value.colours[key]
      if(c==null)continue
      if(!Number.isInteger(c)||c<0||c>(key==='skin'?11:0xffffff))throw Error('配色数据无效')
      out.colours[key]=c
   }
 }
 return out
}
// Per-serial changes travel with a batch. Keep the city's four base
// series separate so a single person's choices never spill into the rest.
const checkSerial=n=>Number.isInteger(n)&&n>=1&&n<=1000
export function checkedEdits(rows=[]){
 if(!Array.isArray(rows)||rows.length>1000)throw Error('无效市民列表')
 const edits=new Map()
 for(const pair of rows){
    if(!Array.isArray(pair)||pair.length!==2||!checkSerial(pair[0])||edits.has(pair[0])||!pair[1]||typeof pair[1]!=='object'||Array.isArray(pair[1])||'series' in pair[1])throw Error('无效市民造型')
    const v=validChoice(pair[1])
    if(Object.keys(v).length)edits.set(pair[0],v)
 }
 return edits
}
export function preserve(edits,before,after){
 const keep=new Map(),same=before.map((n,i)=>n===after[i])
 for(const [id,row] of edits){
    const next={}
    for(const [k,i] of Object.entries({face:0,body:1,hair:2,glasses:2,coat:3,bottom:3}))if(same[i]&&row[k]!=null)next[k]=row[k]
    for(const [k,v] of Object.entries(row.colours||{})){
       const i=k==='iris'||k==='skin'?0:k==='hair'?2:3
       if(same[i])(next.colours??={})[k]=v
    }
    if(Object.keys(next).length)keep.set(id,next)
 }
 return keep
}
export function reference(number,choice,edits=null){
 if(!checkSerial(number))throw Error('无效市民编号')
 const s=JSON.stringify(validChoice(choice))
 const others=edits?Array.from(edits).filter(([id])=>id!==number):[]
 return 'citizen-'+number+(s==='{}'?'':'-look-'+btoa(s))+(others.length?'-also-'+btoa(JSON.stringify(others)):'')
}
export function fromAddress(){
 const hash=location.hash
 if(hash.length>460000)return null
 const r=hash.match(/citizen-(\d{1,4})(?:-look-([A-Za-z0-9+=/]{1,1100}))?(?:-also-([A-Za-z0-9+=/]+))?$/)
 if(!r||!checkSerial(+r[1]))return null
 try{
    const values={number:+r[1],choice:r[2]?validChoice(JSON.parse(atob(r[2]))):{}}
    if(r[3])values.edits=checkedEdits(JSON.parse(atob(r[3])))
    return values
 }catch{return null}
}
