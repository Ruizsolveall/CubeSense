function spot(i){return '<i class="dot" style="background:'+colors[i]+'"></i>'+names[i]+tr('心'," center")}
let upPick,frontPick
function swatches(list,sel,fn,blocked=()=>false){
 return list.map(i=>'<button '+(blocked(i)?'disabled':'')+' class="'+(sel==i?'sel':'')+'" style="background:'+colors[i]+'" onclick="'+fn+'('+i+')">'+names[i]+'</button>').join('')
}
function showGrip(){resetView();upPick=topColor;frontPick=frontColor;showPicks();$('holding').showModal()}
function pickTop(i){upPick=i;if(dot(norm[i],norm[frontPick]||norm[i]))frontPick=-1;showPicks()}
function pickFront(i){frontPick=i;showPicks()}
function showPicks(){
 $('ups').innerHTML=swatches(order,upPick,'pickTop')
 $('fronts').innerHTML=swatches(order,frontPick,'pickFront',i=>dot(norm[i],norm[upPick])!=0)
 $('useGrip').disabled=frontPick<0
}
function setGrip(i,j){grip(i,j);$('holding').close();render()}
const flipIndex=i=>i+2-2*(i%3),mirror=a=>a.map((_,i)=>a[flipIndex(i)])
const hasFace=f=>!entries.slice(f*9,f*9+9).includes('?')
let options,askIndex
function checkFaces(){
 pauseScan()
 const s=entries.join(''),bad=names.filter((_,i)=>s.split(faces[i]).length!=10)
 options=bad.length?[]:align(s);if(!options.length)options=correctColors(s);if(!options.length&&bad.length){$('msg').textContent=bad.join('、')+tr('的数量不对，每种应有 9 格。点上方色签检查，选色修改或重拍。'," counts are off. Each color needs 9. Select a tab to edit or rescan.");return}

 if(!options.length){$('msg').textContent=tr('已尝试所有朝向，仍无法拼成合法状态。请核对颜色，若拧动过一层请重新扫描。',"No legal orientation found. Check colors or rescan if you turned a layer.");return}
 narrow()
}
function narrow(){
 if(options.length==1){
 try{load(options[0]);grip(0,2);render();$('match').close();$('scan').close();$('startPose').showModal()}catch(e){$('msg').textContent=e.message}
 return
 }
 let best=Infinity
 for(let i=0;i<54;i++){
 let counts=Array.from(faces,f=>options.filter(s=>s[i]==f).length)
 if(Math.max(...counts)<best){best=Math.max(...counts);askIndex=i}
 }
 let i=askIndex,f=Math.floor(i/9),a=i%9
 $('question').textContent=tr('还有 ',"Found ")+options.length+tr(' 种可能。请把'," possibilities. Hold ")+names[f]+tr('心朝自己、'," toward you and ")+names[f==0?5:f==3?2:0]+tr('心朝天，直接看实物。第 '," up. What color is in row ")+(1+Math.floor(a/3))+tr(' 行第 ',", column ")+(a%3+1)+tr(' 格是什么颜色？',"?")
 $('questionGrid').innerHTML=Array.from({length:9},(_,j)=>'<button disabled style="opacity:1;background:'+(j==4?colors[f]:'#262f40')+'" class="'+(j==a?'ask':'')+'">'+(j==a?'?':j==4?names[f]:'')+'</button>').join('')
 $('choices').innerHTML=swatches(order.filter(j=>options.some(s=>s[i]==faces[j])),-1,'answer')
 if(!$('match').open)$('match').showModal()
}
function answer(i){options=options.filter(s=>s[askIndex]==faces[i]);narrow()}
let timer,paused=true,last='',since=0,steadyFrames=0,recent=0,manualOnly=false
const frameCanvas=document.createElement('canvas')
frameCanvas.width=frameCanvas.height=300
const reader=frameCanvas.getContext('2d',{willReadFrequently:true})
function clearStable(){history=[];last='';steadyFrames=0;since=0;recent=0;video.parentElement.classList.remove('good')}
function pauseScan(){paused=true;clearStable();$('live').textContent=tr('已暂停',"Paused");$('toggle').textContent=stream?tr('继续扫描',"Resume"):tr('打开镜头',"Open camera");editor()}
function resumeScan(){paused=false;clearStable();$('toggle').textContent=tr('暂停扫描',"Pause");$('live').textContent=tr('请对准白框',"Align with frame");$('msg').textContent=tr('无需选择中心色。请慢慢翻动整颗魔方，不要单独拧层。',"Rotate the whole cube slowly. Keep the layers still.");editor()}
function toggleScan(){if(!stream)camera();else if(paused)resumeScan();else pauseScan()}
function manual(){cal=null;release();manualOnly=true;pauseScan();editor();$('live').textContent=tr('实物视角',"Direct view");$('msg').textContent=tr('把所选中心朝向自己，照着实物填色。每面可以独立转向。',"Face the selected center toward you and copy the colors.")}
function retryFace(){if(cal){resumeScan();return}
 let f=order[face];for(let i=0;i<9;i++)if(i!=4)entries[9*f+i]='?'
 editor();if(stream)resumeScan();else camera()
}
