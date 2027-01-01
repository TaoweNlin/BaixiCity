import {check, validKey} from './catalog.js'

// Two alternating complete records. Commit never mutates the prior good
// slot. A read-back check distinguishes a refused write from a durable save.
// Integrity checks are for interrupted writes, not an anti-cheat mechanism.
function checksum(s){
  let h=2166136261
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)
  return (h>>>0).toString(36)
}
const limit=2*1024*1024
function decode(raw,key){
  if(typeof raw!=='string'||!raw.length||raw.length>limit*2)return null
  try{
    const q=JSON.parse(raw)
    if(q.format!==1||q.id!==key||!Number.isSafeInteger(q.seq)||q.seq<0||typeof q.payload!=='string'||q.payload.length>limit)return null
    if(checksum(q.id+'|'+q.seq+'|'+q.payload)!==q.check)return null
    return {seq:q.seq,data:JSON.parse(q.payload)}
  }catch{return null}
}
function encode(id,seq,data){
  const payload=JSON.stringify(data)
  check(payload.length<=limit,'save exceeds the export limit')
  return JSON.stringify({format:1,id,seq,payload,check:checksum(id+'|'+seq+'|'+payload)})
}
export function createJournal(id,storage=null) {
  check(validKey(id),'invalid journal ID')
  let slot=-1,seq=0,last='',mode=storage?'ready':'memory',recovered=false
  const key=i=>'af2:campaign:'+id+':'+i
  function load(validate){
    const rows=[]
    let count=0,denied=false
    for(const i of [0,1]){
      let raw
      try{raw=storage?.getItem(key(i))}catch{denied=true}
      if(!raw)continue
      count++
      const row=decode(raw,id)
      if(!row)continue
      try{rows.push({raw,i,seq:row.seq,value:validate(row.data)})}catch{}
    }
    recovered=count>rows.length
    if(!rows.length){
      if(count)mode='invalid'
      else if(denied||!storage)mode='memory'
      return null
    }
    const top=rows.sort((a,b)=>b.seq-a.seq)[0]
    seq=top.seq;slot=top.i;last=top.raw;mode='saved'
    return top.value
  }
  function save(data){
    const i=slot===0?1:0
    const raw=encode(id,seq+1,data)
    last=raw
    try{
      if(!storage)throw Error('No adapter')
      storage.setItem(key(i),raw)
      if(storage.getItem(key(i))!==raw)throw Error('Storage readback failed')
      seq++;slot=i;mode='saved'
      return true
    }catch{mode='memory';return false}
  }
  function exportData(data){return data===undefined?last:encode(id,seq,data)}
  function importData(raw,validate){
    const value=decode(raw,id)
    check(value,'invalid save file')
    return validate(value.data)
  }
  return {load,save,exportData,importData,status:()=>({mode,recovered,revision:seq})}
}
