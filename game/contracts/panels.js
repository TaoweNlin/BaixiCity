import {tr} from './navigation.js'
import {HZ} from './catalog.js'
export const time=(ticks,precise=false)=>{
  const seconds=Math.floor(ticks/HZ)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+
    (precise?'.'+String(Math.floor(ticks%HZ*100/HZ)).padStart(2,'0'):'')
}
function recordText(c,id){
 const r=c.records[id]
 if(!c.isAvailable(id))return tr('完成配送后开放','Clear the delivery first')
 if(!r)return tr('未完成','New')
 if(id==='current'||id==='relay')return tr('最佳 ','Best ')+time(r.best.ticks,true)
 if(id==='frames')return tr('最高 ','Best ')+r.best.score+' / 300'
 return tr('已送达 ','Delivered × ')+r.clears+tr(' 次','')
}
function statusText(c){
 const s=c.persistence
 if(s.mode==='memory')return tr('仅本次有效，请导出存档','Session only. Export before leaving.')
 if(s.mode==='invalid')return tr('本地记录不可读，可导入备份','Unreadable save. Import a backup.')
 if(s.recovered)return tr('已恢复可用存档','Save restored')
 return s.mode==='saved'?tr('进度已保存在此设备','Saved on this device'):tr('本机自动保存','Local autosave')
}
function bonusText(id,receipt){
 if(id==='relay')return tr('失误 ','Mistakes ')+(receipt.metrics.errors||0)
 if(id==='parcel')return tr('骑行 ','Scooter ')+Math.floor(receipt.metrics.riding||0)+' m'
 if(id==='current')return tr('穿过环心 ','Centred ')+(receipt.metrics.centred||0)+' / 10'
 return tr('构图总分 ','Composition ')+receipt.score+' / 300'
}

export {recordText,statusText,bonusText}
