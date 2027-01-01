import {stationY,kneeLowering} from './proportions.js'
import {kneeShapes} from './knee.js'
import {curves} from '@arcforge2/animation'
import {BufferGeometry,BufferAttribute} from 'three'
import {smoothstep as ramp,clamp} from '@arcforge2/core'

// Measured in millimetres on the 03 orthographic front and side sheets.
// Stations: height, lateral centre in the A pose, half-width, sagittal
// centre, half-depth. Skin and both accessory patterns share one last.
const section=curves([
 [45,70,27.8,-30,33.3],[86,70,28.9,-30.8,34.5],[110,70.1,27.8,-31.7,34.3],
 [139,70.3,26.5,-33,33.8],[159,70.5,26.2,-34.1,33.9],
 [183,70.7,26.6,-35.2,35],[210,71,28.4,-36.2,36.7],
 [247,72.5,32.1,-38.1,40.8],[280,74,37.6,-40.6,45.7],
 [311,76.7,44.4,-43.1,50.2],[348,79.9,49.7,-45.1,55.1],
 [374,82.6,52.5,-45.1,57.1],[399,83.4,53.9,-43.9,58.2],
 [424,83.5,53.5,-40.7,58.2],[451,81.6,51.3,-36.1,57.7],
 [474,78.3,48.5,-30.6,57.1],[499,73.2,46.2,-24.4,56.9],
 [516,70,45.6,-20.1,56.8],[531,67.5,45.7,-16.8,57.2],
 [546,66.2,45.6,-13.9,57.4],[560,65.6,45,-11.3,57.6],
 [576,65.8,44.7,-8.6,57.8],[598,66.6,45.3,-5.7,58.4],
 [625,67.9,46.9,-2.6,59.8],[657,69.6,49.3,.3,62.7],
 [695,72,53,3.4,67],[732,74.7,57.7,6.8,72.3],
 [773,77.9,63.7,9.3,77.9],[816,81.2,68.9,11.5,82.4],
 [854,83.2,73.2,13.3,85.5],[881,84.6,76.6,13.7,87.4],
 [907,85.7,78.6,13.9,88.4],[929,85.7,77.9,13.2,87.4],
 [947,85,73.7,11.2,84.4],[968,84.6,69.6,9,78.1],
 [992,84,60,7.7,69.4],[1020,84,45,4.3,55.4]
])
const bell=x=>Math.exp(-x*x)
// Fit to the front and side views with both ankles planted. The visual
// centre of the kneecap sits above the tibial pivot in an extended leg.
const contourFit=curves([
 [142,0,0,0,0],[181,.8,0,-1,.4],[220,2.18,-.12,-4.8,1.8],
 [251,3.1,-1.22,-7.9,1.55],[285,3.35,-3.56,-10.4,.41],
 [316,2.8,-5.4,-11.9,-.95],[350,1.67,-5.47,-11.43,-1.65],
 [386,.5,-2.6,-11.33,-2.96],[411,.32,.21,-12.3,-3.01],
 [443,1.63,3.48,-14.48,-3.08],[469,4.8,5.69,-17.6,-2.56],
 [495,8.2,4.93,-20.22,-2.4],[523,10.8,1.16,-22.7,-3.78],
 [540,10.74,-.92,-22.41,-4.62],[561,7.84,-.62,-19.59,-4.15],
 [580,3.64,.22,-16.32,-3.42],[596,1.36,-.29,-13.71,-3.12],
 [622,-.31,-2.48,-11.17,-4.51],[657,-.24,-3.98,-8.33,-5.61],
 [691,.26,-4.3,-4.6,-5.12],[735,.98,-3.51,-1.11,-3.83],
 [770,1.17,-2.01,.65,-1.72],[811,.34,-.55,.42,-.47],[832,0,0,0,0]
])
export function line(y){
 const [x,w,z,d]=section(y)
 const seam=ramp(869,925,y)
 const [offset,side,arc,depth]=contourFit(y)
 const legAxis=2.04*bell((y-539)/57)
 const upper=bell((y-689)/103)*ramp(822,780,y)
 const lower=bell((y-514)/71)
 return [x+.043*(988-y)+offset+legAxis,w-2.6*seam+side+.51*lower,
   z+arc-6.26*lower+1.44*upper-.92*bell((y-401)/83),
   d-5.3*seam+depth-4.88*upper+2.68*lower]
}
export function surface(side,y,angle,offset=0){
 const [x,w,z,d]=line(y)
 return [side*(x+(w+offset)*Math.sin(angle)),y,z+(d+offset)*Math.cos(angle)]
}
export const hemY=(u,z)=>914+39*ramp(3,195,u)+2*ramp(0,80,-z)
export const strapY=theta=>859+19*Math.sin(theta)-4*Math.cos(theta)
export const gaiterY=theta=>251+31*Math.sin(theta)-4*Math.cos(theta)
// Add loops along the old straight textile panels. Interpolate all four
// skin weights by bone name and retain the incoming corrective channels.
function legLoops(source,side){
 const g=new BufferGeometry()
 const spans=[],steps=40,attrs=source.attributes
 const heights=Array.from({length:47},(_,i)=>attrs.position.getY(i*steps))
 const intervals=Math.ceil((heights[0]-heights[46])/.0069)
 let row=0
 for(let j=0;j<intervals;j++){
   const y=heights[0]+(heights[46]-heights[0])*j/intervals
   while(row<45&&heights[row+1]>y)row++
   spans.push([row,(heights[row]-y)/(heights[row]-heights[row+1])])
 }
 spans.push([45,1])
 const count=spans.length*steps
 function resample(src){
   const size=src.itemSize,out=new BufferAttribute(new src.array.constructor(count*size),size,src.normalized)
   out.name=src.name
   for(let i=0;i<count;i++){
     const [r,t]=spans[Math.floor(i/steps)]
     const a=(r*steps+i%steps)*size
     for(let c=0;c<size;c++)out.array[i*size+c]=src.array[a+c]*(1-t)+src.array[a+steps*size+c]*t
   }
   return out
 }
 for(const [key,v] of Object.entries(attrs))g.setAttribute(key,resample(v))
 const {skinIndex:idx,skinWeight:wei}=g.attributes
 for(let i=0;i<count;i++){
   const [r,t]=spans[Math.floor(i/steps)],a=r*steps+i%steps
   const weights=new Map()
   for(const [j,amount] of [[a,1-t],[a+steps,t]])for(let k=0;k<4;k++){
     const bone=attrs.skinIndex.getComponent(j,k)
     const w=attrs.skinWeight.getComponent(j,k)*amount
     if(w>0)weights.set(bone,(weights.get(bone)||0)+w)
   }
   const pairs=[...weights.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4)
   let sum=0
   for(let k=3;k>=0;k--){
     idx.setComponent(i,k,pairs[k]?.[0]||0)
     const b=k?Math.round((pairs[k]?.[1]||0)*255):255-sum
     wei.array[4*i+k]=b;sum+=b
   }
 }
 const indices=[]
 for(let i=0;i<count-steps;i++){
   const j=i%steps===steps-1?i-steps+1:i+1
   if(side<0)indices.push(i,j,j+steps,i,j+steps,i+steps)
   else indices.push(i,j+steps,j,i,i+steps,j+steps)
 }
 g.setIndex(indices);g.morphTargetsRelative=true
 g.morphAttributes.position=source.morphAttributes.position.map(resample)
 g.morphAttributes.normal=source.morphAttributes.normal.map(resample)
 return g
}
export function bareLeg(source,side,inverse){
 const g=legLoops(source,side)
 g.name='Qinglan.03 / '+(side<0?'R':'L')+' • skin'
 const {position:p,normal:n,color:c,finish,drapeZone}=g.attributes
 for(let i=0;i<p.count;i++){
   const y=stationY(p.getY(i)*1000),theta=(i%40)*Math.PI/20-Math.PI
   const [x,,z]=surface(side,y,theta,-8*ramp(142,96,y))
   // The ribbed cuff follows the shin. Keep the skin inside that cuff
   // in the same frame, including when the heel is fully raised.
   if(y<181){
      g.attributes.skinIndex.setXYZW(i,side<0?10:18,0,0,0)
      g.attributes.skinWeight.setXYZW(i,1,0,0,0)
   }
   const f=Math.cos(theta),l=Math.sin(theta)
   const high=y+kneeLowering
   const along=high-627
   const patella=bell((along-2)/32)*ramp(.58,.96,f)
   const flex=bell((high-600)/18)*ramp(.53,.98,-f)
   const bone=2.18*bell((y-(l>0?139:149))/26)*Math.abs(l)**6
   const tendon=2.11*bell((y-222)/72)*ramp(.76,.99,-f)
   const ridge=1.4*bell((y-429)/125)*ramp(.81,.99,f)
   const inside=bell((along-24)/42)*ramp(.62,.98,-l)
   const fullness=1.5*inside-1.13*bell((along+19)/19)*ramp(.67,.99,Math.abs(l))
   p.setXYZ(i,(x+side*(bone+fullness)*l)*.001,y*.001,(z-tendon+patella*2.88+ridge*.72+flex*1.63)*.001)
   // The two patellar facets have unequal height and converge below the
   // cap. Their colour follows the skin as it folds into the leg.
   const shadow=bell((along+23-12*Math.abs(l+.03))/14)*ramp(.28,.8,f)
   const wall=bell((l+.44+.238*ramp(-24,31,along))/.144)*bell((along+1)/37)*ramp(.37,.75,f)
   const outerWall=bell((l-.37-.24*ramp(-22,22,along))/.225)*bell((along-2)/26)*ramp(.29,.67,f)
   const under=bell((along+14)/28)*ramp(.23,.94,-f)
   const top=ramp(-30,5,y-hemY(Math.abs(x),z))
   const band=side<0?bell((y-strapY(theta)+6)/15):ramp(-7,12,gaiterY(theta)-y)
   const stroke=bell((l+.37-.07*Math.sin(y*.018))/.165)*ramp(.54,.87,f)*
       (.52*bell((y-437)/62)+.56*bell((y-795)/49))
   const highlight=stroke+bell((l+.026)/.32)*ramp(.37,.95,f)*
       (.79*bell((y-863)/46)+.49*bell((y-458)/67)+.454*bell((along-8)/19))
   const outer=.097*Math.abs(l)**3+.054*Math.abs(f)**3*bell((y-176)/27)
   const pink=.103*flex+.065*under+.061*shadow+.144*wall+.108*outerWall+.193*band+.22*top+outer
   const inner=.085*ramp(.53,.99,-l)*ramp(658,897,y)
   c.setXYZ(i,1.052-.19*top-.39*inner+.083*highlight,
     .807-pink-.98*inner+.151*highlight,.747-pink*.92-.79*inner+.171*highlight)
   finish.setXYZW(i,0,0,0,0);drapeZone.setX(i,5)
 }
 g.computeVertexNormals()
 kneeShapes(g,side,inverse)
 return g
}
