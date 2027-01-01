// Use exactly the same fit, colour bands and serials as the city studio.
// The first thousand are all in the startup workshop. No new asset loader,
// no private body construction and no mutation of the public wardrobe.
const listings=[
  // serial, build, face, hair, top, bottom, hair dye, eye dye, skin swatch
  [731,3,2,1,0,3,0x8c393d,0xfa8a3d,1],
  [828,0,6,2,0,0,0x293552,0x5094aa,3],
  [865,2,1,4,2,3,0x5f546d,0xff6d62,2],
  [738,3,2,1,2,1,0x744642,0x5ca8cb,10],
  [744,0,1,0,0,0,0x47485d,0xe8af63,4],
  [694,4,6,1,0,1,0xb46a44,0xfb6747,4],
  [633,0,7,3,2,3,0x34344f,0xff8270,8],
  [802,4,2,2,0,0,0x868e9d,0xfa5849,5],
  [729,4,1,1,0,3,0x503c52,0xca8956,1],
  [819,3,6,4,0,1,0xf5eed5,0xf94f55,3],
  [796,3,1,4,2,0,0x46374d,0x3fa6b6,2],
  [933,2,2,2,2,3,0xbb555e,0x7a9ab6,1],
  [920,4,6,3,0,0,0xf3efe7,0xff4831,10],
  [587,4,1,0,2,3,0xc45358,0xfca844,2],
  [608,3,2,0,0,0,0x414961,0x4f9dc2,3],
  [684,4,2,4,0,1,0x863549,0xfd9c3a,5],
  [723,3,1,4,0,3,0x81869a,0xe89a4e,1]
]
const formation=[
 'u0w0n0','u0w0n1','u0w0n2','u0w1n0','u0w1n1',
 'u1w0n0','u1w0n1','u1w0n2','u1w0n3','u1w1n0','u1w1n1','u1w1n2',
 'u2w0n0','u2w0n1','u2w0n2','u2w1n0','u2w1n1'
]
export function outfit(actor){
 const boss=actor.rank==='boss',heavy=actor.rank==='elite'
 const n=formation.indexOf(actor.id)
 const k=Number.isInteger(actor.id)?Math.abs(actor.id):0
 const variant=boss?12:n<0?heavy?[7,9,15][k%3]:[0,1,2,3,4,5,6,8,10,11,13,14,16][k%13]:n
 const [number,body,face,hair,coat,bottom,hue,iris,skin]=listings[variant]
 const colours={
   hair:hue,iris,skin,
   outer:boss?0x342e48:heavy?0x344261:variant%3===0?0x293454:0x293047,
   bottom:boss?0x212637:heavy?0x282e46:0x303853,
   accent:boss?0xc52e4f:heavy?0xed3648:0xd34853,
   metal:boss?0xffbf6c:0xc1ceda
 }
 const choice={body,face,hair,coat,bottom,glasses:0,colours}
 if(boss)choice.height=1940
 return {number,choice,lod:0}
}
export function roster(){
 return formation.map((id,k)=>outfit({id,rank:k===12?'boss':[7,9,15].includes(k)?'elite':'guard'}))
}
