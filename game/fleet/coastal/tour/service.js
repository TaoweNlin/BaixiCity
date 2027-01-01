import {K,tau,seq,both,arc,ice,ink,cream,safety,coral,turquoise} from './kit.js'
import {tourSpec} from './points.js'
const {lower}=tourSpec
const {metal,inlay,black,brass,teak,deckLamp,paint,graphite}=K

// A narrow self-service tea counter just beyond the forward seat blocks.
// Keep the projecting awning above 2.0 m and the centre gangway clear.
function kiosk(b,g){
 const X=-1.94,Z=6.19
 const p=(x,y,z)=>[X+x,lower+y,Z+z]
 const oak=0x96562c,sea=0x08615c
 b.box(...p(0,.112,0),1.412,.213,.578,ink)
 b.box(...p(0,.505,0),1.501,.747,.691,sea,b.rich?.036:0)
 b.box(...p(0,.911,-.021),1.608,.095,.794,teak,b.rich?.02:0)
 b.box(...p(0,.928,-.421),1.579,.028,.017,brass)
 b.box(...p(0,.751,-.348),1.455,.047,.018,brass)
 for(const s of both){
  b.post(...p(.718*s,.955,.259),.027,1.277,brass,7)
  b.box(...p(.746*s,.508,0),.024,.582,.594,teak)
 }
 b.box(...p(0,2.202,.118),1.616,.423,.38,ink,b.rich?.022:0)
 b.endSign('boatCabin',...p(0,2.211,-.08),1.524,.361,-1,true)
 b.endSign('boatBay',...p(0,2.211,.314),1.516,.349,1,true)
 b.box(...p(0,1.989,.092),1.474,.034,.146,deckLamp)
 if(!b.rich)return
 b.box(...p(0,.853,-.312),1.446,.031,.097,deckLamp)
 for(let j=-10;j<=10;j++){
  b.box(...p(.067*j,.43,-.348),.032,.501,.021,oak)
 }
 b.box(...p(0,.466,-.369),.774,.303,.034,sea,.008)
 b.endSign('boat',...p(0,.466,-.389),.712,.262,-1)
 b.rod(p(-.765,2.427,.131),p(.765,2.427,.131),.021,brass,8)
 // Kettles have a rolled rim, pressure cap, sight glass and black spout.
 for(const s of both){
  const x=.363+s*.154
  b.post(...p(x,.951,.094),.137,.089,black,13)
  b.post(...p(x,1.036,.094),.127,.316,s>0?inlay:paint,15)
  for(const y of [1.072,1.315])b.post(...p(x,y,.094),.131,.022,brass,14)
  b.post(...p(x,1.353,.094),.115,.033,ink,13)
  b.post(...p(x,1.382,.094),.043,.026,metal,11)
  b.box(...p(x+.066,1.188,-.013),.014,.207,.017,cream)
  b.box(...p(x,1.18,-.065),.059,.039,.101,black,.008)
  b.post(...p(x,1.124,-.104),.021,.068,inlay,8)
  b.box(...p(x,1.216,-.091),.025,.049,.018,coral)
  b.tube([p(x-.091,1.328,.111),p(x-.091,1.447,.111),p(x+.091,1.447,.111),p(x+.091,1.328,.111)],.013,black,6)
 }
 b.box(...p(.361,.963,-.138),.608,.021,.187,inlay)
 for(let j=0;j<13;j++)b.box(...p(.104+.043*j,.977,-.138),.019,.011,.144,graphite)
 for(const x of [-.071,.07]){
  const count=x<0?7:4
  b.rod(p(x,.961,-.274),p(x,1.061+.02*count,-.274),.036,cream,9,.048)
  for(let k=0;k<count;k++)b.post(...p(x,1.061+k*.02,-.274),.049,.007,ice,10)
  b.post(...p(x,1.019,-.274),.046,.032,sea,10)
  b.post(...p(x,1.061+count*.02,-.274),.038,.003,oak,9)
 }
 // Chilled cabinet: two shelves, clear curved door, each bottle capped.
 b.box(...p(-.397,1.245,.217),.576,.567,.081,ink)
 for(const x of [-.681,-.113])b.box(...p(x,1.245,.026),.044,.571,.471,sea)
 for(const y of [.985,1.251,1.531]){
  b.box(...p(-.397,y,.022),.579,.028,.487,ice)
  b.box(...p(-.397,y,-.216),.574,.027,.032,brass)
 }
 b.box(...p(-.397,1.604,.021),.624,.149,.462,coral,.017)
 b.endSign('soda',...p(-.397,1.602,-.216),.57,.125,-1,true)
 g.grid(seq(3,v=>seq(9,u=>p(-.667+.542*u,1.003+.507*v,-.211-.019*Math.sin(Math.PI*u)))),K.windscreen)
 for(let j=0;j<2;j++)for(let k=0;k<5;k++){
  const x=-.619+.111*k,y=1.003+j*.267
  b.post(...p(x,y,-.091),.043,.142,(k+j)%3===1?turquoise:safety,8)
  b.rod(p(x,y+.142,-.091),p(x,y+.173,-.091),.043,cream,8,.024)
  b.post(...p(x,y+.17,-.091),.024,.039,coral,8)
  b.post(...p(x,y+.051,-.091),.044,.054,ice,8)
 }
 b.post(...p(-.173,1.193,-.244),.01,.134,metal,7)
}

