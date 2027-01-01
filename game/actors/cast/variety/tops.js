import {jackets} from '../jackets.js'
import {block,torsoPanels} from './tops/body.js'
import {arms} from './tops/arms.js'
import {outfit} from './tops/details.js'

// tones and maleTones are the two reference sRGB swatches. Each part
// records its own source swatch so the packed colours retain the folds.
export const topStyles=[
 {name:'城市夹克',female:'拼肩短夹克',male:'立领运动夹克',tones:[0xcc5159,0xffefdf],maleTones:[0x367e96,0x43435f]},
 {name:'短袖衬衫',female:'系带短袖衬衣',male:'双贴袋短袖衬衣',tones:[0xffefdc,0x983f52],maleTones:[0x93c5bb,0x284e59]},
 {name:'连帽卫衣',female:'短款插肩卫衣',male:'宽松套头卫衣',tones:[0x8066ab,0xffc26a],maleTones:[0xd57246,0x38435d]},
 {name:'学院开衫',female:'针织学院开衫',male:'领带翻领外套',tones:[0x448579,0xffeacc],maleTones:[0x394564,0xcb8c55]}
]
export function topVariant(kit,index=0){
 if(index===0)return jackets(kit)
 if(!Number.isInteger(index)||!topStyles[index])throw Error('Unknown top pattern '+index)
 const theme=topStyles[index]
 const d=block(kit,index,kit.F?theme.tones:theme.maleTones)
 torsoPanels(d)
 arms(d)
 outfit(d)
}
