// Berth striping is split between the moving-equipment cells. Its paint
// follows the drawn centre-lines, including the reverse curve in the lorry
// throat. Nothing extends over a public traffic lane or the waterfront walk.
import {drawing,frame} from '../plan.js'
import {PI,turn,seq,mix,measure,ink,blue,steel,sea,light,mist,sun,coral,frost} from './skin.js'
import {Mark,amber,chalk,clay,cool,edgeBlue,gravel,grim,joint,pale,pool,wash} from './marking.js'
import {carrier,forklift} from './vehicles.js'
import {servicePallet,bench,propellerRack} from './workshop.js'
import {shorePower} from './power.js'

const south=[66.045,78.955]
function railhead(p,m,west,z,seaSide){
 const lod=m.lod
 const L=west?724.17:754.5,R=west?754.5:773.386,w=R-L,x=(L+R)/2
 const s=seaSide?1:-1
 // Drainage channel, inset plate, gauge head at y=.131, terminal buffer.
 m.block(x,z,w,1.826,wash,.012)
 m.block(x,z,w,1.219,grim,.018)
 m.block(x,z+s*.851,w,.391,grim,.017)
 m.bar(x,z+s*.851,w,.365,.389,amber,.031,0,west)
 m.line(L,z-s*.821,R,z-s*.821,.132,amber,.027)
 p.box(x,.047,z,w,.083,.504,steel,'metal')
 p.box(x,.101,z,w,.06,.279,mist,'metal')
 const a=west?L+.143:R-.143,dir=west?1:-1
 p.box(a,.426,z,.266,.748,.862,blue,'metal')
 p.box(a+dir*.169,.61,z,.087,.328,.726,coral,'rubber')
 p.box(a,.821,z,.269,.073,.851,sun,'lit')
 p.solid(a,z,.346,.881,.862,0,'wharf.stop')
 if(lod===2)return
 const freq=Math.ceil(w/.927)
 for(let j=0;j<freq;j++){
    const t=L+w*(j+.5)/freq
    p.box(t,.054,z,.215,.062,1.107,steel,'metal')
    if(lod)continue
    for(const side of [-1,1]){
       p.box(t,.096,z+side*.285,.151,.046,.216,mist,'metal')
       p.rod(t,.136,z+side*.308,.048,.054,steel,'metal')
    }
 }
 for(let j=0;j<3;j++)p.box(a+dir*.142,.299,z+(j-1)*.236,.043,.162,.082,mist,'paint',0,0,-.345)
}

function quay(p,m,west){
 const lod=m.lod,x=west?742:767,L=west?724.17:754.5,R=west?754.5:773.386
 const w=R-L,center=(L+R)/2
 // A pair of worn guide bands and expansion joints break up the concrete.
 m.block(center,72.5,w,10.873,gravel,.006)
 for(const z of [69.976,75.024]){
    m.block(center,z,w,.117,chalk,.025)
    m.block(center,z+(z<72.5?1:-1)*.215,w,.217,west?pool:cool,.024)
 }
 if(lod<2){
    for(let j=L+1.114;j<R-.67;j+=4.141)m.line(j,67.26,j,77.74,.047,joint,.01)
    for(const z of [67.882,77.118])m.line(L,z,R,z,.046,joint,.011)
    for(const z of [71.38,73.62])m.line(L,z,R,z,.279,joint,.012)
    for(const z of [69.29,75.71]){
       for(let j=L+1.483;j<R-.76;j+=2.087)m.block(j,z,.99,.118,chalk,.021)
    }
 }
 railhead(p,m,west,south[0],false)
 railhead(p,m,west,south[1],true)
 // One carrier is being checked in at P01. The other saddles sit free at P02.
 if(west){
    carrier(p,lod)
    m.block(741,72.5,14.734,3.544,wash,.017)
    m.corners(741,72.5,15.693,4.065,.849,.202,amber,.039)
    for(const t of [725.681,727.638,751.612,753.129])m.vee(t,72.5,2.259,1.478,PI/2,chalk)
    m.block(730.557,72.5,3.626,3.348,edgeBlue,.026)
    m.stencil('01',730.563,72.5,1.919,0,chalk,.045)
 }else{
    m.block(x,72.5,11.754,3.871,wash,.02)
    m.bar(x,72.5,11.427,3.605,.582,amber,.029)
    m.block(x,72.5,5.861,3.624,edgeBlue,.036)
    m.stencil('P02',x,72.49,2.034,0,chalk,.047)
    m.frame(x,72.5,11.621,3.783,.123,chalk,.043)
    for(const t of [755.967,757.643,759.283])m.vee(t,72.5,2.073,1.351,-PI/2,chalk)
 }
 // Pilot stripes are kept outside the carrier envelope.
 for(const s of [-1,1]){
    const z=72.5+s*3.901
    m.bar(x,z,10.734,1.187,.417,s>0?amber:chalk,.024,0,s>0)
    m.corners(x,z,11.08,1.403,.495,.115,grim,.032)
    if(!lod){
       for(let j=-3;j<=3;j++){
          const u=x+1.654*j
          p.box(u,.029,z-s*.867,.431,.037,.152,blue,'metal')
          p.box(u,.054,z-s*.867,.334,.022,.061,light,'lit')
       }
    }
 }
 // Track-side isolation unit and a low service duct beside each west bogie.
 if(lod<2){
    m.block(x-6.637,67.838,1.362,1.532,grim,.023)
    m.bar(x-6.637,67.838,1.259,1.432,.121,amber,.027)
 }
}

