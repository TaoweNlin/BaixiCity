import * as T from 'three'
import {seeded} from '../../../library/kit.js'
import {speciesName} from './source.js'
import {bakeCrown} from './shell.js'
import {restoreCrown} from './packet.js'
export {bakeCrownPacket} from './packet.js'

const assets=new Map()
function foliage(map){
 const alphaTest=.264
 const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest})
 // Colour and shadow passes sample the same atlas.
 m.name='枝梢 · 透射与散射'
 m.shadowSide=T.DoubleSide;m.envMapIntensity=.148
 m.userData.skipTide=true
 return m
}
export function cookCrown(kind='elm',variant=0){
 const id=speciesName(kind),key=id+'.'+(variant|0)
 if(assets.has(key))return assets.get(key)
 const asset=bakeCrown(id,variant|0)
 asset.material=foliage(asset.texture)
 assets.set(key,asset)
 return asset
}
export function installCrown(packet){
 const key=speciesName(packet.kind)+'.'+(packet.variant|0)
 if(assets.has(key))return assets.get(key)
 const asset=restoreCrown(packet)
 asset.material=foliage(asset.texture)
 assets.set(key,asset)
 return asset
}
export function drawCrown(b,{x=0,y=0,z=0,kind='elm',seed=0,variant,yaw,size=1,tint=0xffffff}={}){
 const key=variant??(kind==='weeping'?0:Math.abs(seed%4)|0)
 const turn=yaw??(kind==='weeping'?0:seeded(seed*589+128)()*Math.PI*2)
 const asset=cookCrown(kind,key)
 b.put(asset.geometry,x,y,z,size,size,size,tint,asset.material,0,turn)
 return asset
}
export function releaseCrowns(){
 for(const a of assets.values()){
    a.geometry.dispose();a.texture.dispose()
    a.material.dispose()
 }
 assets.clear()
}
