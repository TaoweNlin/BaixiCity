// Each photo stop is an exact world-space lens and an editorial cut
// back to a clear section of the survey rail. The bay shares a clear
// corridor with its connection and can follow the continuous blend.
const compose=([title,[x,y,z],[X,Y,Z],fov,rail])=>({
  title,x,y,z,fov,rail,yaw:Math.atan2(X-x,Z-z),pitch:Math.atan2(y-Y,Math.hypot(X-x,Z-z))
})
export const views=[
 ['海湾全景',[-76,217,327],[-570,196,-35],58,10250],
 ['东港红砖楼',[4080,94,491],[3951,81,390],51,6770],
 ['水镜街公寓',[-1163,105,-582],[-1228,75,-636],43,11445],
 ['水镜天际线',[-947,175,-497],[-1728,161,-960],45,11320],
 ['云汐金融区',[1209,192,-369],[1716,270,-964],54,1665],
 ['镜帆钢构楼',[2721,171,-841],[2583,88,-1015],48,5575],
 ['西麓红瓦巷',[-2448,73,-991],[-2581,23,-1117],53,14370],
 ['水镜云廊',[-1014,185,-591],[-1788,131,-1003],41,11320]
].map(compose)

// These are still cameras in the playable city. Lighting, weather,
// boat traffic and sea state keep running while the camera is held.
export const seascapes=[
 ['塔影岛灯塔',[-117,27,170],[-52,4,235],54,10365],
 ['礁间浅滩',[-451,6.2,317],[-462,-.7,306.4],53,10620],
 ['双屿水道',[-61,8.5,394],[-486,4,280],64,10365],
 ['湾口追光',[-410,39,760],[166,-31,822],58,9830],
 ['摩天轮渡口',[264,4,164],[270,-.89,111],56,9520],
 ['离岸群岛',[461,253,176],[5,-15,413],57,9511]
].map(compose)
