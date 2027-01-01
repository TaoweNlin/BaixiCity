// Public factories. A placement and its contacts always use the same local frame.
// Local metres, +Y up, +X across the storefront and +Z towards the pavement.
import {MeshStandardMaterial} from 'three'
import {Build,seeded} from './kit.js'
import {design,parcel} from './layout.js'
import {aperture,overlap} from './threshold.js'
import {assignBays} from './assortment.js'
import {frontage,retailContacts,wallContacts} from './frontage.js'
import {billboard,lightbox} from './fixtures.js'
import {dressWindow,displays} from './collections.js'
import {plush,juice,flowers,pastries} from './wares.js'
import {shelving,newReleases} from './editions.js'
import {bench,bollard,guardRail,streetlight,vending,bin,trafficLight} from './furniture.js'
import {treeGrill,hydrant,powerPole,fencePanel} from './utilities.js'
import {bikePost,buckets} from './sidewalk.js'

const defaultPalette=[0x245565,0xeac685,0xf5e4cd,0x784736]
const finite=(x,min,max,key)=>{
 if(!Number.isFinite(x)||x<min||x>max)throw RangeError(key+' out of range')
 return x
}
let clear
function ordinaryGlass(){
 // For a standalone scene without a project-specific window pass.
 return clear??=new MeshStandardMaterial({name:'Display glass',color:0xcce4f3,transparent:true,opacity:.13,
  roughness:.18,metalness:.17,depthWrite:false})
}
export function storefrontPlan({trade='books',name='Page',en=name,streetId,seed=1,palette=defaultPalette,
 width=9,entry=0,height=4.67,walkIn=false,awning='beam',copy=name,sub=en,glass,style={},elevation,levels=0,faceIndex=0}={}){
 finite(width,4.5,96,'width');finite(height,4.09,12,'height')
 finite(entry,1.111-width*.5,width*.5-1.111,'entry')
 if(!Number.isSafeInteger(faceIndex)||faceIndex<0||!Number.isSafeInteger(levels)||levels<0)
    throw RangeError('Invalid facade indices')
 if(!name||!en)throw Error('Missing name')
 // Only the first 4 m of the elevation are authored here. Attach walls and upper
 // floors to the matching local frame, or use parcel() with a surveyed footprint.
 const opts={walkIn,awning,copy,sub,spine:false,...style}
 if(opts.bay!=null)finite(opts.bay,1,12,'bay')
 if(opts.range&&(!Array.isArray(opts.range)||!opts.range.length||opts.range.some(k=>!displays.includes(k))))throw Error('Invalid window sequence')
 const variantKey=JSON.stringify([trade,en,palette,opts])
 const brand=design(trade,en,palette,{...opts,variantKey,glass:glass??ordinaryGlass()})
 const L=width*.5,cap=Math.min(.86,height*.117/(1-.117))
 const h={id:String(streetId??seed),name,outline:[[-L,0],[L,0],[L,-5],[-L,-5]],entry:[entry,0],y:0,h:height+cap,floors:1}
 const site=parcel(h,brand)
 // A single elevation may be reused away from its original parcel. Preserve
 // the sign position and merchandise pattern of the measured street edge.
 if(levels){
    site.levels=levels
    site.height=finite(elevation??(height+levels*3.4+cap),height+2.5,2048,'elevation')
    site.base=height
 }
 if(faceIndex){
    site.main.key=site.seed%128+faceIndex
    assignBays(site.main,brand)
 }
 if(site.main.width<1.45)throw RangeError('Insufficient width beside the door')
 return site
}

