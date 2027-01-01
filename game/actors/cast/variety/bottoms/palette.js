// One index selects a coordinated cut and last for both base skeletons.
export const bottomStyles=[
 {name:'日常',tones:[0x55516f,0xc04b53],female:'褶裥阔腿短裤',male:'束口工装裤'},
 {name:'工坊',tones:[0x526b8b,0xb17447],female:'双褶锥形长裤',male:'宽腿翻边木工裤'},
 {name:'街角',tones:[0x704755,0xdca55d],female:'斜襟百褶裤裙',male:'中缝九分西裤'},
 {name:'风行',tones:[0x266881,0xf57a45],female:'开衩短裤与七分紧身裤',male:'弧线拼接运动中裤'}
]
export function piece(ctx,name,material='cloth',dye=1,base){
 const part=ctx.kit.part(name,material)
 part.dye=dye
 if(dye)part.dyeBase=base??ctx.tones[dye-1]
 return part
}
export function pattern(kit,index){
 const {F,lod,spec,size}=kit
 const [hem,ankle,shoe]= (F?[
    null,[862,841,'loafer'],[592,694,'strap'],[534,771,'hiker']
 ]:[
    null,[858,843,'hiker'],[799,782,'loafer'],[606,797,'canvas']
 ])[index]
 const tones=bottomStyles[index].tones
 return {kit,index,F,lod,spec,size,hem,ankle,shoe,tones,main:tones[0],accent:tones[1],
    wide:F?index===2:index===1,sport:index===3,formal:index===2,short:F?index!==1:index===3}
}
