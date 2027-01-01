import * as T from 'three'
// One light space for all environment surfaces, grass, water, signs and NPR.
export const sun={value:new T.Vector3(1,.3,.2).normalize()},evening={value:0}
export const districtLight={night:{value:1},mist:{value:new T.Color(0x566c9b)},time:{value:0}}
export const grades=Object.freeze({
 day:{index:1,sun:[-.365,.807,1],fog:0x98caeb,density:.00456,ambient:[0xb5d6ff,0xa6a5b8,1.21],key:[0xfff0d2,4.87],rim:[0x98c6ff,.32],environment:.665,
  horizon:0x90d8fa,sky:0x297edb,zenith:0x16509e,low:0x608cbd},
 gold:{index:0,sun:[1,.201,.102],fog:0xe2b4a8,density:.00521,ambient:[0xa7b4ef,0xb48579,1.04],key:[0xffbb7d,5.36],rim:[0xffb483,.27],environment:.51,
  horizon:0xffcf97,sky:0x81addd,zenith:0x4269a5,low:0x80a2bf},
 night:{index:2,sun:[-.5,.585,-.72],fog:0x374979,density:.00564,ambient:[0x92b7ff,0x9388b2,1.13],key:[0x8aaeff,.974],rim:[0xf67995,.47],environment:.443,
  horizon:0x566dab,sky:0x39487b,zenith:0x0e1737,low:0x223057}
})
export function gradeOf(mode){return mode===2||mode==='gold'?'gold':mode===true||mode===1||mode==='night'?'night':'day'}
export function applyGrade(mode,{scene,key,hemi,edge}){
 const name=gradeOf(mode),g=grades[name]
 sun.value.set(...g.sun).normalize();evening.value=+(name==='gold')
 districtLight.night.value=+(name==='night');districtLight.mist.value.set(g.fog)
 if(scene?.fog){scene.fog.color.set(g.fog);scene.fog.density=g.density}
 if(scene)scene.environmentIntensity=g.environment
 if(hemi){hemi.color.set(g.ambient[0]);hemi.groundColor.set(g.ambient[1]);hemi.intensity=g.ambient[2]}
 for(const [light,pair] of [[key,g.key],[edge,g.rim]])if(light){light.color.set(pair[0]);light.intensity=pair[1]}
 return name
}
