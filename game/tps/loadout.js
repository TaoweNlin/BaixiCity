// Full damage up to reach, smooth falloff to floor at fade. Distances
// are measured along the actual shot from the muzzle, not the camera.
export const loadout=[
 {id:'02',name:'沙汐',type:'突击步枪',mode:'自动',auto:true,compact:false,accent:'#fdb450',
  role:'移动压制',advice:'横移跟枪压住侧翼，远处改用短点射',
  rate:.0865,clip:30,reserve:180,cycle:1.78,zoom:39,aimRate:19,strafe:2.36,
  damage:27,reach:17,fade:39,floor:.58,armor:1,device:1,interrupt:.95,suppress:1.35,power:1,spread:.0152},
 {id:'08',name:'海燕',type:'突击步枪',mode:'三连发',burst:3,pause:.237,compact:false,accent:'#66dcff',
  role:'精准三连',advice:'停步等敌人露头，打完三发就收身',
  rate:.0645,clip:30,reserve:180,cycle:1.69,zoom:35,aimRate:20,strafe:1.82,
  damage:32,reach:25,fade:46,floor:.74,armor:.87,device:.85,interrupt:1.05,suppress:.85,power:.68,spread:.0164},
 {id:'09',name:'烬潮',type:'突击步枪',mode:'自动',auto:true,compact:false,accent:'#ff8654',
  role:'重型破甲',advice:'靠掩体稳住后坐，短点射拆甲和设备',
  rate:.128,clip:30,reserve:150,cycle:2.05,zoom:42,aimRate:14.5,strafe:1.56,
  damage:38,reach:19,fade:40,floor:.68,armor:2.1,device:1.8,interrupt:1.26,suppress:1.08,power:1.48,spread:.022},
 {id:'36',name:'雪脊',type:'狙击步枪',mode:'单发',scope:true,compact:false,accent:'#c8e7b0',
  role:'远程中断',advice:'停稳瞄准蓄能转炮，近身及时切枪',
  rate:1.04,clip:5,reserve:35,cycle:2.39,zoom:16,aimRate:10.5,strafe:1.14,
  damage:108,reach:48,fade:125,floor:.92,armor:1.1,device:1.05,interrupt:1.85,suppress:.68,power:2.72,spread:.039},
 {id:'41',name:'夜泊',type:'手枪',mode:'半自动',compact:true,accent:'#a7bcff',
  role:'贴墙补枪',advice:'近身快速切出，瞄准无甲部位补枪',
  rate:.172,clip:15,reserve:90,cycle:1.26,zoom:37,aimRate:25,strafe:2.49,
  damage:45,reach:7,fade:25,floor:.36,armor:.58,device:.61,interrupt:.51,suppress:.58,power:.94,spread:.0104}
]
export const arsenal=Object.fromEntries(loadout.map(o=>[o.id,o]))
export const freshMags=()=>Object.fromEntries(loadout.map(w=>[w.id,{loaded:w.clip,spare:w.reserve}]))

export function damageAt(w,metres){
 if(!(metres>w.reach))return w.damage
 const x=Math.min(1,(metres-w.reach)/(w.fade-w.reach))
 return w.damage*(1-(1-w.floor)*x*x*(3-2*x))
}