function safetyStation(b){
 const p=(x,y,z)=>[2.05+x,lower+y,6.39+z]
 b.box(...p(0,.385,0),1.396,.741,.417,ink,b.rich?.026:0)
 b.box(...p(0,.796,0),1.449,.114,.478,cream,b.rich?.019:0)
 b.box(...p(0,.658,-.218),1.347,.061,.027,safety)
 b.box(...p(-.279,.405,-.219),.736,.284,.043,paint)
 b.endSign('transit',...p(-.279,.402,-.249),.686,.236,-1)
 if(!b.rich)return
 for(const s of both){
  b.box(...p(s*.623,.746,-.236),.043,.097,.018,brass)
  b.box(...p(s*.482,.911,.11),.051,.164,.049,metal)
 }
 b.rod(p(-.492,.974,.106),p(.493,.974,.106),.027,brass,10)
 b.box(...p(.413,.386,-.211),.459,.426,.041,0x167060,.014)
 for(const s of both){
  b.box(...p(.412,.389,-.236),s>0?.245:.067,s>0?.067:.244,.015,ice)
 }
 // Retained extinguisher with pressure gauge and hose at the door end.
 const at=(x,y,z)=>p(x-.828,y,z)
 b.post(...at(0,.047,-.039),.103,.508,coral,13)
 b.rod(at(0,.554,-.039),at(0,.634,-.039),.102,coral,13,.035)
 b.post(...at(0,.634,-.039),.036,.049,metal,9)
 b.box(...at(.037,.694,-.041),.182,.026,.042,black,.006)
 b.box(...at(0,.392,-.141),.1,.161,.018,cream)
 for(let j=0;j<5;j++)b.box(...at(0,.432-.018*j,-.153),.073-j*.006,.004,.006,coral)
 b.rod(at(0,.653,-.142),at(0,.653,-.073),.034,brass,11)
 b.pin(at(0,.653,-.144),.027,ice,'z',-1,10)
 b.tube([at(-.024,.621,-.055),at(-.141,.644,-.063),at(-.169,.526,-.058),at(-.138,.169,-.041)],.012,black,6)
 arc(b,'y',at(0,.265,-.039),.106,.014,graphite,18,5)
 b.box(...at(0,.026,-.039),.273,.051,.274,metal)
}
export function cabinService(b,g){
 if(b.far)return
 kiosk(b,g)
 safetyStation(b)
}
