const $=id=>document.getElementById(id),canvas=$('cube'),ctx=canvas.getContext('2d')
let plan=[],index=0,initial,example,slow=false,anim=0,yaw=-.57,pitch=.47,drag
function draw(t=0){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio
 canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d);ctx.translate(w/2,h/2)
 const s=preview?lesson().after:plan[index]?.s||done,m=plan[index]?.m||'U',axis=norm[faces.indexOf(m[0])],angle=t*(m[1]=="'"?1:m[1]=='2'?-2:-1)*Math.PI/2
 const view=v=>rotate(rotate(relative(v,axes),norm[0],yaw),norm[1],pitch),size=Math.min(w,h)/5.28
 let polys=[],lit=highlights(s)
 tiles.forEach(({p,n,r,u},i)=>{
 let active=dot(p,axis)==1,trans=v=>view(active?rotate(v,axis,angle):v)
 if(trans(n)[2]<.001)return
 let center=add(p,n,.5),z=trans(center)[2]
 function square(k,fill,rad){
 let pts=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>{let [x,y]=trans(add(add(center,r,k*a),u,k*b));return [x*size,-y*size]})
 ctx.beginPath()
 for(let j=0;j<4;j++){
 let a=pts[j],b=pts[(j+1)%4],c=pts[(j+2)%4]
 let mid=a.map((x,i)=>(x+b[i])/2)
 if(!j)ctx.moveTo(...mid)
 ctx.arcTo(...b,...c,rad*size)
 }
 ctx.closePath();ctx.fillStyle=fill;ctx.fill()
 }
 polys.push([z,()=>{square(.507,'#070b11',.065);square(.452,colors[faces.indexOf(s[i])],.09);ctx.fillStyle='rgba(0,5,18,'+(n[0]?.13:n[2]?.035:0)+')';ctx.fill();if(lit.length&&!lit.includes(i)&&i%9!=4){ctx.fillStyle='#080e19ad';ctx.fill()}}])
 })
 polys.sort((a,b)=>a[0]-b[0]).forEach(x=>x[1]())
}
function stop(){preview=false;$('peek').textContent=tr("看本组结果","Preview result");cancelAnimationFrame(anim);anim=0;$('status').textContent=tr('当前状态',"Current state");draw()}
function resetView(){yaw=-.57;pitch=.47;stop()}
canvas.onpointerdown=e=>{if(anim)stop();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
canvas.onpointermove=e=>{if(drag){yaw+=(e.clientX-drag[0])*.012;pitch=Math.max(-1.56,Math.min(1.56,pitch+(e.clientY-drag[1])*.012));drag=[e.clientX,e.clientY];draw()}}
canvas.onlostpointercapture=()=>drag=null
window.onresize=()=>draw()
function play(){
 resetView();let start=performance.now(),duration=(slow?1800:900)*(plan[index].m.endsWith('2')?1.4:1)
 $('status').textContent=tr('演示中 · 结束后复位',"Demo \u00b7 resets at the end")
 function frame(now){let t=Math.min(1,(now-start)/duration);draw((1-Math.cos(t*Math.PI))/2);if(now-start<duration+850)anim=requestAnimationFrame(frame);else stop()}
 anim=requestAnimationFrame(frame)
}
function render(){
 resetView()
 let a=plan[index],k=a?.stage??6,m=localMove(a?.m),f=faces.indexOf(m[0]),actual=faces.indexOf(a?.m?.[0]),rev=m[1]=="'",half=m[1]=='2'
 $('pose').innerHTML=spot(topColor)+tr('朝上　'," up \u00b7 ")+spot(frontColor)+tr('朝你'," facing you")
 $('mode').textContent=example?tr('示例魔方 · 可先试用演示和下一步',"Demo cube \u00b7 Try the animation and Next"):tr('我的魔方 · 按已确认的步骤显示',"My cube \u00b7 Follows your confirmed moves")
 $('scanBtn').textContent=example?tr('⛶　扫描我的魔方',"\u26f6 Scan my cube"):tr('⛶　重新扫描',"\u26f6 Rescan")
 $('level').textContent=a?tr('阶段 0',"Stage 0")+(k+1)+' / 06':tr('已完成',"Complete")
 $('count').textContent=a?tr('第 ',"Move ")+(index+1)+' / '+plan.length+tr(' 步'," moves"):tr('共 ',"Total ")+index+tr(' 步'," moves")
 $('bar').max=plan.length||1;$('bar').value=a?index:plan.length||1
 $('goal').textContent=a?stages[k][0]:tr('六面已还原',"Cube solved")
 $('why').textContent=a?stages[k][1]:tr('检查实物，每面都应该只有一种颜色。',"Check all six faces for a single color each.")
 $('letter').textContent=m||'✓';$('letter').style.color=colors[actual]||colors[2]
 $('turn').textContent=a?(en?['Top · ','Right · ','Front · ','Bottom · ','Left · ','Back · '][f]:'顶右前底左后'[f])+tr('面',"")+(half?tr('转半圈',"half turn"):rev?tr('逆时针',"counterclockwise"):tr('顺时针',"clockwise")):tr('完成！',"Solved!")
 let hints=[tr('顶层前排向左',"Top front row left"),tr('右层向上',"Right layer up"),tr('前面上排向右',"Front top row right"),tr('底层前排向右',"Bottom front row right"),tr('左层向下',"Left layer down"),tr('后面上排向左',"Back top row left")]
 let hint=hints[f]||''
 if(en&&rev)hint=['Top front row right','Right layer down','Front top row left','Bottom front row left','Left layer up','Back top row right'][f]
 else if(rev)hint=hint.replace(/[左右上下]$/,c=>'右左下上'['左右上下'.indexOf(c)])
 $('detail').textContent=a?names[actual]+tr('色中心 · '," center \u00b7 ")+(half?tr('任一方向 180°',"180\u00b0 either way"):hint+' 90°'):tr('可以再次扫描练习',"Scan again to practice")
 $('queue').innerHTML=plan.slice(index,index+7).map(x=>'<b>'+localMove(x.m)+'</b>').join('')
 $('path').innerHTML=stages.map(([title],i)=>'<div class="'+(i==k?'on':'')+'"><span>'+(i<k?'✓':'0'+(i+1))+'</span>'+title+'</div>').join('')
 $('prev').disabled=!index;$('play').disabled=$('speed').disabled=!a;$('next').textContent=a?tr('拧好了，下一步 →',"Done, next \u2192"):tr('再扫一次',"Scan again")
 $('queue').className=fast?'steps fast':'steps'
 coach(a)
 try{localStorage.cubeSense=JSON.stringify({initial,index,example,topColor,frontColor})}catch{}
}
function advance(delta){if(index==plan.length&&delta>0)return startScan();index=Math.max(0,index+delta);render()}
document.onkeydown=e=>{if(e.code=='Space'&&!document.querySelector('dialog[open]')&&!e.repeat){e.preventDefault();advance(1)}}
function load(s,ex=false,i=0){let normal=solve(s);plan=fast?quickPlan(s,normal):normal;initial=s;example=ex;index=Math.min(i,plan.length);render()}
function demo(){if(!example&&index<plan.length&&!confirm(tr('载入示例将替换当前进度。继续吗？',"Replace your current progress with the demo?")))return;load("R U F2 L D' B U2 F R2 U' L2".split(' ').reduce(apply,done),true)}
try{let a=JSON.parse(localStorage.cubeSense);grip(a.topColor,a.frontColor);load(a.initial,a.example,a.index)}catch{example=true;demo()}
const order=[2,1,5,4,0,3],video=$('video')
let entries,face,pen,stream,request=0
function openScan(){stop();manualOnly=false;paused=false;resetSession();$('scan').showModal();choose(0);camera()}
function choose(i){face=i;pen=order[i];$('msg').textContent='';editor()}
function editor(){
 let f=order[face],complete=!entries.includes('?')
 $('tabs').innerHTML=order.map((x,i)=>'<button style="--c:'+colors[x]+'" class="'+(face==i?'sel ':'')+(hasFace(x)?'saved':'')+'" onclick="choose('+i+')">'+names[x]+(entries.slice(x*9,x*9+9).includes('?')?'':' ✓')+'</button>').join('')
 $('orient').textContent=tr('已收集 ',"Captured ")+order.filter(hasFace).length+tr(' / 6 面　·　'," / 6 \u00b7 ")+names[f]+tr('心预览'," preview")
 $('scanTitle').textContent=manualOnly?tr('手动录入 · 实物视角',"Manual entry \u00b7 Direct view"):tr('连续扫描 · 镜像预览',"Live scan \u00b7 Mirror view")
 $('editNote').textContent=manualOnly?tr('直接看实物，从左到右填色',"Copy your cube from left to right"):tr('镜像九宫格 · 选色后点格子修改',"Mirror view \u00b7 Pick a color and edit")
 let cells=entries.slice(f*9,f*9+9)
 $('grid').innerHTML=(manualOnly?cells:mirror(cells)).map((c,i)=>'<button style="background:'+(colors[faces.indexOf(c)]||'#30394a')+'" '+(i==4?'':'onclick="paint('+(manualOnly?i:flipIndex(i))+')"')+'>'+(i==4?names[f]:c=='?'?'·':'')+'</button>').join('')
 $('palette').innerHTML=colors.map((c,i)=>'<button title="'+names[i]+'" class="'+(pen==i?'sel':'')+'" style="background:'+c+'" onclick="pen='+i+';editor()"></button>').join('')
 $('total').textContent=names.map((n,i)=>n+entries.filter(c=>c==faces[i]).length).join(' ')
 $('accept').textContent=complete?tr('检查并开始跟练 →',"Check and solve \u2192"):tr('下一面 →',"Next face \u2192");updateScan()
}
function paint(i){if(cal)manual();pauseScan();measurements[order[face]]=null;entries[order[face]*9+i]=faces[pen];editor()}
function accept(){pauseScan();
 if(entries.includes('?')){for(let j=1;j<=6;j++){let i=(face+j)%6;if(entries.slice(order[i]*9,order[i]*9+9).includes('?'))return choose(i)}}
 checkFaces()
}
function release(){clearInterval(timer);request++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null}
$('scan').onclose=release
async function camera(){
 if(!profile&&!cal){
 if(order.some(hasFace)&&!confirm(tr('首次开启镜头需要校准六色，将替换当前手动录入。继续吗？',"Calibration will replace manual input. Continue?")))return
 resetSession(true)
 }
 release();manualOnly=false;editor();let token=request;clearStable()
 try{let st=await navigator.mediaDevices.getUserMedia({video:true,audio:false});if(token!=request||!$('scan').open)return st.getTracks().forEach(t=>t.stop());video.srcObject=stream=st;
 st.getVideoTracks()[0].onended=()=>{if(token!=request)return;release();pauseScan();$('msg').textContent=tr('镜头中断，已保留采样进度。请点打开镜头继续。',"Camera interrupted. Your samples are saved. Reopen the camera to continue.")}
 await video.play();if(token!=request)return;resumeScan();timer=setInterval(tick,65)}
 catch{if(token!=request)return;manual();$('msg').textContent=tr('镜头不可用，请在浏览器中允许摄像头权限，或手动填色。',"Allow camera access or enter colors manually.")}
}
