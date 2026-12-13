// A camera-facing face is always stored in sensor order. Only its preview is mirrored.
const sequence=[4,5,1,2,0,3]
let profile=null,cal=null,history=[],measurements=[],pending=[],previousTime=-1
try{
 let p=JSON.parse(localStorage.cubePalette2)
 if(Array.isArray(p)&&p.length===6&&p.every(x=>Array.isArray(x)&&x.length===6&&x.every(Number.isFinite)))profile=p
}catch{}
function feature([r,g,b]){
 let max=Math.max(r,g,b,1),d=max-Math.min(r,g,b),s=d/max
 let h=!d?0:Math.PI/3*(max==r?(g-b)/d:max==g?2+(b-r)/d:4+(r-g)/d)
 let [R,G,B]=[r,g,b].map(x=>Math.pow(x/max,2.2))
 let x=Math.cbrt((.4124*R+.3576*G+.1805*B)/.95047),y=Math.cbrt(.2126*R+.7152*G+.0722*B),z=Math.cbrt((.0193*R+.1192*G+.9505*B)/1.08883)
 return [Math.cos(h)*s,Math.sin(h)*s,s*.7,2.3*(x-y),1.1*(y-z),.25*g/max]
}
const dist=(a,b)=>Math.sqrt(a.reduce((v,x,i)=>v+(x-b[i])**2,0))
function median(a){a.sort((a,b)=>a-b);return a[Math.floor(a.length/2)]}
function combine(a){return a[0].map((_,i)=>median(a.map(row=>row[i])))}
function patch(data,x,y){
 let pixels=[]
 for(let r=y-16;r<=y+16;r+=4)for(let c=x-16;c<=x+16;c+=4){
 let j=4*(r*300+c),v=[data[j],data[j+1],data[j+2]]
 if(Math.max(...v)>42)pixels.push(v)
 }
 if(pixels.length<60)return null
 let rgb=combine(pixels),v=feature(rgb)
 if(pixels.filter(p=>dist(feature(p),v)<.19).length<56)return null
 return {v,l:Math.max(...rgb)}
}
// Look around printed center caps. Require agreement across the ring so
// a reflection or a neighboring sticker on one side cannot decide the color.
function centerPatch(data){
 let samples=[]
 for(let i=0;i<32;i++){
 let t=i*Math.PI/16
 for(let r of [24,27,30]){
 let x=150+Math.round(r*Math.cos(t)),y=150+Math.round(r*Math.sin(t)),j=(300*y+x)*4
 let rgb=[data[j],data[j+1],data[j+2]]
 if(Math.max(...rgb)>48)samples.push({rgb,v:feature(rgb),sector:i>>2})
 }
 }
 if(samples.length<54)return null
 let mid=feature(combine(samples.map(p=>p.rgb)))
 let agree=samples.filter(p=>dist(p.v,mid)<.21)
 if(agree.length<51||new Set(agree.map(p=>p.sector)).size<6)return null
 let rgb=combine(agree.map(p=>p.rgb))
 return {v:feature(rgb),l:Math.max(...rgb)}
}
function extract(data){
 let grid=[]
 for(let i=0;i<9;i++){
 let p=i==4?centerPatch(data):patch(data,68+i%3*82,68+Math.floor(i/3)*82)
 if(!p)return null
 grid.push(p)
 }
 let edges=0
 for(let i=0;i<9;i++)for(let step of [1,3]){
 if(step==1?i%3==2:i>=6)continue
 let b=i+step
 if(dist(grid[i].v,grid[b].v)>.22){edges++;continue}
 let x=68+i%3*82,y=68+Math.floor(i/3)*82
 for(let t=24;t<=58;t++){
 let j=((y+(step==3?t:0))*300+x+(step==1?t:0))*4
 if(Math.max(data[j],data[j+1],data[j+2])<.82*Math.min(grid[i].l,grid[b].l)){edges++;break}
 }
 }
 return edges>=4?grid.map(p=>p.v):null
}
function matches(v,f){
 let h=(Math.atan2(v[1],v[0])*180/Math.PI+360)%360,s=v[2]/.7
 if(f==3)return s<.31
 if(s<.28)return false
 return [h>23&&h<87,h<54||h>354,h>74&&h<186,false,h<31||h>316,h>164&&h<285][f]
}
function rank(v){return profile.map((p,f)=>({f,d:dist(v,p)})).sort((a,b)=>a.d-b.d)}
function resetSession(force=false){
 history=[];pending=[];measurements=[];previousTime=-1
 cal=force||!profile?[]:null
 entries=Array.from(done,(c,i)=>i%9==4?c:'?')
}
function recalibrate(){
 if(order.some(hasFace)&&!confirm(tr('重新校准会清空本次扫描的面。继续吗？',"Clear the current scan and recalibrate?")))return
 resetSession(true);manualOnly=false;choose(0)
 if(stream)resumeScan();else camera()
}
function updateScan(){
 let auto=!manualOnly&&!paused
 $('scan').classList.toggle('auto',auto)
 $('autoPanel').hidden=!auto
 $('accept').hidden=auto
 $('total').hidden=auto
 $('scanTitle').textContent=manualOnly?tr('手动录入 · 实物视角',"Manual entry \u00b7 Direct view"):cal?tr('颜色校准 · 镜像预览',"Calibration \u00b7 Mirror view"):tr('连续扫描 · 镜像预览',"Live scan \u00b7 Mirror view")
 $('instruction').textContent=manualOnly?tr('把所选中心朝向自己，直接按实物填色。',"Face the selected center toward you. Copy the colors as you see them."):cal?tr('按提示展示完整的一面，让中心块对准框中央。停稳约一秒，提示换色后整颗翻面。',"Show the requested face inside the frame. Hold for a second, then turn the whole cube when prompted."):tr('任意顺序慢慢翻面。让每一面短暂正对镜头、填满白框。无需选色或按快门。',"Show faces in any order. Briefly fill the frame with each face. Capture is automatic.")
 if(!auto)return
 let target=cal?sequence[cal.length]:-1
 $('orient').textContent=cal?tr('请展示',"Show the ")+names[target]+tr('色中心的面'," center"):tr('已收集 ',"Captured ")+order.filter(hasFace).length+tr(' / 6 面'," / 6")
 $('tabs').innerHTML=(cal?sequence:order).map(f=>'<div class="chip" style="border-color:'+colors[f]+'">'+names[f]+((cal?pending[f]:hasFace(f))?' ✓':target==f?' ●':'')+'</div>').join('')
 $('target').style.background=cal?colors[target]:'#70ead1'
 $('target').textContent=cal?names[target]:order.filter(hasFace).length+' / 6'
 $('autoNote').textContent=cal?tr('校准第 ',"Calibrating ")+(cal.length+1)+tr(' / 6 面'," / 6"):tr('还差',"Still needed \u00b7 ")+order.filter(i=>!hasFace(i)).map(i=>names[i]).join('、')+tr('面',"")
 $('steady').value=0
}
function storeGrid(grid,f){
 let labels=grid.map(rank)
 if(labels[4][0].f!=f||labels.some(a=>a[0].d>.54))return false
 measurements[f]=labels
 entries.splice(f*9,9,...labels.map(a=>faces[a[0].f]))
 return true
}
function processGrid(grid,now){
 let prompt=t=>{$('live').textContent=t;history=[];$('steady').value=0}
 if(!grid)return prompt(tr('请将整面放入白框并避开反光',"Fit the face inside the frame and avoid glare"))
 let f=cal?sequence[cal.length]:rank(grid[4])[0].f
 if(cal){
 if(!matches(grid[4],f))return prompt(tr('请展示',"Show the ")+names[f]+tr('色中心'," center"))
 if(cal.some(p=>dist(p,grid[4])<.15))return prompt(tr('中心色与已录颜色过近，请调整光线',"Colors too similar. Adjust lighting."))
 }else{
 let best=rank(grid[4])
 if(best[0].d>.39||best[1].d-best[0].d<.052)return prompt(tr('中心色不清晰，请稍微调整角度',"Tilt slightly for a clearer center"))
 if(hasFace(f))return prompt('✓ '+names[f]+tr('面已收集，继续翻面'," captured. Turn cube."))
 }
 let first=history[0]
 if(first&&(now-history.at(-1).time>330||first.f!=f||grid.some((p,i)=>dist(first.grid[i],p)>.245)))history=[]
 history.push({time:now,grid,f})
 let ratio=Math.min(1,(now-history[0].time)/(cal?1050:440),history.length/(cal?10:5))
 $('steady').value=ratio
 $('live').textContent=names[f]+tr('心 · 正在采样 '," \u00b7 Sampling ")+Math.round(ratio*100)+'%'
 if(ratio<1)return
 let combined=grid.map((_,i)=>combine(history.map(x=>x.grid[i])))
 history=[]
 if(cal){
 let v=combined[4]
 if(cal.some(p=>dist(p,v)<.16))return prompt(tr('颜色过近，请避开反光重新展示',"Colors too close. Avoid glare."))
 cal.push(v);pending[f]=combined
 if(cal.length==6){
 profile=colors.map((_,i)=>pending[i][4]);cal=null
 try{localStorage.cubePalette2=JSON.stringify(profile)}catch{}
 for(let i of order)storeGrid(pending[i],i)
 }
 }else if(!storeGrid(combined,f))return prompt(tr('有格子颜色不清，请移开手指或调整角度',"Unclear colors. Adjust angle or move fingers."))
 recent=now+450;video.parentElement.classList.add('good')
 choose(order.indexOf(f))
 $('live').textContent='✓ '+names[f]+tr('面已采样'," captured")
 $('msg').textContent=cal?tr('请换到',"Now show the ")+names[sequence[cal.length]]+tr('色中心。'," center."): tr('已使用本地校准档案。只需展示剩余的面。',"Using saved colors. Show the remaining faces.")
 if(!entries.includes('?'))checkFaces()
}
function tick(){
 if(paused||!$('scan').open||!video.videoWidth||video.readyState<2||document.hidden)return
 let now=performance.now()
 if(now<recent||previousTime===video.currentTime)return
 previousTime=video.currentTime
 video.parentElement.classList.remove('good')
 let w=video.videoWidth,h=video.videoHeight,l=Math.min(w,h)
 reader.drawImage(video,(w-l)/2,(h-l)/2,l,l,0,0,300,300)
 processGrid(extract(reader.getImageData(0,0,300,300).data),now)
}
// Only try low-margin warm-color changes. Preserve ambiguity across legal results.
function correctColors(s){
 let candidates=[]
 for(let f of order)if(measurements[f])measurements[f].forEach((a,i)=>{
 if(i==4||faces[a[0].f]!=s[9*f+i])return
 for(let b of a.slice(1,3)){
 let gap=b.d-a[0].d
 if([0,1,4].includes(b.f)&&[0,1,4].includes(a[0].f)&&gap<.22)candidates.push({at:9*f+i,c:faces[b.f],gap})
 }
 })
 candidates.sort((a,b)=>a.gap-b.gap);candidates=candidates.slice(0,9)
 let results=new Set()
 function test(a){
 let x=[...s]
 for(let change of a)x[change.at]=change.c
 if([...faces].some(f=>x.filter(c=>c==f).length!=9))return
 for(let solution of align(x.join('')))results.add(solution)
 }
 candidates.forEach((a,i)=>{test([a]);for(let b of candidates.slice(i+1))if(a.at!=b.at)test([a,b])})
 return [...results]
}