function waiting(m){
 const run=drawing.ways.find(w=>w.name==='岸桥货运车道'),f=frame(run.points)
 const end=f.measure(754,45.89).s,start=f.measure(734,45.89).s
 const n=m.lod===2?13:32
 const points=seq(n,t=>{const p=f.at(mix(start,end,t));return [p.x,p.z]})
 // Turning line, chevrons and tyre bands, no fixed objects in this throat.
 for(const s of [-1,1]){
   m.band(points,.174,chalk,.028,3.827*s)
   m.band(points,.743,gravel,.011,1.128*s)
   if(m.lod<2)m.band(points,.095,wash,.021,s*3.549)
 }
 for(const [x,z]of [[734,47.991],[744,59.03],[754,47.118]]){
   const p=f.at(f.measure(x,z).s)
   m.arrow(p.x,p.z,2.343,3.815,p.yaw,chalk)
 }
 for(const x of [733.96,754.08]){
   m.line(x-3.356,45.889,x+3.356,45.889,.322,chalk)
 }
 m.block(743.986,48.699,7.15,4.817,edgeBlue,.014)
 m.stencil('T1',743.986,48.699,2.663,0,chalk,.032)
 m.line(740.68,51.714,747.292,51.714,.251,cool)
}

function servicePaint(m,west){
 const a=west?636.291:694.618,r=west?672.416:722.913,w=r-a
 for(const z of [47.172,80.328]){
    m.block((a+r)*.5,z,w,.161,amber,.029)
    if(!m.lod)m.block((a+r)*.5,z+.201,w,.071,wash,.028)
 }
 if(m.lod<2){
    for(let k=0;k<4;k++){
       const x=a+(k+.5)*w/4
       m.line(x,47.65,x,79.457,.042,joint,.013)
    }
    for(const z of [49.171,58.027,67.39,71.48,79.11])m.line(a,z,r,z,.046,joint,.012)
 }
 if(west){
    // Clear route from the viewing lift to the service steps.
    m.line(644.629,68.116,670.133,68.116,.139,chalk)
    m.line(644.629,70.42,670.133,70.42,.139,chalk)
    for(const x of [648.234,658.748,668.29])m.vee(x,69.238,1.129,.967,-PI/2,chalk)
    m.block(649.329,75.166,3.252,4.641,edgeBlue,.016)
    m.stencil('W',649.329,75.166,2.318,0,chalk,.039)
    for(const x of [656,665]){
       m.rim(x,75,3.406,.167,amber,.035)
       if(!m.lod){
          m.rim(x,75,3.647,.078,grim,.033)
          for(let j=0;j<8;j++){
             const t=turn*j/8
             m.block(x+3.932*Math.sin(t),75+3.932*Math.cos(t),.172,.514,chalk,.032,t)
          }
       }
    }
    m.block(660.022,64.734,13.651,4.24,wash,.016)
    m.corners(660.022,64.734,13.651,4.24,.84,.184,amber,.035)
    m.bar(660.022,66.52,13.235,.537,.35,amber,.023)
    m.frame(669.444,56.103,3.626,10.449,.116,chalk)
    for(const z of [53.262,55.823,58.417])m.vee(669.449,z,2.148,1.543,PI,amber)
 }else{
    // Forklift bay. Its loading cradle stands beyond the end of both forks.
    m.block(718.3,60.756,4.432,10.616,wash,.015)
    m.corners(718.3,60.756,4.47,10.537,.758,.177,amber)
    m.bar(718.3,56.149,4.169,.759,.282,amber,.025)
    m.bar(718.3,65.483,4.169,.609,.271,amber,.025)
    m.stencil('A2',718.298,52.13,1.942,PI,chalk)
    m.block(708.824,75.488,20.478,7.477,wash,.018)
    m.bar(708.824,72.286,20.163,.894,.371,amber,.029)
    m.corners(708.824,75.482,20.464,7.481,.826,.189,amber,.03)
    m.block(708.052,69.095,15.773,3.036,edgeBlue,.018)
    m.stencil('HV',708.052,69.095,1.976,0,chalk,.032)
    for(const s of [-1,1])for(const i of [4.57,6.23])m.vee(708.052+s*i,69.095,1.697,1.052,-s*PI/2,amber)
 }
}

