// A fringe is drawn on a curved guide from the part to the temples.
// Rows are in millimetres: tip x, y, widest part, sweep at half length,
// optional height above the scalp. Asymmetry stays in model space and
// follows the same fringe controls as the loose side locks.
import {ease,ramp} from './tailor.js'
const cuts=[
 // Right part, high opening over glasses
 [-27,[-108,1601,17,-4],[-88,1630,23,-11],[-65,1645,24,-17,2],[-44,1655,19,-18],
   [8,1626,31,-17,4],[32,1612,17,-12,5],[57,1637,27,-19,3],[91,1628,24,-13,2],[107,1596,18,-8]],
 // Curved forehead on the tied service cut
 [11,[-107,1585,17,-5],[-86,1618,23,-8],[-54,1629,26,11],[-21,1613,24,6,3],
   [-8,1597,15,8,5],[7,1624,23,14,2],[35,1637,27,13,3],[78,1615,25,-6],[102,1582,17,-4]],
 // Short curls leaning away from the eyes
 [23,[-107,1604,18,-7],[-84,1632,21,4],[-60,1649,24,14,3],[-39,1636,23,12,5],
   [-15,1654,21,13,2],[6,1644,25,7,4],[49,1634,21,8],[80,1646,22,7],[104,1605,17,6]],
 // Loose curtain, wide asymmetric part
 [4,[-106,1556,18,-8],[-93,1605,19,1],[-75,1623,29,14,3],[-53,1648,27,12,2],
   [-25,1612,15,6,4],[17,1632,23,9,2],[35,1621,15,12,3],[79,1607,27,-14,4],[101,1557,17,-3]],
 // Loose volume swept back, higher crown
 [-38,[-106,1598,19,-7],[-86,1641,21,-9],[-66,1664,23,-13],
   [-27,1659,22,6,7],[-4,1642,19,-2,9],[31,1657,31,-14,12],
   [62,1643,29,-19,9],[92,1623,21,-13,4],[109,1601,17,-7]],
 // Long draped wave
 [31,[-103,1571,17,6],[-81,1609,27,15,3],[-63,1624,24,17,5],
   [-37,1638,22,12],[-13,1619,26,11,2],[4,1606,14,11,4],
   [48,1636,28,16,4],[79,1616,24,4],[106,1573,18,1]],
 // Narrow side part with short scalloped temples
 [14,[-102,1609,16,1],[-82,1634,25,13,3],[-51,1621,29,19,4],[-12,1611,19,12,3],
   [5,1637,21,13],[28,1644,26,8,3],[52,1631,18,9,1],[84,1627,26,-8],[109,1601,13,-2]],
 // Bob with a broad central point
 [-12,[-106,1587,15,0],[-81,1614,21,7],[-51,1634,26,15,3],[-25,1622,23,5,5],
   [-14,1609,13,7,6],[8,1628,26,-8,1],[38,1623,23,-12,2],[73,1617,25,-9,1],[99,1567,16,-4]]
]
const flights=[
 [0,-5,-8,-11,17,8,18,14,6],
 [-6,-9,-19,-12,-8,11,8,12,7],
 [-7,-15,-9,-17,-13,-8,9,16,7],
 [-4,-11,-21,-12,-16,16,22,10,6],
 [-5,-9,-13,9,13,19,22,19,8],
 [-5,-14,-21,-12,-18,-12,16,12,6],
 [-6,-12,-16,-14,-11,9,18,13,8],
 [-7,-13,-6,9,10,21,14,19,4]
]
function guide(root,row,p,j,inner=false){
 const [left,h,span,bend,lift=0]=row,xTip=left*.001
 const dx=Math.sqrt(Math.max(.094,1.-(xTip/.132)**2))
 const clear=ramp(.01,.031,Math.abs(xTip))*(1.-ramp(.061,.091,Math.abs(xTip)))
 const floor=1.591+clear*(p.feminine?.039:.033)
 const tick=Math.max(floor,h*.001)
 const stop=Math.acos(Math.max(-.994,Math.min(.991,(tick-1.636)/(.145*dx))))
 const stations=[]
 const steps=[0,.152,.306,.461,.617,.754,.841,.915,.967,1]
 const widths=[.164,.739,.953,1.,.971,.874,.639,.363,.162,.004]
 const hook=(inner?.48:1.)*flights[p.id][j]*.001
 for(let i=0;i<widths.length;i++){
   const t=steps[i],u=t*Math.PI
   const tip=Math.max(0,(t-.49)/.51)
   const arc=6.75*tip*tip*(1.-tip)
   const sweep=(ramp(-.117,.941,t)*.821+.179*t)
   const open=(.714*bend+9.61*xTip/.117)*Math.sin(u)
   const x=ease(root*.688+xTip*.312,xTip,sweep)+.001*open-hook*arc
   const r=Math.sqrt(Math.max(.027,1.-(x/.132)**2))
   const theta=ease(.027,stop,t)
   const offset=lift*.001*Math.sin(u)+.0027*Math.sin(u)
   const y=1.636+.145*r*Math.cos(theta)+offset*.841
   const z=-.014+.144*r*Math.sin(theta)+offset+.0021*Math.sin(j*1.734+1.138*t)+.0041*arc+.005*tip*tip
   const w=.001*span*widths[i]*(p.lod===1?1.23:1.129)
   stations.push([x,y,z,w])
 }
 return stations
}
export function coif(b,lock){
 const p=b.p,[part,...rows]=cuts[p.id]
 // Offset the roots of the inner layer. The temples remain covered
 // when a lock clears the forehead or swings away during a turn.
 const n=b.full?9:5
 for(let j=0;j<n;j++){
    const u=2*j/(n-1)-1
    const x=.115*u
    const stop=(p.short?1.67:1.658)-.06*u**4+.007*Math.cos(j*2.66+p.id)
    const row=[x*1e3,stop*1e3,b.full?30:43,-6.*u]
    const path=guide(1.114*x,row,p,j,true).map(([x,y,z,w],i)=>{
       return [x*.959,1.636+(y-1.636)*.97,z*.945,w*.998]
    })
    lock(b,path,{index:141+j,s:x>0?1:-1,accent:-.489,group:'under',thickness:.678})
 }
 for(let j=0;j<rows.length;j++){
    const row=rows[j],s=row[0]>0?1:-1
    const path=guide(part*.001,row,p,j)
    const key=19+j
    lock(b,path,{index:key,s,accent:.257+.397*Math.sin(j*3.816+p.id),group:'fringe'})
    if(b.full&&(j===1||j===3||j===6||j===8)){
       const fine=path.slice(1).map(([x,y,z,w],i)=>{
         const t=i/8
         const xx=x+s*(.004+.008*t)
         const clear=ramp(.017,.028,Math.abs(xx))*(1.-ramp(.056,.078,Math.abs(xx)))
         const height=Math.max(y-.004*t*t,1.589+clear*(.035+.005*(1.-t)))
         return [xx,height,z+.0051*(1.-.275*t),Math.max(.00008,w*(.099+.071*t))]
       })
       lock(b,fine,{s,index:key+54,group:'fringe',thin:true,accent:.63})
    }
 }
}
