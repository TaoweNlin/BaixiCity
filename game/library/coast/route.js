// Shared survey of the waterfront loop. At the food plaza the blue band
// narrows, passing behind the cafe planters. The middle stays unobstructed.
export const west=-212.5,east=212.5
const ease=t=>t*t*(3-2*t)
const plaza=x=>x<=-3||x>=49?0:x<10?ease((x+3)/13):x<=37?1:ease((49-x)/12)
export const landings={start:-208.7,end:350.442}
export const step=(x,first,last)=>ease(Math.max(0,Math.min(1,(x-first)/(last-first))))
export function lane(x){
 const t=plaza(x),w=step(x,-169,-207)
 const bay=step(x,216,264),dock=step(x,288,landings.end)
 return {x,z:72.352-4.298*t+.517*w+3.018*bay+.494*dock,
    r:.92-.349*t-.335*w-.112*bay+.168*dock,kerb:.252-.196*t-.185*w-.112*bay-.065*dock}
}
export function course(a,b){
 if(a===b)throw new Error('A waterfront run requires distinct endpoints')
 const forward=[]
 const count=Math.ceil(Math.abs(b-a)/1.336)
 for(let i=0;i<=count;i++){
   const x=a+(b-a)*i/count,q=lane(x)
   if(i>0&&i<count&&x>=-3&&x<=49){
      forward.push([x,q.z])
   }else if(i===0||i===count||i%7===0)forward.push([x,q.z])
 }
 // Reverse through the same bend, without duplicating the turnaround.
 return [...forward,...forward.slice(1,-1).reverse()]
}
export const shopRow={x:[-38.25,-26.25,-14.25,14.25,26.25,38.25],z:37.1}
export const shelters={x:[-28.757,69.921,-115.86],z:75.492}
export const sodaSite={x:-12.834,z:75.744,yaw:Math.PI+.212}
export const wheelSite={x:134,z:102,yaw:-2.145}
export const runStart={x:-26.569,z:71.677,yaw:1.443}
