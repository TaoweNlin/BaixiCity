import * as T from 'three'
import {TAU,lerp,mix,V,group,module,joint,bilateral,piece,ball,link,pin,ring,tube,hex,bolt,outline,sheet,grid,shell,pod,lathe,band,soft,rail,quad} from './forge.js'
export const barCentre=[423,150,0],handPoint=[455,143.5,144],pegPoint=[730,422,117]
export const gripAt=z=>[handPoint[0]+.225*(z-handPoint[2]),handPoint[1]+.126*(z-handPoint[2]),z]
function clipOn(g,m,s){
  // Forged bar, rubber overmould with twin-knurl surface, piston and service caps.
  const a=[425,152,43],b=gripAt(93)
  link(g,m.mach,a,b,10)
  link(g,m.bore,gripAt(70),gripAt(174),8.2)
  for(let [u,v,r,r1,c] of [[71,75,15,15,m.alu],[76,81,14,12,m.bore],[82,88,16,16,m.mach],[89,101,16,13,m.seal],[101,114,13,13,m.bore],[114,118,14,14,m.seal],[118,162,8.28,8.28,m.seal],[161,164,11,11,m.bore],[164,171,10.3,10.3,m.mach],[171,173,10,8,m.alu],[173,174,7.7,7.6,m.bore],[174,174.4,3.3,3.2,m.black]]){
    link(g,c,gripAt(u),gripAt(v),r,r1,20)
  }
  for(let i=0;i<4;i++)link(g,m.black,gripAt(118+i*14),gripAt(119+i*14),8.67)
  for(let j of [-1,1]){
    for(let i=0;i<6;i++){
      const path=[]
      for(let t=0;t<=12;t++){
         const [x,y,z]=gripAt(118+t*3.62),theta=i*TAU/6+j*t*.47
         path.push([x+8.28*Math.cos(theta),y+8.28*Math.sin(theta),z])
      }
      tube(g,m.spoke,path,.57,13,4)
    }
  }
  sheet(g,m.bore,[[414,140],[425,123],[446,121],[457,129],[455,144],[438,151]],89,21,1.4,[],5)
  sheet(g,m.red,[[437,121],[450,121],[455,130],[443,130]],95,11,1.3,[],1.66)
  pin(g,m.mach,445,140,110,113,4.68)
  pin(g,s<0?m.peel:m.cyan,445,140,113,114,2.67)
  link(g,m.anod,[420,138,86],[412,114,85],6)
  for(let [y,Y,r,c] of [[117,115,11,m.mach],[115,104,10,m.brass],[104,100,11.6,m.bore],[100,98,10.7,m.seal]]){
    link(g,c,[412,y,85],[412,Y,85],r,r,22)
  }
  const brake=joint(g,"制动拉杆",422,137,105)
  tube(brake.slot,m.edge,[[422,137,105],[409,145,125],[409,149,149],[417,156,173]],2.12,16,7)
  ball(brake.slot,m.mach,[417,156,173],3.7)
  tube(g,m.bore,[[428,143,99],[402,154,98],[382,178,86],[412,201,71],[426,216,46]],3.38,20)
  tube(g,m.anod,[[414,116,85],[394,116,74],[389,152,61],[413,176,45]],1.65,14)
  return brake.pivot
}
function display(g,m){
 // Instrument cluster pitched towards the rider.
 const lcd=joint(g,'仪表',402,124)
 const h=lcd.slot
 lcd.pivot.rotation.z=.427
 lcd.pivot.position.y+=16
 lcd.pivot.position.x+=8
 const frame=[[-42,104],[42,104],[47,118],[32,145],[-34,145],[-46,119]]
 sheet(h,m.bore,frame,388,16,2.35,[],6,'zy')
 sheet(h,m.anod,[[-40,105],[40,105],[44,118],[31,143],[-33,143],[-44,119]],404,2,1,[],5,'zy')
 sheet(h,m.black,[[-37,108],[37,108],[40,116],[28,140],[-31,140],[-40,119]],406,1,1,[],4,'zy')
 sheet(h,m.ink,[[-33,110],[32,110],[34,117],[26,136],[-26,136],[-35,116]],408,.34,0,[],3,'zy')
 const ticks=[]
 for(let j=0;j<16;j++){
   const a=(j/15-.5)*2.65
   const t=joint(h,"电量光标 "+j,409,130-17*Math.cos(a),24*Math.sin(a))
   ticks.push(t.pivot)
   link(h,m.anod,[408.46,130-17*Math.cos(a),24*Math.sin(a)],[408.46,130-19*Math.cos(a),27*Math.sin(a)],.77,.74,6)
   link(t.slot,j<12?m.cyan:m.peel,[409,130-17*Math.cos(a),24*Math.sin(a)],[409,130-19*Math.cos(a),27*Math.sin(a)],.76,.73,5)
 }
 for(let i of [-1,1]){
   for(let j of [-1,1])bolt(h,m,[407,j<0?108:139,i*(j<0?37:29)],[1,0,0],1.44)
   const z=i*12
   sheet(h,m.laser,[[z-7,134],[z+6,134],[z+8,132],[z-5,132]],408.61,.45,0,[],0,'zy')
 }
 const pixels=[]
 const glyphs=[63,6,91,79,102,109,125,7,127,111]
 for(let d=0;d<3;d++){
    let z=(1-d)*10
    const bits=[]
    for(let [y1,z1,y2,z2] of [[118,-3,118,3],[119,-3,123,-3],[124,-3,128,-3],[129,-3,129,3],[124,3,128,3],[119,3,123,3],[123.5,-3,123.5,3]]){
       const bit=joint(h,'数显 '+d+'/'+bits.length,409,y1,z+z1)
       link(bit.slot,m.line,[409,y1,z+z1],[409,y2,z+z2],.737,.737,5)
       bits.push(bit.pivot)
    }
    pixels.push(bits)
 }
 return (speed,power)=>{
   const text=String(Math.min(999,Math.abs(Math.round((speed||0)*3.6)))).padStart(3,'0')
   for(let i=0;i<3;i++)for(let j=0;j<7;j++)pixels[i][j].visible=!!(glyphs[+text[i]]&(1<<j))
   for(let i=0;i<16;i++)ticks[i].visible=15-i<2+14*power
 }
}
export function cockpit(g,m){
 link(g,m.bore,[415,210,0],[422,158,0],22)
 link(g,m.anod,[419,175,0],[421,158,0],26,24)
 link(g,m.alu,[421,161,0],[422,158,0],24.5,24)
 const gauge=display(module(g,'仪表舱'),m)
 const col=joint(g,'转向三角台',...barCentre)
 const h=col.slot
 sheet(h,m.alu,[[399,-52],[428,-63],[444,-52],[436,-12],[436,12],[444,52],[428,63],[399,52],[410,22],[410,-22]],-162,10,2.65,[],7,'xz')
 link(h,m.mach,[423,154,0],[423,149,0],19.4,18.5)
 link(h,m.anod,[423,151,0],[423,148,0],15.5,15)
 ring(h,m.edge,[423,148,0],13.1,1.11,35,[0,1,0])
 for(let j=0;j<6;j++){
   const theta=TAU*j/6
   bolt(h,m,[423+10.64*Math.cos(theta),148,10.64*Math.sin(theta)],[0,-1,0],1.22)
 }
 for(let t of [-1,1]){
   sheet(h,m.anod,[[415,22*t],[415,32*t],[433,31*t],[430,22*t]],-152,1.24,.6,[],2,'xz')
 }
 link(h,m.gold,[423,148,0],[423,144,0],8,7,6)
 link(h,m.seal,[423,144,0],[423,143,0],5)
 const levers=bilateral(h,'手把',(k,s)=>{
   for(let [y,Y,r,c] of [[198,157,14,m.bore],[157,143,16,m.anod],[143,139,15,m.mach],[139,136,11,m.seal],[136,134,7.32,m.alu]]){
      link(k,c,[422,y,47],[422,Y,47],r)
   }
   bolt(k,m,[422,134,47],[0,-1,0],4.58)
   return clipOn(k,m,s)
 })
 return {bar:col.pivot,gauge,levers}
}

