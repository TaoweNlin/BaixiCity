// The CPU ribs and the filtered distant curtain sample the same metre grid.
// Structural bay, floor pitch, half-jamb, half-spandrel, frame, sill,
// opaque infill, glass tint, window transmission, service interval (storeys).
export const profiles=[
 [3.18,3.78,.029,.079,0x78949f,0xb8c4c6,0x687e8a,0x80c2e3,.93,15], // clear aluminium
 [3.52,3.74,.021,.173,0x313b45,0x8c9293,0x30414c,0x97afc6,.52,12], // smoked ribbon
 [2.72,3.86,.076,.061,0x304c55,0x669693,0x386165,0x77c4bf,.67,16], // recessed fins
 [2.41,3.56,.152,.174,0xa8937a,0xe0d8c6,0xe0c395,0x9dbece,.63,13], // limestone
 [2.88,3.26,.116,.148,0xbab4ac,0x9c9688,0xdfcfb2,0xa0b1bf,.51,16], // residential balconies
 [2.04,3.31,.173,.199,0x844938,0xd29a6e,0xbc6640,0x8eafc2,.42,13], // brick
 [3.63,3.94,.045,.118,0x76614a,0xc39864,0x916446,0xefbc83,.68,17], // bronze
 [2.47,3.71,.066,.128,0x29323a,0x5b737e,0x384152,0x8ca6b8,.43,11], // black steel
 [3.16,4.01,.029,.067,0x424753,0x9fa7aa,0x4e5154,0x99bbd0,.66,17], // shop
 [2.62,4.08,.078,.113,0xc6b898,0xe2d8be,0xd3bd9c,0xb5cede,.67,16], // colonnade
 [3.01,3.48,.027,.207,0x889097,0xe0e2e2,0xd5d4ce,0x7ca5c3,.49,13], // concrete band
 [2.79,3.58,.097,.142,0x48515b,0x797a74,0x6a5e58,0x89b0c1,.54,16], // corner offices
 [2.38,3.69,.155,.103,0xae785e,0xdfb586,0xc7835f,0xacc1c4,.54,11], // fluted sandstone
 [3.14,3.39,.054,.181,0x657971,0xd6d1ba,0x779990,0x80d3c0,.53,17], // green ceramic
 [3.49,3.53,.128,.178,0xb89e7b,0xc6bca5,0xd2b58d,0x93a5b6,.45,14], // hotel
 [2.83,4.13,.125,.046,0xc3c5be,0x737975,0xdfd8c7,0x8eacc2,.54,18], // vertical stone piers
 [3.42,3.86,.018,.111,0x367174,0x90b4b6,0x407475,0x57b8b2,.87,12], // sea-glass
 [2.64,3.27,.189,.141,0x9c5339,0xd59162,0xc5734d,0x9fafb3,.47,12], // terracotta slab
 [3.23,3.95,.032,.086,0x253346,0x495365,0x222d3c,0x6585ad,.35,15], // graphite
 [2.83,3.61,.038,.234,0x84745f,0xd6c4a1,0xcaa97c,0xafb2b3,.55,13], // travertine
 [4.09,4.16,.018,.052,0x86acbe,0xe2f1f2,0x85acbc,0x94d8ff,.965,19], // high-iron silver
 [3.46,3.98,.032,.062,0x23565f,0x88d4c6,0x338780,0x52d7b4,.94,16], // jade low-E
 [3.85,4.07,.017,.038,0xa79479,0xffdda1,0xc4a477,0xffce94,.91,14], // champagne
 [3.27,3.91,.037,.092,0xc1cad5,0xf1f5ef,0xc7d2df,0x75b9d4,.817,17], // glazed porcelain
 [3.89,3.85,.016,.081,0x293754,0xa3bce4,0x33496a,0x668aca,.947,18], // indigo frit
 [3.08,3.84,.054,.071,0x583f57,0xd4c4da,0x8b728d,0xceaecd,.745,13], // lilac filter
 [3.37,3.64,.061,.149,0xbbbda4,0xffebc6,0xe1d8b4,0x7dc9c4,.687,11], // pale travertine
 [4.21,4.09,.024,.042,0x35485a,0x7596ae,0x617483,0x84b0d3,.872,14], // dark stainless
 [3.98,3.22,.154,.183,0xf0dfc4,0xffefdc,0xe6d4b9,0x759cb3,.48,14], // 28 chalk residential
 [3.52,3.19,.212,.191,0xb26a53,0xffddb0,0xf2bd95,0x7aaeb6,.49,13], // 29 fired tile
 [2.79,3.51,.192,.191,0x613c36,0xebc59a,0xb45a42,0x7f9fa9,.44,12], // 30 brick loft
 [2.67,3.94,.239,.114,0xe4c49b,0xfff0cd,0xe4be87,0x91a6bf,.55,16], // 31 fluted limestone
 [3.75,4.14,.197,.177,0xe0e5df,0xf6f8ed,0xe6e7e2,0x79a8bc,.56,18], // 32 civic stone
 [4.27,4.11,.119,.243,0x417476,0x9dd2c7,0x5a9c9e,0x6093a1,.52,14], // 33 patinated zinc
 [3.42,3.66,.219,.157,0x834e3b,0xf8c789,0xc07452,0x87a4a9,.49,12], // 34 hotel screens
 [3.76,3.41,.108,.164,0xe6eeed,0xffedd1,0xf7f6ee,0x7cc3c1,.55,14], // 35 recessed loggia
 [3.33,3.29,.189,.188,0x6e908c,0xe4f2e2,0xb0d1c0,0x719cb6,.46,14], // 36 mint render
 [4.52,4.32,.144,.268,0x405466,0xe5b467,0x7e99a6,0x6688a5,.52,15], // 37 industrial panels
 [4.38,3.96,.076,.254,0x546d85,0xe6edf1,0xa3b9cf,0x77a5c9,.54,13], // 38 ribbon office
 [3.21,3.45,.173,.164,0x807463,0xf4dfbb,0xe2d6b4,0x83a6af,.53,15] // 39 warm stone hotel
]

