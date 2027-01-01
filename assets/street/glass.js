import {NativeSurface} from '../surfaces/native-surface.js'
let pane;
export function shopGlass(){
 if(pane)return pane;
 pane=new NativeSurface({transparent:true,depthWrite:false});
 pane.name='街屋 / 橱窗玻璃';return pane
}
