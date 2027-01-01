import {TextureBank as EngineTextureBank} from '@arcforge2/gpu'

// Printed signs discard the canvas after upload. Accessing their image getter
// invokes the paint recipe again, so hit the resident cache before reading it.
export class TextureBank extends EngineTextureBank {
 get(map){
   if(!map)return this.fallback
   const entry=this.items.get(map.id??map)
   if(entry&&entry.version===map.version)return entry.view
   return super.get(map)
 }
}
