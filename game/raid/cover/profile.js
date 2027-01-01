// All cover motion runs on the simulation clock. Units: metres, radians,
// seconds. Player dimensions, pose timing and input policy are independent.
export const stanceProfile=Object.freeze({
 body:.314,clearance:.332,walkIn:4.05,
 low:{offset:.553,rest:.405,run:1.86,brake:14.8,accel:13.65,reach:.044,blend:.293},
 high:{offset:.476,rest:.392,run:2.44,brake:16.7,accel:15.6,reach:.037,blend:.246},
 exit:.243,reverse:.309,
 approach:6.15,dash:6.72,corner:2.13,traverse:2.89,
 // Measured to the end of the wall, independent of where each stance stops.
 quickEdge:.625,holdEdge:1.015,commit:.142,leadIn:.315,
 // Longer rails require a second tier of deliberate input and never
 // exceed the normal cover-to-cover transfer range.
 shortRail:3.62,shoulderHold:.32,longHold:.5,exchange:.284,peekTop:.308,peekSide:.252,blind:.221,blindTop:.293,withdraw:.248,lowerTop:.312,
 blindInset:.121,catchTime:.136,transferRange:13.8,portTolerance:.028,
 lookLimit:1.302,downLimit:.752,upLimit:.893
})
export const suit=c=>c.low?stanceProfile.low:stanceProfile.high
export const sideOf=x=>x<0?-1:1
export const moveToward=(x,t,max)=>x+Math.max(-max,Math.min(max,t-x))
export const groundDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const timeCurve=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)}
export const stopSpeed=(gap,brake,dt)=>Math.max(0,Math.sqrt(brake*(2*Math.max(0,gap)+brake*dt*dt))-brake*dt)
