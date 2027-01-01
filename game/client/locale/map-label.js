// Return the closest free baseline for a label. Include icon tips and
// the rows of text above selected pins. The offsets are CSS pixels.
export function mapLabel(a,rx,ry,reserved,w,h,k){
 const radius=Math.min(112,Math.max(35,k*61))
 let best=null,cost=Infinity
 for(const dx of [0,radius*.34,-radius*.34,radius*.68,-radius*.68]){
   const x=a.x+dx
   if(x<rx||x>w-rx)continue
   const nearby=reserved.filter(o=>Math.abs(o.x-x)<rx+o.rx)
   const trial=[a.y]
   for(const o of nearby)trial.push(o.y-o.ry-ry-1,o.y+o.ry+ry+1)
   for(const y of trial){
     const d=Math.abs(y-a.y)+Math.abs(dx)*1.3
     if(y<ry||y>h-ry||d>=cost||d>radius||nearby.some(o=>Math.abs(y-o.y)<ry+o.ry))continue
     best={x,y,rx,ry};cost=d
     if(!cost)return best
   }
 }
 return best
}
