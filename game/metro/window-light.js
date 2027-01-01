import {noise} from './region.js'

// Linear radiance of the dominant fitting. Houses, hospitality, offices,
// harbour glass and the small number of coloured skyline landmarks.
export const fittings=[
 [1.93,.482,.088], [1.65,.738,.237], [1.51,.907,.544], [1.92,.624,.351],
 [1.73,.994,.353], [1.14,.994,.807], [.622,.911,1.236], [.271,.716,1.593],
 [.197,1.063,1.147], [.445,1.073,.832], [.684,.554,1.481], [1.339,.546,.746],
 [1.857,.349,.147], [.231,.445,1.714], [.258,.898,1.433], [1.602,.755,.487]
]
export const luminaireTable=type=>fittings.map(c=>type+'('+c.map(v=>v.toFixed(3)).join(',')+')').join(',')
const houses=[0,0,1,1,2,2,3,4,5,6,15]
const commerce=[1,2,4,5,6,7,8,15]
const office=[0,1,2,3,4,5,5,6,6,7,7,8,9,10,14]
const wards=[
 [4,4,6,7,13], [1,2,3,6,8], [0,2,6,8,14], [0,1,7,11,12],
 [1,2,3,5,9], [1,4,11,0,2], [7,13,10,4,15], [3,1,9,7,1],
 [0,2,2,7,5], [3,1,2,5,6], [1,4,12,8,7], [2,15,7,8,4],
 [0,1,3,6,10], [3,12,5,7,8], [7,1,3,8,14], [11,4,5,9,2]
]
const crests={spire:14,needle:12,portal:4,twins:4,keel:7,wings:12,shell:10,
  yacht:8,lantern:0,deco:4,sail:1,beacon:10,loom:14,twist:10,halo:3}
const bespoke={'云渡证券':7,'镜帆酒店':1,'新月大厦':12,'极昼集团':13,'飞虹双子':10,
 '天弧中心':3,'旋光中心':10,'日晷大厦':1,'海风之冠':8,'白浪国际':6,'星港迎宾馆':0,
 '恒曜金座':4,'融光大厦':1,'天汉电视塔':11,'镜帆星阁':7,'澄海塔':8,'天幕中心':14}
const pick=(list,r)=>list[Math.floor(r*list.length)]
// Do not derive a building's address from a paint swatch or the camera.
// 11 integral bits fit exactly in the existing fourth binary16 component.
export function windowAddress(q,x,z,mat){
 const k=q?.seed??0,ix=Math.round(8*(q?.x??x)),iz=Math.round(8*(q?.z??z))
 const r=noise(ix,iz,k^0x2f718ad7),f=noise(iz,ix,k^0x647485f)
 const residential=mat===2
 const collection=residential?houses:mat===3?commerce:office
 const local=wards[q?.ward]
 const type=q?.name&&mat===1?(bespoke[q.name]??crests[q.style]??[6,7,8,3,4,13,1,10][q.pal]):
    pick(local&&r<(residential?.147:mat===3?.215:.382)?local:collection,f)
 const key=Math.min(127,Math.floor(noise(ix,iz,k^0x6c8e9cf5)*128))
 return (1+16*key+type)/2048
}