// Local building stock. Entries are weighted by the use of the envelope.
// The plot shares a subset of its ward palette with the adjoining streets.
const commercial=[
 [0,7,15,18], [1,2,15,16], [0,1,2,16], [0,10,13,16],
 [6,7,12,19], [3,10,13,19], [1,6,7,18], [3,6,10,12],
 [0,10,15,18], [2,3,6,12], [0,7,13,16], [1,6,10,19],
 [1,2,6,15], [0,6,12,16], [0,1,2,13], [6,7,11,18]
]
const housing=[
 [3,4,14,10], [3,5,14,19], [4,10,13,19], [3,4,10,13],
 [5,12,14,17], [3,4,5,12], [3,10,11,14], [5,12,17,19],
 [4,10,11,13], [3,4,5,17], [4,10,13,19], [3,4,10,14],
 [3,5,11,17], [4,10,12,17], [4,10,13,14], [3,4,11,14]
]
const specialist={
  pier:[3,12,15,15], court:[4,14,17,19], rib:[2,6,7,15],
  lozenge:[0,1,16,18], arch:[0,2,16,18], brace:[1,2,7,18],
  interlock:[1,6,10,11], notch:[0,7,13,18], flare:[0,6,15,16],
  stripe:[1,10,13,19], terrace:[3,4,10,19], stack:[0,1,2,7],
  fluted:[2,6,7,15], lantern:[0,6,16,18]
}
export function profileFor(q,m){
 if(!q)return m===3?8:m===2?4:1
 const k=q.seed>>>0
 if(m===3)return (k&3)?8:9
 if(q.style==='spire')return 2
 if(q.skinCode!==undefined&&(m===1||m===2&&q.stock!=='glass'))return q.skinCode
 if(q.name)return m===2?[3,4,5,10,11,4,3,10][k&7]:[0,6,2,7,1,0,6,2][k%8]
 const row=(m===2?housing:commercial)[q.ward&15]
 const kind=specialist[q.elevation]
 if(kind&&((k>>>12)&7)<5)return kind[(k>>>7)&3]
 if(((k>>>13)&7)<6)return row[(k>>>4)&3]
 return (m===2?[3,4,10,14,5,11,12,17]:[0,1,2,6,7,10,15,18])[k&7]
}

// Generate the GPU tables from the same metre-based data as window reveals.
// A shared uniform table avoids allocating dynamically indexed private
// arrays in every fragment, even when additional building types are used.
const rgb=v=>[16,8,0].map(s=>{
   const u=(v>>>s&255)/255
   return u<.04045?u/12.92:((u+.055)/1.055)**2.4
})
export function curtainData(){
 const arrays=[
    p=>[p[2],p[3],p[8],p[9]],p=>[p[0],p[1],0,0],
    p=>[...rgb(p[6]),1],p=>[...rgb(p[7]),1],
    p=>[...rgb(p[4]),1],p=>[...rgb(p[5]),1]
 ]
 return new Float32Array(arrays.flatMap(row=>profiles.flatMap(row)))
}
