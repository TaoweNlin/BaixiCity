// Authoring envelopes in metres, centred horizontally. +Z faces the street.
const item=(name,w,d,h)=>Object.freeze({name,w,d,h})
export const streetSpecs=Object.freeze({
 signal:item('行人信号与横臂路牌',5.68,1.54,5.38),
 bus:item('海风线公交站',6.76,2.65,3.22),
 taxi:item('出租车候车岛',4.8,2.72,3.36),
 kiosk:item('街角报刊亭',4.32,2.93,3.25),
 cafe:item('露天茶座',5.24,3.23,2.87),
 locker:item('社区快递柜',4.93,1.83,2.71),
 charger:item('停车缴费与充电岛',5.31,2.63,2.96),
 works:item('临时施工围挡',5.76,2.23,1.85),
 guard:item('社区安保岗亭',4.38,2.71,3.25),
 cycles:item('自行车停放点',5.41,2.42,2.23),
 utility:item('市政配电与管线',4.34,1.98,2.19),
 planter:item('花坛长椅',5.43,2.19,1.53)
})
