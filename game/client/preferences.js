// Keep the public site's 17.x keys stable. Preview preferences are read as
// fallbacks on the same origin, without changing the original preview saves.
export const profileKey=id=>id+'.preferences.1'
export function preferences(id,storage){
 const merged={}
 for(const key of [id+'.innerbay.settings.1',id+'.xinghua.settings.1',profileKey(id)]){
   try{
     const data=JSON.parse(storage.getItem(key))
     if(!data||typeof data!=='object'||Array.isArray(data))continue
     for(const name of ['language','quality','mobileLite','frameGen','frameMeter','night','sound','musicTrack','musicOn','musicVolume','outfit','fov','reach','blur','momentum','physical','crowds','cars','parallax','layers','localShadows','regionLight','regionGrade','districtTrims','reflections','uiHelp','uiLarge','uiContrast','uiReduce','uiVehicle']){
       if(!Object.hasOwn(data,name))continue
       if(name==='language'&&data.language!=='zh'&&data.language!=='en')continue
       merged[name]=data[name]
     }
   }catch{}
 }
 return merged
}
