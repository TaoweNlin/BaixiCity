import {headFit,proportions} from '../art-direction.js'
import {Color} from 'three'
import {blend} from '../weave.js'
import {motions} from '../gait.js'
// Occupational dress codes and proportions are independent from the pose.
// Static variants are rented by a stable fit key. Gaze and tempo vary by seed.
const careers={
 commuter:{
  cloth:[0x243859,0x705475,0x31484c,0x455686,0x36334a,0x4b4556,0x204464,0x914944],
  trim:[0xcaa671,0xf9c278,0x86cdc4,0xe6c899,0xcc6d50,0xc7726a,0xebc477,0xf5b864],
  dark:[0x20304a,0x332e4c,0x242e43,0x2a2c4d],pace:'day'
 },
 clerk:{
  cloth:[0xf7ede6,0xffeed5,0xcee2e1,0xf3e7cf,0xf1e8df,0xe7d7ca,0xffead8,0xffeed9],
  trim:[0x24605d,0x176051,0x1d4460,0x5a4761,0x305471,0x2b6d66,0x274a51,0x936142],
  dark:[0x36324a,0x433853,0x303252,0x1e2944],pace:'day'
 },
 courier:{
  cloth:[0x248fc2,0x129684,0xefaa2c,0xfa7240,0xee6025,0x17a7a3,0xf07632,0xd74d36],
  trim:[0x77edcf,0xd3f980,0xfcf1d6,0xffef80,0xffdb79,0x73ffe0,0xffe882,0xfbda67],
  dark:[0x1b273f,0x182736,0x223551,0x1f2b49],pace:'rush'
 },
 passenger:{
  cloth:[0x89aabc,0x44a2a4,0xe9a735,0xe99255,0x6388a9,0x7c91c2,0x54a19a,0xc27080],
  trim:[0x84ede2,0xeaf3c5,0xfff3d6,0xffedb0,0x88f2db,0xffd586,0xa0edc3,0xffdc9f],
  dark:[0x304461,0x3b3853,0x3f445f,0x242943],pace:'carry'
 }
}
const melanin=[0xffdcc5,0xe3a27f,0xffd6bd,0xffe1c9,0xedb495,0xf5c4a6,0xcd8768,0xffd5c1]
const dye=[
 [0x1a2335,0x3b546f,0x446796],[0x482731,0x87484a,0xd68a68],[0x262139,0x454069,0x8c75af],
 [0x422d47,0x764168,0xbc6781],[0x211b2b,0x453142,0x785269],[0x562d22,0x914d2b,0xd28650],
 [0x202a39,0x30465a,0x6c869a],[0x482a25,0x995739,0xe3a76a]
]
const eyes=[
 [0x182335,0x397197,0x9ae2ef],[0x462125,0xcc7335,0xffdc7a],[0x271e39,0x7851a8,0xe1adef],
 [0x16323f,0x1d8879,0x8af5d0],[0x281e36,0x614873,0xf59bcc],[0x362037,0xb84d55,0xfca66c],
 [0x202038,0x4b669f,0xa1c8ed],[0x1c2731,0x357675,0xa1eed8]
]
const shapes=[
 // shoulder half-width, half hip spread, torso ease, sleeve ease, height
 [.193,.085,1.04,.979,1.012],[.177,.079,.977,.959,.922],
 [.208,.09,1.13,1.081,1.043],[.174,.078,.963,.961,.974],
 [.205,.089,1.097,1.082,.968],[.182,.081,1.028,1.002,.938],
 [.198,.086,1.083,1.051,1.023],[.175,.078,.956,.941,.949]
]
const choose=(a,k)=>a[((k%a.length)+a.length)%a.length]
export function residentProfile(role,seed,style){
 seed=Math.abs(seed|0)
 const kit=careers[role]||careers.commuter
 const key=(seed+(seed<16?0:6*(seed>>3)))&7,clerk=role==='clerk',courier=role==='courier',commuter=role==='commuter',passenger=role==='passenger'
 const id=key^(courier?1:0),feminine=Boolean(id&1)
 const [shoulder,hip,width,arm,scale]=shapes[id]
 const guid=key+(passenger?0:clerk?4:courier?3:0)
 const complexion=clerk?key===1?4:(key===6?2:guid):courier?key+7:key
 const runner=style==='jog'
 const trench=commuter&&!runner&&key===1
 const sailor=passenger&&!runner&&key===5
 const field=passenger&&!runner&&key===4
 const no=trench?[0x39212a,0x743d35,0xa86040]:sailor?[0x704843,0xc08249,0xfac979]:
    field?[0x202134,0x363446,0x61516b]:clerk&&key===1?[0x3a2028,0x734137,0xc57855]:
    clerk&&key===6?[0x2c2031,0x5c364d,0x9a5c67]:choose(dye,guid)
 const coat=trench?0xd9ab79:sailor?0x2a5681:field?0x347065:kit.cloth[key]
 const accent=trench?0xa02a32:sailor?0xffca61:field?0xedb447:kit.trim[key]
 const pants=trench?0x3e3441:sailor?0x273349:field?0x283846:kit.dark[key>>1]
 const skin=melanin[(complexion+8)%8]
 const bob=feminine&&!courier&&((commuter&&key===7)||(passenger&&key===5))
 const tied=feminine&&!bob&&(clerk||courier||key===1||key===5)
 const tint=(new Color(no[1])).lerp(new Color(no[2]),.074)
 return {role,seed,key,headScale:headFit(id),heads:proportions[id],trench,sailor,field,fit:role+'.'+key+(runner?'.fitness':''),id,runner,
  commuter:commuter&&!runner,clerk:clerk&&!runner,courier:courier&&!runner,passenger:passenger&&!runner,feminine,hip,shoulder,width,arm,scale,skin,
  hair:tint,tips:no[2],root:no[0],iris:eyes[(key+(clerk?0:passenger?1:courier?3:0))%8],
  shade:blend(coat,0x171a37,.68),coat,accent,pants,
  lip:feminine?0xbc5450:0x96504b,flush:blend(skin,0xf17b73,.518),
  bob,tied,short:!feminine,glasses:commuter&&!(key%4)||passenger&&key===1,
  cut:feminine?bob?'bob':tied?'ponytail':'wave':(key>>1)%2?'crop':'swept',
  style:motions[style]||motions[kit.pace]}
}