function haul(m,west){
 const x=west?675.5:691.5,s=west?-1:1
 // Keep the entrance flush. Full width is available to a travelling cradle.
 m.block(x,64.89,4.862,36.685,wash,.012)
 m.block(x,65.411,3.486,35.68,grim,.016)
 for(const t of [-1,1])m.bar(x+1.646*t,65.36,35.292,.761,.411,amber,.026,PI/2,t>0)
 for(const u of [.373,.806]){
    m.line(x+s*(2.022+u),47.918,x+s*(2.022+u),80.876,.127,chalk,.027)
 }
 if(west){
    m.line(680.104,46.181,680.104,82.087,.203,amber)
    m.line(686.896,46.181,686.896,82.087,.203,amber)
    if(m.lod<2){
       m.line(681.558,46.652,681.558,81.686,.339,joint,.013)
       m.line(685.442,46.652,685.442,81.686,.339,joint,.013)
    }
    for(const z of [47.593,49.217,79.452,81.142])m.vee(683.5,z,4.835,1.343,0,amber)
    m.block(683.5,52.172,5.906,3.565,edgeBlue,.022)
    m.stencil('D3',683.5,52.157,2.186,PI,chalk,.038)
    if(!m.lod)for(let j=0;j<15;j++){
       for(const t of [-1,1]){
          m.line(683.5+t*3.682,48.956+j*2.067,683.5+t*(j%5?4.18:4.5),48.956+j*2.067,.087,chalk)
       }
    }
 }
}

export function yard(b,item,lod){
 const name=item.name,m=new Mark(lod)
 if(name.startsWith('岸桥')&&item.k==='crane'){
    const west=name.includes('一')
    quay(b,m,west)
    if(west)waiting(m)
 }else if(name.startsWith('工作艇船台')){
    const west=name.endsWith('西轨')
    servicePaint(m,west)
    haul(m,west)
    if(!west){
       forklift(b,lod)
       servicePallet(b,lod)
       shorePower(b,lod)
    }
 }else if(name==='绞盘1')return bench(b,lod)
 else if(name==='绞盘2')return propellerRack(b,lod)
 else if(item.k==='container'){
    const [w,d]=measure(item)
    m.block(item.x,item.z,w+.34,d+.33,wash,.01)
    m.corners(item.x,item.z,w+.479,d+.487,.671,.151,amber,.028)
    if(lod<2){
       for(const s of [-1,1]){
          if(w>d)m.line(item.x-w*.32,item.z+s*(d*.5+.236),item.x+w*.326,item.z+s*(d*.5+.236),.093,chalk)
          else m.line(item.x+s*(w*.5+.236),item.z-d*.32,item.x+s*(w*.5+.236),item.z+d*.32,.093,chalk)
       }
    }
 }else return
 m.commit(b)
}
