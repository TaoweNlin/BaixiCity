import {P,H,S,PI,T,bar,nameplate,banner,pierSet,lamp,surface} from './common.js'

// A low urban plate-girder bridge. Keep the silhouette open at eye
// height, with the structural depth and transverse beams under the deck.
export function iron(b,n,seed){
 for(const d of S){
  pierSet(b,'iron',n,31.319*d,6.914)
  if(!n){
   for(const x of [-6.914,6.914]){
    const q=b.at(x,0,31.319*d)
    for(const end of S){
     q.box(0,-2.313,end*1.413,.912,1.233,.158,P.ink,'rubber')
     q.box(0,-2.163,end*1.501,.897,.146,.031,P.brass,'lit')
    }
   }
  }
 }
 for(const s of S){
  const a=s>0?H:-H
  b.box(9.827*s,-.769,0,.324,.909,100,n===2?P.evergreen:0xbee6df,surface('patina',n))
  b.box(9.712*s,-1.221,0,.774,.158,100,P.evergreen,'paint')
  b.box(9.717*s,-.437,0,.827,.142,100,P.jade,'paint')
  b.box(6.762*s,-.847,0,.424,.867,100,P.old,'paint')
  b.box(6.766*s,-1.271,0,.876,.106,100,P.evergreen,'paint')
  if(n===2)continue
  for(const z of [-41.117,-13.962,13.962,41.117])lamp(b,s*9.499,z,'iron',n)
  for(const z of [-33.86,33.86])banner(b,s,z,seed)
  nameplate(b,'iron',9.873*s,.588,0,-a,1.712)
  b.box(10.071*s,.998,0,.201,.081,99.987,P.jade,'paint')
  b.box(10.107*s,.719,0,.158,.044,99.988,P.mint,'paint')
  b.box(9.843*s,-.113,0,.317,.187,99.99,P.old,'paint')
  for(let j=-8;j<=8;j++){
   const z=j*5.867
   b.box(10.017*s,-.823,z,.119,.803,.151,P.jade,'paint')
   if(n)continue
   b.box(s*10.097,-.811,z,.059,.637,.625,P.evergreen,'paint')
   for(const h of [-1.043,-.671])for(const k of S)b.box(10.134*s,h,z+.231*k,.054,.074,.069,P.joint,'metal')
  }
  if(n)continue
  for(let i=-7;i<=7;i++){
   const z=6.22*i
   if(Math.abs(i)%3===1){
    // Recessed rectangular lantern, lit by its own warm lens.
    const q=b.at(s*9.807,0,z)
    q.box(0,.52,0,.279,1.04,.396,P.evergreen,'paint')
    q.box(0,1.055,0,.31,.223,.441,P.graphite,'paint')
    q.box(0,1.356,0,.211,.447,.32,P.glow,'neon')
    q.box(0,1.637,0,.344,.133,.473,P.joint,'metal')
    for(const d of S)for(const e of S)q.box(.109*d,1.356,.162*e,.024,.456,.031,P.old,'paint')
   }
  }
  // Inscribed steel channels, junction plates, conduit and drain runs.
  b.box(s*3.001,-.527,0,5.871,.063,99.984,P.steel,'metal')
  for(let j=0;j<3;j++){
   const x=s*(.861+1.748*j)
   b.box(x,-.576,0,.037,.058,99.998,P.joint,'metal')
  }
  for(const z of [-19.61,19.61]){
   const q=b.at(s*10.086,-.684,z,s>0?H:-H)
   q.box(0,0,0,1.246,.689,.054,P.old,'paint')
   q.box(0,0,.054,.718,.179,.037,P.glow,'lit')
   for(const k of S)q.box(k*.484,0,.059,.124,.464,.035,P.mint,'paint')
  }
  b.box(s*6.079,-.609,0,.213,.157,99.985,P.evergreen,'paint')
  b.rod(8.42*s,-.632,0,.108,99.953,P.joint,'metal',H)
 }
 for(let i=-10;i<=10;i++){
  const z=4.813*i
  b.box(0,-.874,z,19.609,.594,.179,P.evergreen,'paint')
  b.box(0,-1.172,z,19.737,.103,.426,P.old,'paint')
  if(!n)for(const s of S){
   bar(b,[6.76*s,-1.112,z],[9.557*s,-.557,z],.128,P.jade)
   b.box(s*3.241,-.631,z+.108,5.865,.184,.073,P.joint,'metal')
   b.box(s*8.397,-.759,z-.319,.426,.117,.158,P.joint,'metal')
  }
 }
}
