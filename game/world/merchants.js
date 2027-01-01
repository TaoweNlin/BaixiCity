// Measured infill lots. Keep shop signs perpendicular to their own
// side street. The front step and the map marker share the same transform.
const plan=[
 ['florist',412.6,-85,175,17.45,11.8,7.174,73],
 ['laundry',381,33.6,263.9,12.4,9.3,8.174,61],
 ['photo',562.6,-20.6,99.7,12.4,9.3,7.641,31],
 ['laundry',444.5,-82,176,17.45,11.8,8.867,13],
 ['photo',258.3,-36.4,179.3,17.45,11.8,7.233,45],
 ['florist',523.8,-85,183.5,17.45,11.8,6.897,57],
 ['photo',330.1,-155.3,274.7,15.1,10.6,8.672,14],
 ['florist',299.2,-227.9,87,15.1,10.6,8.021,88],
 ['laundry',254.6,-229.3,277.4,17.45,11.8,7.992,16],
 ['laundry',499,-224.4,254.2,17.45,11.8,7.984,94],
 ['photo',438.1,-158.4,176.7,15.1,10.6,8.253,84],
 ['laundry',534,-161.4,188.6,17.45,11.8,7.723,67],
 ['florist',611.2,-123.5,-1.3,15.1,10.6,6.876,53],
 ['photo',371.2,-235.8,185.2,17.45,11.8,8.761,47],
 ['florist',166.3,-469.6,-2.4,15.1,10.6,7.312,12],
 ['laundry',123,-469.8,.4,12.4,9.3,8.844,81],
 ['photo',338.6,-430,182.8,12.4,9.3,7.656,17],
 ['florist',450.7,-429.9,176,12.4,9.3,6.941,25],
 ['laundry',599,-463.8,1.8,17.45,11.8,7.197,48]
]
export const trade={
 florist:['茜庭花房','flower','花台旁可挑选三种手捧花','挑选手捧花',-2.433,4.277],
 laundry:['浪花洗衣','shop','衣物柜台可更换外出服装','领取下一套衣装',-1.254,4.156],
 photo:['瞬映写真','shop','站到招牌下，拍一张暖色胶片人像','拍一张街头人像',.442,4.594]
}
export const shopRows=plan.map(([kind,x,z,angle,w,d,h,seed],i)=>{
 const [short,type,hint,title,u,v]=trade[kind],yaw=angle*Math.PI/180
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const step=(l,k)=>({x:x+l*c+k*s,z:z+k*c-l*s,yaw:yaw+Math.PI})
 const handle=step(u*w/14.8,v*d/10.8+1.221)
 const spot=step(u*w/14.8+(kind==='florist'?.997:kind==='photo'?.733:-.816),v*d/10.8+2.366)
 spot.yaw+=kind==='florist'?-.211:kind==='photo'?.112:.229
 const service={...handle,name:'merchant',action:kind,title,y:0,seed}
 const entry={...spot,id:kind,title:short,short,kind:type,hint}
 return {kind,x,z,angle,w,d,h,seed,service,entry}
})
export const shopFronts=shopRows.slice(0,3).map(q=>q.entry)
