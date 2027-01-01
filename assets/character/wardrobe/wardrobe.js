import {makeFestival} from './wardrobe-festival.js';
import {makeEcho} from './wardrobe-echo.js';
import {makeTide} from './wardrobe-tide.js';
import {makeLune} from './wardrobe-lune.js';
import {AzureOutfit} from './azure-outfit.js';

export const uniforms=[
 {id:'relay',name:'逐光先遣',note:'原版短风衣 · 竞速鞋',colors:['#ff7b26','#faf4ee','#ffb959']},
 {id:'tide',name:'潮汐机务',note:'偏襟工装 · 海浪侧帘',colors:['#ffb329','#206576','#e9c8a2'],create:makeTide},
 {id:'lune',name:'月汐礼装',note:'珠链薄纱 · 贝壳银靴',colors:['#98ebe7','#353861','#b7fff5'],create:makeLune},
 {id:'festival',name:'醒狮庆典',note:'醒狮肩饰 · 云锦铃结',colors:['#c61e28','#fff4e5','#f7bf58'],create:makeFestival},
 {id:'echo',name:'夜航电台',note:'唱片侧旗 · 荧光系带靴',colors:['#623386','#292435','#d8fc05'],create:makeEcho}
];
export const suitId=id=>uniforms.find(s=>s.id===id)?.id??'relay';

export class Wardrobe{
 constructor(rig){
   this.rig=rig;this.id='relay';this.pieces=null;
   this.outfit=new AzureOutfit(rig);
 }
 wear(requested){
   const id=suitId(requested);
   if(this.id===id)return false;
   if(id==='relay')this.clear();
   else{
     const suit=uniforms.find(s=>s.id===id);
     this.pieces=this.outfit.equip(id,suit.create(this.rig));
   }
   this.id=id;
   return true;
 }
 dispose(){
   this.outfit.dispose();this.pieces=null;
 }
 clear(){
   this.outfit.reset();this.pieces=null;this.id='relay';
 }
}
