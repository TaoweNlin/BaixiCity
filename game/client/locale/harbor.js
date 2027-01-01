// Translate the visible operation layer. Identifiers, weapon IDs, journals,
// the original voice track and the lettering on the port stay untouched.
const labels=new Map(`
沉锚|Deadweight
六管电磁转炮|Six-barrel railgun
鼓式供弹|Drum magazine
移动电台|Radio pack
轻装突击|Light kit
Shift + 空格|Shift + Space
自由移动|Free
旧港行动|Harbor
断潮|Breakwater
突击手|Rifle
断潮突击手|Rifleman
海燕 / QL–08|Petrel / QL–08
断潮的常规步枪队。短点射后常借装卸车掩护，交替守住货场和闸门。|Breakwater rifle teams fire short bursts, then move between forklifts to guard the yard and gates.
掩护射击|Covering fire
瞄准持枪的手臂打断点射，趁他们重新架枪时换个角度。|Hit the gun arm to interrupt a burst. Change angles before they can line up another shot.
精英|Elite
女精英|Elite
破阵卫士|Breacher
烬潮 / QL–09|Ember / QL–09
驻守转运仓的装甲卫队，使用单眼瞄镜和分体护甲。受损的甲片会单独脱落。|Warehouse guards wear a monocular sight and segmented armor. Individual plates break away under fire.
胸甲与两侧肩甲|Chest and shoulder plates
用烬潮集中打碎一块甲片，继续攻击暴露部位。从背后绕近也能避开胸甲。|Use Ember to break one plate and focus on the exposed spot. Flanking bypasses the chest plate.
首领|Boss
锚王|Anchor
沉锚 / 六管电磁转炮|Deadweight / Six-barrel railgun
断潮的港区指挥官。封闭头盔连接背部供能仓，重伤时会让转炮进入过载状态。|The port commander’s helmet links to a power pack on his back. As his health drops he overcharges the gun.
电磁炮与迫击弹|Railgun and mortar
红色光束锁定时找掩体，红圈出现时迅速离开。用雪脊命中蓄能的炮口，一发就能打断。|Take cover when the red beam locks on. Dodge out of the red circle. One hit from Ridge on the charging muzzle stops the shot.
压制手|Gunner
支援压制手|Gunner
海燕 / 鼓式供弹|Petrel / Drum magazine
橙黄色供弹箱是持续火力的来源。压制手会先架枪，朝暴露的位置扫射，随后低头换带。|The gunner braces for sustained bursts, then ducks to reload. Look for the orange feed box.
供弹箱|Feed box
等对方换带再向前转移。打坏供弹箱会迫使她改用短点射。靠近油桶时也可以引爆燃料。|Move up during a reload. Break the feed box to force shorter bursts, or ignite a nearby fuel drum.
通信兵|Radio
通讯兵|Radio
海燕 / 移动电台|Petrel / Mobile radio
在冷柜侧巡查的联络员。抬手按耳时，她正把前线情况报告给一号闸的后备队。|She patrols the cold stores. When she touches her earpiece, she is calling the reserves at Gate 1.
电台|Radio
在发报完成前击碎电台或切断冷柜中继。失联后巡逻队会延迟抵达，从冷链侧进入。|Shoot the radio or cut the relay before the call completes. The patrol arrives late from the cold stores if contact is lost.
侧翼兵|Flanker
海燕 / 轻装突击|Petrel / Light kit
趁正面火力吸引注意力，绕向掩体没有防护的一侧。轻装和短停冲刺是他们的优势。|While the squad draws fire, light infantry sprint between cover and close in on the open side.
快速绕行|Flanking sprint
留意左右脚步，命中腿部可以打断包抄。近距离遇袭，朝空旷一侧闪避并切出夜泊。|Listen for footsteps on either side. A leg hit can stop a flanker. Up close, dodge into the open and switch to Dusk.
架设|Bracing
压制|Suppress
换带|Reloading
呼援|Calling
翻越|Vault
闪避|Dodge
滑入掩体|Slide in
断讯|Offline
失能|Disabled
后侧换防|Rear guard
冷链侧巡逻队|Cold store patrol
增援接近|Reserves inbound
敌台呼援 击毁电台|Call in progress • Hit the radio
通讯中断|Link severed
增援延后|Reserves delayed
呼援打断|Call interrupted
电台仍在|Radio active
左侧断讯 中路爆破|Left relay • Center fuel
右侧吊机|Right crane
护甲|Armor
破甲|Break
击倒|Down
暴击|Crit
打断|Interrupt
减速|Slow
失准|Stagger
转炮|Rotor
击碎|Broken
装备装载失败，请重新进入|Kit failed to load. Re-enter the port.
进度已保存|Saved
恢复生命和补给|Health and kit restored
接近标记位置|Reach the marker
现场补给|Supply cache
急救针 +1|Medkit +1
沿青色标线推进|Follow the cyan line
十字处可补充护盾与急救针|Cross markers restore shields and meds
呼叫已送达|Call completed
一号闸增援逼近|Reserves near Gate 1
联络中断|Contact lost
巡逻队将从冷链侧排查|Patrol coming from cold stores
闸门换防|Changing guards
注意两侧来敌|Watch both flanks
失去联络|Signal lost
警卫改道巡查|Guards rerouting
最后的护卫正从吊机区逼近|Guards moving in from the cranes
强袭|Assault
封锁|Siege
突破外港防线|Breach the quay
穿过一号闸门|Cross Gate 1
夺回转运仓|Retake the depot
接入调度终端|Access dispatch
穿过二号闸门|Cross Gate 2
击败锚王和他的卫队|Defeat Anchor’s squad
取回汐鹭号航行记录|Recover the log
外港装卸区|Quayside
封锁转运仓|Warehouse
汐鹭号泊位|Egret berth
贴靠或离开掩体|Take or leave cover
沿墙移动|Move along wall
右键|RMB
探身瞄准|Peek and aim
射击或盲射|Fire or blind fire
换肩，高墙长按换边|Shoulder / Hold to cross
绕角 / 转移 / 交互|Corner / Transfer / Use
急救|Heal
移动脱离|Break away
切换武器|Switch weapon
翻越矮障碍|Vault low cover
向移动方向闪避|Dodge in motion
冲刺滑入|Sprint slide
按住左键|Hold LMB
移向近墙端盲射|Blind fire at edge
/ 外港行动 19.6|/ OUTER HARBOR   19.6
汐鹭号发出求救后失联。突破外港，夺回航行记录。|The Egret has gone silent. Recover her log at Berth 7.
左侧切断中继 / 中路引爆燃料 / 右侧启动吊机|Left relay　 /　 Center fuel　 /　 Right crane
行动配装|Loadout
替换位置|Slot
主武器|Primary
副武器|Secondary
近身补枪|Sidearm
备弹无限 · 空匣自动换弹|Infinite reserve · Auto reload
难度|Threat
部署行动|Deploy
继续检查点|Resume
部署后鼠标直接转向 · Esc 暂停并释放鼠标|Mouse to look　 ·　 Esc to pause and release the pointer
拖动旋转模型，滚轮缩放|Drag to rotate and scroll to zoom
返回配装 Esc|Loadout   Esc
全身 / 近景|Zoom
动作训练 F9|Motion   F9
掩体练习 F7|Cover   F7
敌情档案 I|Intel   I
训练场 F3|Range   F3
自由漫游 Esc|City   Esc
继续战斗|Resume
从检查点重试|Retry checkpoint
再战一次|Replay
重选装备|Loadout
生命|HP
高压火力 · 更精准|Heavier fire
标准强敌 · 分段存档|Checkpoints
准备中…|Preparing…
重新开始|Restart
B–07 / 完成报告 DEBRIEF|B–07　 /　 DEBRIEF
B–07 / 行动暂停 PAUSED|B–07　 /　 PAUSED
B–07 / 失去联络 SIGNAL LOST|B–07　 /　 SIGNAL LOST
B–07 / 正在部署 DEPLOYING|B–07　 /　 DEPLOYING
掩体练习|Cover drills
航线已恢复|Route restored
青岚倒地|Qinglan down
前往泊位|To the quay
原始记录已交还港务台。汐鹭号重新接入航道，船员全部平安。|Port Control has the original log. The Egret is back on course and her crew is safe.
装备和小队正在就位。|Preparing equipment and squad.
用时|Time
头部命中|Headshots
命中率|Accuracy
战斗评分|Score
F7 切换练习点 · F8 动作检查 · 不影响剧情存档|F7 Next station　 ·　 F8 Motion check　 ·　 Practice only
无倒地奖励|No-down bonus
个人最佳|New record
检查点|Checkpoint
本次会话有效|Session only
转入侧翼压制|Flanking fire
电磁炮过载|Railgun overload
先完成武器操作|Finish handling your weapon first
中继已断开|Relay off
敌军失去联络|Enemy radio down
吊机已启动|Crane online
黄线通往侧翼|Follow yellow to the flank
货柜已升起|Container lifted
可从吊架下通行|Move under the crane
护盾|Shield
掩体|Cover
交互|Use
航行记录|Ship log
调度终端|Dispatch
闸门|Gate
断开中继|Cut relay
升起货柜|Lift cargo
阻断敌军呼援|Block reinforcements
打开侧翼通道|Open flank
传输航行记录|Send ship log
贴靠中|Taking cover
停止转移|Stop
绕过墙角|Turning corner
取消换边|Cancel
手动移动|Manual
松开换肩|Release to switch
改用 A D 移动|Use A D to move
按住换边 途中再按可取消|Hold to cross · Tap to stop
按住移向左端|Hold to move left
按住移向右端|Hold to move right
移向掩体边缘|To edge
换回射击侧|Return to firing side
长按换边|Hold to cross
移向墙端|Reach the edge
右键 侧探|RMB Peek
按住|Hold
向左移步|Step left
向右移步|Step right
右键 探身 左键 盲射|RMB Peek · LMB Blind fire
起身瞄准|Rise to aim
向右探身|Peek right
向左探身|Peek left
左键 盲射|LMB Blind fire
左键 盲射 长按 Q 换边|LMB Blind fire · Hold Q to cross
空格 贴靠|Space Cover
传输记录|Sending log
读取调度日志|Reading dispatch log
任务完成|Complete
就绪|Ready
围猎|Hunt
过载|Overload
转炮短路|Gun disabled
集中火力|Focus fire
电磁炮锁定|Railgun locked
打断或隐蔽|Interrupt or hide
迫击预警|Mortar!
按住 Shift 冲出红圈|Sprint clear of the circle
迫击弹来袭|Incoming mortar
避开红圈|Clear the circle
再命中一次|One more hit
治疗中|Healing
护盾破裂|Shield down
护盾充能|Charging
倒地|Down
低位掩护|Crouched
侧身掩护|In cover
冷柜侧有人绕行|Cold store flank
留意左侧木箱|Check left crates
蓝箱侧有人推进|Near blue cargo
留意右侧通道|Watch right
重装压制手|Gunner
破阵侧翼兵|Flanker
面向掩体，靠近后按空格|Face cover and press Space nearby
先收枪，再转移|Lower your weapon first
附近没有可抵达的掩体|No cover in reach
落位处有人|Occupied
路线受阻，停止转移|Route blocked
掩体失效|Cover lost
头部|Head
手臂|Arm
腿部|Leg
躯干|Torso
生命值已满|Full health
急救针已用完|No medkits
燃料桶爆炸|Fuel blast
锚王的迫击弹|Anchor’s mortar
锚王的电磁炮|Anchor’s railgun
交叉火力|Crossfire
呼援中断|Call interrupted
电台仍在工作|Radio active
压制中止|Suppression ended
趁机转移|Move now
供弹箱损毁|Feed destroyed
压制手改用短点射|Gunner firing bursts
电台损毁|Radio destroyed
敌方失联|Enemy cut off
呼援失效|Call failed
蓄能中断|Charge interrupted
爆燃|Blast
卫队|Guard
女卫队|Guard
遥织|Yaozhi
右肩甲|Right plate
左肩甲|Left plate
胸甲|Chest plate
移动压制|Mobile
横移跟枪压住侧翼，远处改用短点射|Track while strafing. Burst at range.
精准三连|Burst
停步等敌人露头，打完三发就收身|Stop and wait. Duck after each burst.
重型破甲|AP
靠掩体稳住后坐，短点射拆甲和设备|Brace behind cover. Use bursts to break plates and gear.
远程中断|Long
停稳瞄准蓄能转炮，近身及时切枪|Stop to aim at charging rotors. Switch up close.
贴墙补枪|Close
近身快速切出，瞄准无甲部位补枪|Draw quickly up close and hit an exposed spot.
重练|Retry
换场|Move
环视|Look
下一练习点|Next drill
动作检查|Motion check
贴靠|Cover
落位|Settle
收步|Brake
高位戒备|High guard
单膝蹲靠|Kneel
上探|Peek
左侧探身|Left lean
右侧探身|Right lean
盲射|Blind fire
收枪|Lower
转移|Transfer
脱离|Exit
绕角|Corner
靠近墙端|Move to edge
转回射界|Turn back
此侧封闭|No exit
路线受阻|Blocked
枪身受阻|Gun blocked
视线受阻|View blocked
目标过近|Too close
距离较远|Too far
对侧封闭|Far side closed
路线有人|Path occupied
移向右端|Move right
移向左端|Move left
长按到右端|Hold right
长按到左端|Hold left
再按取消|Tap to stop
途中可取消|Tap to cancel
墙体遮挡|Wall
射界受阻|No shot
右绕|Go right
左绕|Go left
滑入|Slide
蹲靠|Crouch
动作检查 / COVER|Cover test
可开火|Clear
等待就绪|Preparing
受阻|Blocked
待命|Idle
未激活|Inactive
接触面|Surface
当前动作|Pose
墙端距离|Edge
切向速度|Speed
探出进度|Peek
射界|Shot
距离较远，请用 A D 沿墙移动|Too far. Use A D to move.
对侧射界封闭|Far side blocked
沿墙路线受阻|Wall blocked
沿墙路线有人|Path occupied
掩体已改变，停止换边|Cover changed. Stopping.
矮墙|Low wall
起身瞄准 · 贴边侧探|Rise to aim or peek from the edge
高墙|High wall
轻按换肩 · 长按换边|Tap to switch shoulders or hold to cross
联排木箱|Crates
绕角 · 破坏与转移|Practice corners, breaks and transfers
旧港行动 / 运动训练|Harbor　 /　 Motion practice
双脚承重|Balanced
拖动环视 · 滚轮缩放|Drag to orbit · Scroll to zoom
左转|Left
右转|Right
下蹲|Crouch
单膝|Kneel
持枪|Equip
伸手|Reach
受力|Impact
换侧|Swap
复位|Reset
举枪|Raise
装配中|Loading
装配失败|Failed
双手握持|Gripping
松手缓冲|Release
接近握点|Reaching
收回|Retract
失去平衡，点复位|Off balance • Reset
左膝承重|Left knee
右膝承重|Right knee
左膝换步|Left step
右膝换步|Right step
跨步恢复|Recover
受力调整|Bracing
举枪稳定|Steady aim
持枪负重|Carrying
右手够取|Right reach
左手够取|Left reach
左脚支撑|Left foot
右脚支撑|Right foot
降低重心|Crouch
F3 重练|F3 Reset
F4 换场|F4 Move
按|Press
断潮 / 敌情档案|Breakwater / Intel
继续|Resume
空格|Space
靶心|Bullseyes
F7 切换练习点|F7 Next drill
F8 动作检查|F8 Check
不影响剧情存档|Practice only
行动积分|Points
暂停|Pause
贴边侧探|Edge peek
破坏与转移|Break and transfer
轻按换肩|Tap to switch
左侧断讯|Left relay
中路爆破|Center fuel
切换练习点|Next drill
外港行动 19.6|OUTER HARBOR　19.6
糟了，护甲碎了！|My armor is gone!
好，你盯着信号，我来开路！|Keep an eye on the signal. I’ll clear the way!
果然是你。锚王，这次你跑不了了！|I knew it was you. Nowhere to run this time, Anchor!
哼，想把录音带出去？你试试看。|You think you can get that recording out of here? Try me.
我怎么可能……输给你！|How could I… lose to you?
唔！|Oof!
你找死！|You’re dead!
呃！|Ugh!
那你就来试试！|Come and try!
她在那儿！|There she is!
散开，找掩护！|Spread out! Get to cover!
她绕过来了！快，压住她！|She’s flanking! Pin her down!
压住她，别让她露头！|Keep her pinned down!
啧！炮管卡住了！|My gun’s jammed!
该死！|Damn it!
迫击弹！快跑！|Mortar! Run!
快闪开！|Move!
炮弹！快躲！|Incoming! Get clear!
等一下，航线被人改过！快去船尾，原始记录还在那儿。|Wait, someone changed the route! Get to the stern. The original log is still there.
侧面！|On the flank!
压住她！|Suppress her!
我去包抄！|I’ll flank!
这边我来！你去抄她后路！|I’ve got this side! Get behind her!
撑不住了……|I can’t hold…
啊！呃……|Ah… ugh…
呃啊！|Aaagh!
哼！|Hmph!
她要换弹了，快上！|She’s reloading! Push!
青岚？青岚！回答我！|Qinglan? Qinglan! Talk to me!
护甲碎了！|Armor broken!
别让她露头！|Keep her down!
掩护我！|Cover me!
唔……|Oof…
咳！|Gah!
掩护我！我绕过去！|Cover me! I’m going around!
她在换弹！|She’s reloading!
快！跟上！|Come on! Keep up!
糟了！|No!
队长！|Captain!
呃……|Ugh…
不……|No…
啊！|Ah!
嘶！|Ow!
可恶！|Damn!
换弹！帮我盯着点！|Reloading! Watch my back!
人呢？看好两边！|Where is she? Watch both sides!
就是现在，跟我上！|Now! With me!
拦住她！别让她进仓库！|Stop her! Keep her out of the warehouse!
闸门开了！去仓库，找那台调度终端。|Gate’s open! Find the dispatch terminal in the warehouse.
她没子弹了！|She’s out of ammo!
跟我上！|With me!
啊——！|Aaaah!
我……撑不住了！|I… can’t hold on!
呃……咳！|Ugh… gah!
快撤……|Fall back…
呃啊！嘶……|Ah! Ow…
嘶……还能打。|That stings… I can still fight.
收到了！航线恢复正常，船上的人都平安。干得漂亮，青岚。|Got it! The route’s back online and the crew is safe. Nice work, Qinglan!
给我把她围起来！|Surround her!
好啊……那就一起沉下去吧！|Fine… then we’ll all go down together!
别想躲！|You can’t hide!
接招！|Take this!
呼……搞定。让我看看，他们动了什么手脚。|Whew. That’s done. Let’s see what they changed.
青岚，船尾的记录仪还亮着！|Qinglan! The recorder at the stern is still on!
小心！货柜后面还有人！|Watch out! More behind those containers!
青岚，七号泊位还有人！刚才的求救信号，就是从那儿发出来的。|Qinglan, someone’s still at Berth 7! That’s where the distress call came from.
`.trim().split('\n').map(row=>row.split('|')))
export function harborFormat(s,tr){
 const literal=labels.get(s)
 if(literal)return literal
 let m
 if(s.startsWith('◆ '))return '◆ '+tr(s.slice(2))
 if(s.startsWith('当前目标 '))return 'Objective   '+tr(s.substring(5))
 if((m=/^来自(.+)的伤害使你倒地。退回本段入口，重新寻找掩护。$/.exec(s)))return 'Downed by '+tr(m[1])+'. Retry from the checkpoint and find new cover.'
 if((m=/^(.+)击碎$/.exec(s)))return tr(m[1])+' broken'
 if((m=/^左 (\d+)% \/ 右 (\d+)%$/.exec(s)))return 'L '+m[1]+'%   /   R '+m[2]+'%'
 if((m=/^(\S+) (双手握持|松手缓冲|接近握点|收回) (偏差 )?([\d.]+) (mm|kg)$/.exec(s)))return tr(m[1])+'   '+tr(m[2])+'   '+(m[3]?'Gap ':'')+m[4]+' '+m[5]
 if((m=/^(\d+(?:\.\d+)?) (秒|米|连击)$/.exec(s)))return m[1]+({秒:' s',米:' m',连击:' streak'}[m[2]])
 if((m=/^(命中|靶心|转移|护甲|护盾|生命|电台|供弹箱|检查点|行动积分|断潮 \/ 敌情档案|移向右端|移向左端|长按到右端|长按到左端|距离较远|对侧封闭|路线受阻|路线有人) (.+)$/.exec(s)))return tr(m[1])+' '+tr(m[2])
 if(s.endsWith(' ↵'))return tr(s.slice(0,-2))+' ↵'

}
