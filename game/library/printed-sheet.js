import {CanvasTexture} from 'three'

// For deterministic static artwork, WebGPU snapshots on upload,
// so a later CPU reader can request an identical redraw instead of keeping
// both backing stores. No texture size, pixel data or mip format changes.
export function printedSheet(paint){
 let sheet=paint()
 const texture=new CanvasTexture(sheet)
 Object.defineProperty(texture.source,'data',{
    configurable:true,enumerable:true,
    get(){return sheet??=paint()},
    set(value){sheet=value}
 })
 texture.dropPrint=()=>{
    if(!sheet)return 0
    const size=sheet.width*sheet.height*4
    sheet=null
    return size
 }
 return texture
}