function shop(b,o,lod){
 const p=storefrontPlan(o),e=p.main
 frontage(b,p,e,lod)
 if(e.open){
    wallContacts(b,p,e)
    b.anchor('entrance',e.center,0,0,Math.PI,{width:2*(aperture(e)-overlap),clearance:2.714})
 }
 retailContacts(b,p,e)
}
function windowUnit(b,o,lod){
 const p=storefrontPlan(o),w=o.bayWidth??2.64,show=o.show??'stock'
 finite(w,1.8,5,'bayWidth')
 if(!displays.includes(show))throw Error('Unknown display '+show)
 dressWindow(b,p,{w,index:0,series:Math.abs(o.seed??1),show},lod)
}
const definitions=[
 ['storefront','architecture','trade name en width entry height walkIn awning palette style glass elevation levels faceIndex','Glazed shopfront with display cases, signs, sockets and awning',shop],
 ['window','retail','trade name palette show bayWidth seed','Window display or service counter',windowUnit],
 ['lightbox','retail','name trade palette frameWidth frameHeight centerY cut','Backlit poster and frame',(b,o,l)=>lightbox(b,storefrontPlan(o),0,o.centerY??1.3,0,o.frameWidth??1.05,o.frameHeight??1.72,l,o.cut)],
 ['menu','retail','trade name palette menuWidth style','Folding pavement board',(b,o,l)=>billboard(b,storefrontPlan(o),o.menuWidth,l)],
 ['shelf','retail','w height start wood seed reveal light','Shelves with procedural book spines and face-out editions',(b,o,l)=>shelving(b,{...o,lod:l})],
 ['bookTable','retail','seed','Two-sided new release table',(b,o,l)=>newReleases(b,o.seed??1,l)],
 ['plush','stock','tint scale','Stitched rabbit',(b,o)=>plush(b,o.tint??0xe5acb8,o.scale)],
 ['bottle','stock','tint scale','Lathed bottle, label and cap',(b,o)=>juice(b,o.tint,o.scale)],
 ['pastry','stock','trade index seed','Baked goods and desserts',(b,o,l)=>pastries(b,o.trade??'bakery',o.index??0,seeded(o.seed),l)],
 ['vase','stock','scale seed','Flower arrangement in a ceramic vase',(b,o,l)=>flowers(b,o.seed,l,o.scale)],
 ['flowerBox','street','seed tint','Wood planter with three vases',buckets],
 ['bench','street','shade interact title','Slatted bench with seat anchor',bench],
 ['bin','street','','Lidded refuse bin',bin],
 ['hydrant','street','body tag','Hydrant with couplings, retaining chains and plate',hydrant],
 ['bikeSign','street','','Bicycle parking sign',(b,o,l)=>bikePost(b,l)],
 ['bollard','street','stripe','Reflective bollard',bollard],
 ['guardRail','street','length paint','Cross-braced guard rail',guardRail],
 ['fence','street','length red full last','Scroll-work fence panel',fencePanel],
 ['treeGrill','street','','Tree pit grille',treeGrill],
 ['pole','street','length height terminal stepY tag','Pole with insulators and sagging wires',powerPole],
 ['signal','street','axis','Traffic and crossing lights',trafficLight],
 ['lamp','street','height color flag posters','Street lamp with actual light socket',(b,o)=>streetlight(b,o,o.posters)],
 ['vending','street','tint title posters','Drinks dispenser with interaction point',(b,o)=>vending(b,o,o.posters)]
]
const recipes=new Map(definitions.map(([id,,,,build])=>[id,build]))
export const streetCatalog=Object.freeze(definitions.map(([id,category,params,usage])=>Object.freeze({
 id,category,params:Object.freeze(params?params.split(' '):[]),usage
})))

export function placeStreetAsset(builder,id,options={}){
 const recipe=recipes.get(id)
 if(!recipe)throw Error('Unknown street asset '+id)
 const {x=0,y=0,z=0,yaw=0,lod=0,seed=1}=options
 if(![x,y,z,yaw].every(Number.isFinite)||!Number.isInteger(lod)||lod<0||lod>2||!Number.isSafeInteger(seed)||seed<0)
   throw RangeError('Invalid position, seed or detail level')
 const b=x||y||z||yaw?builder.at(x,y,z,yaw):builder
 recipe(b,options,lod)
 return builder
}

export function createStreetAsset(id,options={}){
 return placeStreetAsset(new Build(),id,options).finish({name:options.label??id})
}

export function createStreetGroup(items,{name='Street',lod=0}={}){
 const b=new Build()
 for(const {id,...options} of items)placeStreetAsset(b,id,{lod,...options})
 return b.finish({name})
}
