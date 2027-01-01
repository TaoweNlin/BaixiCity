import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

// Atlas images and photographed catalogue views are UI-only. Nothing in the
// world/streaming code needs to know that the menu exists.
export function packBlueHour(){
 const root=fileURLToPath(new URL('../',import.meta.url))
 const folder=path.join(root,'art','blue-hour')
 const target=path.join(root,'game','client','hour','prints.bin')
 const parts=[],index={}
 let size=0
 for(const filename of fs.readdirSync(folder).filter(x=>x.endsWith('.webp')).sort()){
    const id=filename.slice(0,-5)
    if(!/^[a-z][a-zA-Z0-9]*$/.test(id)||/^(old|v1|radar|route|hud)/i.test(id))throw Error('Unapproved menu art '+filename)
    const bytes=fs.readFileSync(path.join(folder,filename))
    if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Expected a WebP '+filename)
    index[id]=[size,bytes.length]
    size+=bytes.length
    parts.push(bytes)
 }
 for(const id of ['hero','noon','dockKit','taskKit','deskKit','current','relay','parcel','frames','scooterMain','scooterRear','coupeMain','coupeRear','zhuxiMain','zhuxiRear','zhuxiAir','relayDay','relayBack','tideDay','tideBack','luneDay','luneBack','festivalDay','festivalBack','echoDay','echoBack','day','night','wheel','tower','fair','sail','chart','jet','ride']){
    if(!index[id])throw Error('Missing menu print '+id)
 }
 const header=Buffer.from(JSON.stringify(index))
 const len=Buffer.alloc(4)
 len.writeUInt32LE(header.length)
 const packed=Buffer.concat([len,header,...parts])
 if(!fs.existsSync(target)||!fs.readFileSync(target).equals(packed))fs.writeFileSync(target,packed)
 return {artwork:parts.length,bytes:packed.length}
}
