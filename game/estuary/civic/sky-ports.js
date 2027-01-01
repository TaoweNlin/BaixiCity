// Exit locations also determine the finished ends of the four upper
// galleries. Front is +Z in the shaft's local frame.
const east=Math.PI*.5
export const ports=[
 ['S022','白光廊桥','光带电梯',32.14,-75,east,5.65,0],
 ['NW055','白光廊桥','星环光庭',40,-34.62,Math.PI,5.65,0],
 ['NW039','连接翼桥','映月音乐厅',86.403,-86,east,5.65,1],
 ['NW031','连接翼桥','橙翼北座',108.439,-86,-east,5.65,1],
 ['BL046','云帆天廊','双帆北塔',379.33,-539.648,Math.atan2(11.7,4),16.8,3],
 ['BL047','云帆天廊','双帆东塔',396.137,-539.507,Math.atan2(-7,4),16.8,3],
 ['JG080','船台观景廊','西翼观景梯',634.646,69,-east,8.4,2],
 ['JG081','船台观景廊','东翼观景梯',781.721,73,east,8.4,2]
].map(([id,name,title,x,z,yaw,top,theme])=>{
  const cs=Math.cos(yaw),sn=Math.sin(yaw)
  return {id,name,title,x,z,yaw,top,theme,at(d,off=0){return [x+sn*d+cs*off,z+cs*d-sn*off]}}
})
// Ease through design corners without moving the tie-ins.
function eased(nodes,radii){
 const points=[nodes[0]]
 for(let i=1;i<nodes.length-1;i++){
   const p=nodes[i],toward=v=>{
     const x=v[0]-p[0],z=v[1]-p[1],f=radii[i-1]/Math.hypot(x,z)
     return [p[0]+x*f,p[1]+z*f]
   }
   const a=toward(nodes[i-1]),c=toward(nodes[i+1])
   for(let j=0;j<=10;j++){
     const t=j/10,u=1-t
     points.push([0,1].map(k=>a[k]*u*u+2*u*t*p[k]+t*t*c[k]))
   }
 }
 points.push(nodes.at(-1));return points
}
const sportMain=eased([[-742,-219],[-730,-212],[-704,-209],[-675,-226],[-637,-226],[-606.917,-215.201]],[5.74,5.127,8.133,9.13])
const sportSpur=eased([[-688.65,-175.1],[-688.65,-187.8],[-696,-189],[-705,-197.93],[-693.553,-205.524],[-697.714,-212.685]],[4.33,2.621,5.693,6.241])
export function finishedGrade(s,L,branch){
 // Quadratic toe and crest retain a flat join at both ends of each ramp.
 const slope=(d,l)=>{
   const ease=2.087,t=Math.max(0,Math.min(l,d))
   const u=t<ease?t*t/(2*ease):t>l-ease?l-ease-(l-t)**2/(2*ease):t-ease*.5
   return 4.62*u/(l-ease)
 }
 return branch?slope(s-10.26,22.995):Math.min(slope(s-6.818,25.725),slope(L-s,24.234))
}
export function finishSpan(w){
 const p=ports
 switch(w.name){
 // Ground-level decks terminate at the outer kerb, where the survey
 // centre line represents a foot crossing to the opposite pavement.
 case '杉池回廊':return {...w,points:[[-481.938,-658.544],...w.points.slice(3)]}
 case '水剧场栈道':return {...w,points:w.points.slice(0,-4)}
 case '灯塔木栈道':return {...w,points:w.points.slice(0,-3)}
 case '飞轮桥':return {...w,points:sportMain}
 case '青少年轮滑坡道':return {...w,points:sportSpur}
 case '白光廊桥':return {...w,points:[[40,-72],p[1].at(.996)]}
 case '连接翼桥':return {...w,points:[p[2].at(.996),p[3].at(.996)]}
 case '云帆天廊':return {...w,points:eased([p[4].at(.996),[390,-536],p[5].at(.996)],[3.475])}
 default:return w
 }
}
export function foyer(x,z,from){
 if(from>5.148&&x>=33.07&&x<=42.764&&z>=-78&&z<=-71.942)return 5.65
 if(from>7.94&&(x>=630&&x<=633.711&&Math.abs(z-69)<1.824||x>782.674&&x<=785&&Math.abs(z-73)<1.824))return 8.4
 return 0
}
