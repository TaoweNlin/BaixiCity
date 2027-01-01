import drawing from '../estuary/drawing.json' with {type:'json'}
import {crown,beacon,ridge,peak} from '../metro/region.js'

// Lighting is evaluated in linear HDR. Channel gains are relative to the
// existing sun, sky, ground and photometric light response. Lows / highs are
// applied after metering, before the display LUT. W = saturation / contrast.
const profile=(direct,sky,ground,local,lows,highs)=>
 new Float32Array([direct,...sky,...ground,...local,...lows,...highs,1])
function palette(day,night){
 // Let the golden-hour sky supply most of the warmth. Keep the change in
 // artificial light response as shops open and night-market lanterns turn on.
 const gold=day.map((x,i)=>1+((x-1)*.69+(night[i]-1)*.31)*(i>=7&&i<10?1:.65))
 return {day,gold,night}
}
export const palettes={
 bookshop:palette(
  profile(.932,[1.114,1.084,.984],[1.236,1.173,1.053],[1.121,1.144,1.169],
    [1.103,1.047,.968,1.036],[1.043,1.009,.945,.947]),
  profile(.892,[1.152,1.065,.949],[1.235,1.157,1.074],[1.031,1.071,1.117],
    [1.113,1.046,.977,.986],[1.029,1.017,.958,.956])),
 market:palette(
  profile(.993,[1.039,1.006,1.022],[1.119,1.048,1.033],[1.055,1.024,1.008],
    [1.034,1.006,1.038,1.039],[1.043,1.016,.997,1.02]),
  profile(.954,[1.058,.981,1.101],[1.181,1.063,1.089],[1.127,1.046,1.072],
    [1.029,.984,1.095,1.091],[1.069,1.004,.953,1.041])),
 xinghua:palette(
  profile(1.029,[1.032,1.019,1.026],[1.148,1.058,1.054],[1.067,1.021,1.006],
    [1.029,1.009,1.054,1.054],[1.063,1.017,.968,1.031]),
  profile(.986,[1.063,1.027,1.066],[1.136,1.056,1.072],[1.089,1.047,1.018],
    [1.038,1.017,1.068,1.048],[1.054,1.016,.971,1.018])),
 inlet:palette(
  profile(1.028,[.983,1.081,1.109],[.986,1.105,1.124],[1.01,1.012,1.041],
    [.949,1.054,1.079,1.043],[1.035,1.027,.983,1.034]),
  profile(1.029,[.943,1.077,1.096],[.927,1.073,1.118],[1.066,1.058,1.052],
    [.962,1.047,1.067,1.052],[1.035,1.017,.984,1.028])),
 coast:palette(
  profile(1.035,[.978,1.073,1.089],[.993,1.111,1.176],[1.013,1.038,1.037],
    [.944,1.052,1.066,1.043],[1.039,1.024,.986,1.036]),
  profile(1.061,[.962,1.078,1.129],[.956,1.123,1.178],[1.047,1.051,1.073],
    [.95,1.049,1.089,1.055],[1.016,1.029,1.021,1.024])),
 forest:palette(
  profile(.965,[.966,1.044,.989],[.989,1.112,.945],[1.053,1.021,.993],
    [.953,1.052,1.031,1.038],[1.052,1.037,.947,.975]),
  profile(1.058,[.999,1.102,1.063],[1.036,1.147,1.079],[1.063,1.022,.982],
    [.981,1.073,1.048,.981],[1.038,1.044,.971,.94])),
 cbd:palette(
  profile(1.011,[.971,1.037,1.107],[.953,1.012,1.113],[1.014,1.019,1.034],
    [.945,1.008,1.091,.978],[1.029,1.014,1.032,1.063]),
  profile(1.023,[.992,1.012,1.149],[.984,1.069,1.144],[1.049,1.082,1.114],
    [.975,1.013,1.109,1.058],[1.029,1.019,1.037,1.048])),
 harbour:palette(
  profile(1.037,[1.026,1.025,1.039],[1.129,1.093,.977],[1.068,1.027,.987],
    [.971,1.032,1.038,.989],[1.081,1.028,.936,1.052]),
  profile(.987,[.953,1.026,1.093],[1.105,1.087,1.028],[1.097,1.073,1.019],
    [.952,1.035,1.053,1.043],[1.069,1.029,.942,1.031]))
}
const book=drawing.houses.find(h=>h.id==='DY050')
const main=drawing.ways.find(r=>r.id==='R034').points
const xs=book.outline.map(p=>p[0]),zs=book.outline.map(p=>p[1])
// Clip the shop box to its three splayed walls. Ignore the short corner
// fillets inside the feather. Both thresholds remain on the surveyed walls.
export const bevels=[]
for(const [i,[x,z]] of book.outline.entries()){
 const [a,b]=book.outline.at(i-1),dx=x-a,dz=z-b,len=Math.hypot(dx,dz)
 if(!dx||!dz||len<2)continue
 const s=Math.sign((book.x-x)*dz-(book.z-z)*dx)/len
 bevels.push([s*dz,-s*dx,s*(dx*z-dz*x),0])
}

// Fine volumes take priority. The remaining contribution passes smoothly to
// the next hit, with neutral city lighting as the final layer. Heights are
// absolute, accounting for the 26 m plateau and the east and west ridges.
const box=(id,x0,z0,x1,z1,edge,top,fade,base=-2)=>({id,x0,z0,x1,z1,edge,top,fade,base})
const hillside=(p,w,d)=>box('forest',p.x-w,p.z-d,p.x+w,p.z+d,258,p.y+25,p.y+139)
export const volumes=[
 box('bookshop',Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),.97,book.y+3.81,book.y+4.39,book.y-.08),
 box('market',367,-105.16,433,-67.31,9,9,27),
 box('xinghua',main[0][0],-89,main.at(-1)[0],-14,22,12,48),
 box('inlet',148,-102,266,89,29,13,67),
 box('coast',1110,-128,1286,84,54,19,85),
 box('coast',-1151,29,1225,432,46,18,117),
 box('coast',beacon.x-682,beacon.z-271,beacon.x+591,beacon.z+543,176,23,164),
 box('harbour',582,-267,1082,78,73,32,134),
 box('forest',-838,-1186,78,-574,126,61,158),
 hillside(ridge,641,806),hillside(peak,691,663),
 box('cbd',crown.x-598,-1706,crown.x+834,-543,207,146,crown.y+115),
 box('cbd',-405,-285,145,8,86,58,214)
]
