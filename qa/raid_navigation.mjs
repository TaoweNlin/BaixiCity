import {strict as check} from 'node:assert'
import {makeArena,makeWalkGrid,makeNavigator} from '../game/raid/core/arena.js'
import {makeQuay} from '../game/raid/quay/index.js'
const deck=makeQuay(),arena=makeArena({},deck.solids,{west:696,east:818,north:86,south:118,y:.32})
const {W,H,open,rebuild,xs,zs}=makeWalkGrid(arena),nav=makeNavigator(arena)
const legacy=new Uint8Array(W*H)
const reference=()=>{for(let i=0;i<W*H;i++)legacy[i]=+arena.clear(xs[i%W],zs[Math.floor(i/W)],.406)}
let tests=0,t1=[],t2=[]
function compare(){
 arena.sync(true)
 const start=performance.now();rebuild()
 const then=performance.now();reference()
 const end=performance.now()
 t1.push(then-start);t2.push(end-then)
 check.deepEqual(open,legacy)
 tests+=W*H
 nav.bake()
}
compare()
for(let i=0;i<2;i++){
 deck.gate(i,true)
 for(let k=0;k<8;k++){deck.tick(.14,k*.14);compare()}
}
for(const s of deck.solids.filter(o=>o.breakable||o.hp).slice(0,8)){s.active=false;compare()}
deck.reset();compare()
for(const b of deck.solids.slice(4,17)){b.active=false;compare()}
const median=a=>+a.sort((a,b)=>a-b)[a.length>>1].toFixed(3)
console.log({grid:[W,H],tests,changes:t1.length,originalMs:median(t2),localMs:median(t1),diff:0})
deck.dispose()
