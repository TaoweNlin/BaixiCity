import './imprint.js'
// A tenant can opt into the local graphic identity. The shared
// storefront builder receives palette values, never a game dependency.
import {design as theme} from '../../../assets/street/layout.js'
import {identities} from '../../library/marque.js'
export {uses,parcel} from '../../../assets/street/layout.js'
export function design(trade,en,palette,flags={}){
 const co=identities[flags.emblem]
 if(!co)return theme(trade,en,palette,flags)
 const {ink,face,foil,tone}=co
 return theme(trade,en,palette,{signet:{ink,face,foil,tone},...flags})
}
