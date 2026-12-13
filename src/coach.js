let en=false,fast=false,preview=false,marks=[],focusMode=true
try{en=localStorage.cubeLang=='en';fast=localStorage.cubeFast=='1'}catch{}
const tr=(cn,eng)=>en?eng:cn
function switchLang(){
 try{localStorage.cubeLang=en?'zh':'en';location.reload()}catch{location.hash=en?'zh':'en';location.reload()}
}
if(typeof location!='undefined'&&['#zh','#en'].includes(location.hash))en=location.hash=='#en'
function changeMode(value){
 if(value==fast)return
 let current=plan[index]?.s||done
 fast=value
 try{localStorage.cubeFast=fast?'1':'0'}catch{}
 load(current,example)
}
function lesson(){
 let a=plan[index],end=index+1,start=index
 if(a&&!fast){
 while(start&&plan[start-1].target==a.target)start--
 while(end<plan.length&&plan[end].target==a.target)end++
 }
 return {start,end,after:plan[end]?.s||done}
}
function highlights(s){
 let a=plan[index]
 if(!a||fast||!focusMode)return []
 let ids=a.stage<3?[a.target]:stages[a.stage][2]
 let pos=locate(s)
 return ids.flatMap(i=>groups[pos[i]])
}
function peek(){
 if(anim)stop()
 preview=!preview
 $('peek').textContent=preview?tr('回到当前状态','Back to current state'):tr('看本组结果','Preview result')
 $('status').textContent=preview?tr('本组目标 · 未前进','Goal preview · no progress saved'):tr('当前状态','Current state')
 draw()
}
function coach(a){
 $('learn').className=fast?'':'primary';$('quick').className=fast?'primary':''
 $('lesson').hidden=!a||fast
 $('path').hidden=fast
 $('path').style.display=fast?'none':'grid'
 $('peek').textContent=tr('看本组结果','Preview result')
 $('focusBtn').textContent=focusMode?tr('显示全部颜色','Full color'):tr('高亮目标','Highlight target')
 $('queue').style.flexWrap='wrap'
 if(!a)return
 if(fast){
 $('level').textContent=tr('最佳性能 · 少步优先','Performance · fewer turns')
 $('goal').textContent=tr('快速还原','Quick solve')
 $('why').textContent=tr('同一面转 90° 或 180° 都计一步。当前路线经过搜索优化，不保证最短。','A quarter or half turn counts as one move. This search favors short solutions and may miss the optimum.')
 return
 }
 let {start,end,after}=lesson(),k=a.stage,ids=groups[a.target],pos=locate(a.s)[a.target]
 let label=ids.map(i=>names[faces.indexOf(done[i])]).join(en?' / ':'')
 let locationName=groups[pos].map(i=>localMove(done[i])).map(f=>(en?['top','right','front','bottom','left','back']:'顶右前底左后')[faces.indexOf(f)]).join(en?' · ':'')
 let title=k<3?tr('找'+label+(k==1?'角块':'棱块')+' · 现在在'+locationName,label+(k==1?' corner':' edge')+' · '+locationName):stages[k][0]
 const why=[
 tr('白色只决定一面。看另一种颜色，它决定这条棱属于十字的哪一臂。','White tells you which face. The second color tells you which arm of the cross.'),
 tr('三个颜色共同决定唯一的角位。观察侧层打开后，顶层怎样把角块带进这个位置，再合回侧层。','Three colors identify one corner slot. Watch a side open, the top move a corner into place, and the side close.'),
 tr('没有白色或黄色的棱属于中层。插入时会暂时移开一个白角，再把它带回原位。','An edge without white or yellow belongs in the middle. Inserting it temporarily displaces a white corner, then restores it.'),
 tr('只看四条黄棱。先让黄色都朝黄心那一面，侧面颜色可以稍后再对齐。','Watch the four yellow edges. Point their yellow stickers toward the yellow face. Side colors can wait.'),
 tr('只看四个黄角。转正角块和把它交换到正确的位置是两个任务，这一组先解决朝向。','Watch the yellow corners. Twisting a corner and swapping it into place are separate tasks. Start with orientation.'),
 tr('黄面全黄也可能没有还原。看侧面颜色，找出位置不对的角块和棱块。','A solid yellow face can hide misplaced pieces. Look at the side colors to spot corners and edges that need to swap.')
 ]
 let question=k<3?tr('它应该夹在哪些中心之间？','Which centers meet at its destination?'):tr('做完整组后，检查什么？','What should you check after this sequence?')
 let check=k<3?tr('让'+label+'各色分别贴近同色中心。整组结束时，每个贴纸都应与所在面的中心同色。','Find the meeting point of the '+label+' centers. Each sticker on this piece should match its center at the end.'):[null,null,null,tr('四条黄棱围成十字，前两层保持完整。','Four yellow edges form a cross. The first two layers are intact.'),tr('九格全黄，前两层仍完整。','All nine stickers are yellow. The first two layers are intact.'),tr('六面各自同色，尤其要检查背面。','All six faces are solid. Check the back too.')][k]
 $('piece').textContent=title
 $('reason').textContent=effect(a,pos,end);$('locateBtn').textContent=tr('看目标','Find target')
 $('why').textContent=why[k]
 $('ask').textContent=question
 $('answerText').textContent=check
 $('reveal').open=false
 $('count').textContent=tr('本组 ','Group move ')+(index-start+1)+' / '+(end-start)
 $('queue').innerHTML=plan.slice(start,end).map((x,j)=>'<b class="'+(j+start==index?'active':j+start<index?'past':'')+'">'+localMove(x.m)+'</b>').join('')
}
function findTarget(){
 if(anim)stop()
 let a=plan[index],s=preview?lesson().after:a.s
 let p=relative(a.stage<3?tiles[locate(s)[a.target]].p:norm[0],axes)
 yaw=-Math.atan2(p[0],p[2]);pitch=Math.atan2(p[1],Math.hypot(p[0],p[2]))
 focusMode=true
 $('focusBtn').textContent=tr('显示全部颜色','Full color')
 $('status').textContent=preview?tr('本组目标 · 观察视角','Goal · inspection view'):tr('观察视角 · 实物不动','Inspect · keep your grip')
 draw()
}
function effect(a,pos,end){
 let k=a.stage
 if(k<3){
 let next=moves[a.m][pos]
 let where=i=>groups[i].map(j=>localMove(done[j])).map(f=>(en?['top','right','front','bottom','left','back']:'顶右前底左后')[faces.indexOf(f)]).join(en?' / ':'')
 if(index+1==end)return tr('最后一转。检查目标块是否归位，之前拼好的部分也应恢复。','Last turn. Check this piece and the parts solved before this group.')
 if(next==pos)return tr('目标块这一步不动。观察哪些位置被移开，再看下一转如何利用空出的位置。','The target stays still. Watch which pieces move away and how the next turn uses that space.')
 if(next==a.target)return tr('目标块这一步会归位。继续观察之前移开的块如何回去。','This turn places the target. Watch how the displaced pieces return.')
 return tr('先猜它会去哪里，再看演示。下一站在','Predict where it lands, then play the move. Next position — ')+where(next)
 }
 if(k==5)return tr('先看侧面。当前有 ','Look along the sides. ')+stages[5][2].filter(i=>locate(a.s)[i]==i).length+tr(' / 8 个顶层块完全归位。中途可能暂时减少。',' / 8 last-layer pieces are solved. This can dip during a sequence.')
 return tr('数一数黄心面上的黄色','On the yellow face, count yellow ')+(k==3?tr('棱','edges'):tr('角','corners'))+' · '+stages[k][2].filter(i=>a.s[i]=='U').length+' / 4'
}
if(en&&typeof document.createTreeWalker=='function'){
 document.documentElement.lang='en'
 const labels={"CubeSense · 魔方私教": "CubeSense · Cube Coach", "●　本地运行": "● Offline", "入门指南　?": "Guide ?", "三阶魔方 · 跟练": "3×3 Cube Coach", "⛶　扫描我的魔方": "⛶ Scan my cube", "当前状态": "Current state", "⟲　复位视角": "⟲ Reset view", "拖动查看六面": "Drag to inspect", "翻面了？同步握法": "Sync grip", "▷　演示这一步": "▷ Play move", "1× 正常": "1× Normal", "← 上一步": "← Back", "拧好了，下一步 →": "Done, next →", "空格键确认 · 上一步仅回退屏幕，实物需自行拧回。": "Space confirms a move. Back only changes the screen. Undo the turn on your cube too.", "载入示例": "Load demo", "跟丢了？重新扫描 ↗": "Lost your place? Rescan ↗", "第一次玩魔方": "Your first solve", "关闭": "Close", "先找每面的中心块。两种颜色的小块叫棱块，三种颜色的叫角块。还原时，每一格都要和所在面的中心同色。": "Centers set the color of each face. Edges have two colors and corners have three. Each sticker should match its center.", "本版使用标准配色。黄心在上、绿心朝你时，右边是橙色，左边是红色，背面是蓝色，底面是白色。": "Standard scheme, yellow up and green toward you. Orange is right, red left, blue behind and white underneath.", "U 顶、D 底、L 左、R 右、F 前、B 后。每次只转最外一层。想象自己正对要转的面，单个字母表示顺时针转 90°，带 ' 表示逆时针，带 2 表示转半圈。": "U top, D bottom, L left, R right, F front, B back. Turn only the outer layer. Look directly at that face. A letter means 90° clockwise, a prime (′) reverses it and 2 means a half turn.", "不小心整颗翻转时，点“同步握法”，选择上面和朝向自己的中心色。演示会自动回到起点。确认后屏幕才前进一步。中途颜色暂时散开很正常，一组动作完成后再检查。": "Use Sync grip if you rotate the whole cube. Demos reset automatically. Confirm each move and check your work at the end of a group.", "如果拧错了某一层，再重新扫描六面。新状态通过检查后才会替换旧进度。摄像头仅在扫描时使用。": "Rescan after a wrong turn. A valid scan replaces the previous plan. The camera only runs during scanning.", "同步手里的朝向": "Sync your grip", "取消": "Cancel", "不用转回原位。只看中心块，选择你现在的握法。": "Choose centers to match your current grip.", "朝天的是哪种颜色？": "Which center faces up?", "朝向你的是哪种颜色？": "Which center faces you?", "恢复黄上绿前": "Yellow up, green front", "同步并继续": "Apply grip", "只改变视角和指令，保留当前步骤。如果拧错了某一层，请重新扫描。": "Your progress stays the same. Rescan if you turned a layer by mistake.", "再看一格就能缩小范围": "Check one sticker", "返回核对": "Back to review", "连续扫描 · 镜像预览": "Live scan · Mirror view", "任选一面填满白框，正对镜头停约 1 秒，看到 ✓ 再整颗翻面。哪条边朝上都行，请勿单独拧层。": "Show a full face and hold still. Rotate the whole cube after the check mark.", "等待摄像头": "Waiting for camera", "只在本机采样，不保存视频": "Local processing. No video saved.", "暂停与核对": "Pause and review", "暂停扫描": "Pause", "重拍此面": "Retake", "镜像九宫格 · 选色后点格子修改": "Mirror view · Pick a color to edit", "手动填色": "Manual entry", "重新校准": "Recalibrate", "六面已识别": "Six faces captured", "🟡 黄心朝上　🟢 绿心朝你": "🟡 Yellow up · 🟢 Green front", "请整颗翻到这个方向，保持各层不动。以后每拧完一步按空格即可。": "Turn the whole cube into this position. Press Space after each move.", "开始跟练": "Begin", "换个握法": "Change grip", "理解教学": "Learn", "最佳性能": "Performance", "English": "中文", "切换模式会从当前状态重新规划，保留已完成的操作。": "Changing mode replans from your confirmed state.", "看本组结果": "Preview result", "显示全部颜色": "Full color"}
 let walker=document.createTreeWalker(document.documentElement,4)
 while(walker.nextNode()){let node=walker.currentNode;if(Object.hasOwn(labels,node.data))node.data=labels[node.data]}
}
