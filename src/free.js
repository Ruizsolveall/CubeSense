// Free scan: show the cube to the camera in any way. Faces are read as they appear,
// readings are voted across frames, unread cells are filled from what a legal cube allows,
// and the scan ends by itself once exactly one state fits and stays that way for a moment.
const freeScan=(()=>{
 const {blobs}=detectPart,{faces:findFaces}=latticePart,{fuse}=fusePart,{decode}=decodePart
 const WIDTH=960,HOLD=6,MIN_CELLS=36,SLOW=20000
 // A reading counts when its grid agrees with the pixels: no cell straddles two stickers.
 const trusted=f=>f.cells[4]>=0&&!f.unsure&&!f.mixed&&f.pure>=6
 const box=$('free'),video=$('freeVideo'),over=$('freeOver'),pen=over.getContext('2d')
 const work=document.createElement('canvas'),reader=work.getContext('2d',{willReadFrequently:true})
 // Optional observer for tuning tools. Unused in the app itself.
 const tap=(event,data)=>{if(typeof freeTap=='function')freeTap(event,data)}
 let stream=null,running=false,token=0,reads,lastKey,fits,held,heldState,started
 $('freeTitle').textContent=tr('随意扫','Free scan')
 $('freeIntro').textContent=tr('拿着魔方在镜头前随便转，让六个面都露过脸。不用对框，不用停稳，不要单独拧层。','Turn the cube in front of the camera until every face has shown. No frame, no pause. Keep the layers still.')
 $('freeClose').textContent=tr('取消','Cancel')
 $('freeReset').textContent=tr('重来','Start over')
 $('freeClassic').textContent=tr('逐面扫描','Face by face')
 $('freeNote').textContent=tr('只在本机处理，不保存视频','Local processing. No video saved.')
 function reset(){
  reads=[];lastKey='';fits=[];held=0;heldState=null;started=performance.now()
  show(Array.from({length:6},(_,c)=>Array.from({length:9},(_,k)=>k==4?c:-1)),6)
  tap('start')
 }
 function halt(){running=false;token++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null}
 function classic(){box.close();openScan()}
 async function open(){
  stop()
  if(typeof navigator=='undefined'||!navigator.mediaDevices?.getUserMedia)return openScan()
  box.showModal();reset()
  let mine=++token
  try{
   let st=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720}},audio:false})
   if(mine!=token||!box.open)return st.getTracks().forEach(t=>t.stop())
   video.srcObject=stream=st
   await video.play()
  }catch{if(mine==token)classic();return}
  if(mine!=token)return
  running=true;started=performance.now();next()
 }
 function next(){
  if(!running)return
  try{step()}catch(e){$('freeHint').textContent=String(e.message||e)}
  if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(next);else setTimeout(next,40)
 }
 // One frame in, one reading out. Returns the fused faces so tests can drive it without a camera.
 function feed(img){
  const found=findFaces(img,blobs(img)),good=found.filter(trusted)
  reads.push(good)
  const merged=fuse(reads,null),cells=merged.faces.map((f,c)=>f.map((x,k)=>k==4?c:x))
  const known=cells.reduce((n,f)=>n+f.filter(x=>x>=0).length,0),key=cells.map(f=>f.join('')).join('|')
  if(key!=lastKey){lastKey=key;fits=known>=MIN_CELLS?decode(cells):[]}
  // Settled means the same outcome for a few frames in a row: one state, or every cell read
  // and still several states, which only happens when faces can be turned against each other.
  const outcome=fits.length==1?fits[0]:known==54&&fits.length>1?'several':null
  held=outcome&&outcome==heldState?held+1:outcome?1:0;heldState=outcome
  const settled=held>=HOLD
  return {found,good,cells,known,state:settled&&fits.length==1?fits[0]:null,choices:settled&&fits.length>1?decode(cells,64):null}
 }
 function step(){
  if(!video.videoWidth)return
  const w=Math.min(WIDTH,video.videoWidth),h=Math.round(w*video.videoHeight/video.videoWidth)
  if(work.width!=w||work.height!=h){work.width=over.width=w;work.height=over.height=h}
  reader.drawImage(video,0,0,w,h)
  const r=feed(reader.getImageData(0,0,w,h))
  draw(r.found);show(r.cells,r.known)
  tap('frame',{canvas:work,faces:r.good,known:r.known,options:fits.length})
  if(r.state)finish(r.state);else if(r.choices)ask(r.choices)
 }
 function draw(found){
  pen.clearRect(0,0,over.width,over.height)
  for(const f of found){
   const ok=trusted(f)
   pen.lineWidth=ok?3:1.5;pen.strokeStyle=ok?'#fff':'rgba(255,255,255,.35)';pen.beginPath()
   for(let k=0;k<9;k++){
    if(k%3<2){pen.moveTo(...f.pts[k]);pen.lineTo(...f.pts[k+1])}
    if(k<6){pen.moveTo(...f.pts[k]);pen.lineTo(...f.pts[k+3])}
   }
   pen.stroke()
   if(ok)for(let k=0;k<9;k++)if(f.cells[k]>=0){pen.beginPath();pen.arc(...f.pts[k],7,0,7);pen.fillStyle=colors[f.cells[k]];pen.fill();pen.lineWidth=2;pen.strokeStyle='#000';pen.stroke()}
  }
 }
 function show(cells,known){
  $('freeFaces').innerHTML=cells.map((f,c)=>'<div><div>'+f.map(x=>'<i style="background:'+(x>=0?colors[x]:'#263042')+'"></i>').join('')+'</div><small>'+names[c]+' '+f.filter(x=>x>=0).length+'/9</small></div>').join('')
  $('freeCount').textContent=tr('已读 ','Read ')+known+' / 54'
  const unseen=cells.map((f,c)=>f.filter(x=>x>=0).length<=1?names[c]:null).filter(Boolean)
  let hint=fits.length==1?tr('✓ 只剩一种可能，确认中…','✓ One state fits. Confirming…')
   :known==54&&!fits.length?tr('这六面拼不成一个魔方。可能中途拧过层，请点重来。','These faces do not form a cube. A layer may have turned. Start over.')
   :fits.length>1?tr('还有多种可能。再亮一下没读全的面。','Several states fit. Show the incomplete faces again.')
   :unseen.length?tr('还没见过的中心：','Centers not seen yet: ')+unseen.join(tr('、',', ')):tr('继续转，把没填满的面再亮一下。','Keep turning. Show the incomplete faces again.')
  if(running&&performance.now()-started>SLOW)hint+=tr(' 一直凑不齐可以改用逐面扫描。',' If it stays incomplete, try face by face.')
  $('freeHint').textContent=hint
 }
 function finish(state){
  const took=((performance.now()-started)/1000).toFixed(1)
  halt();tap('end',{state})
  try{
   load(state);grip(0,2);render()
   box.close();$('startPose').showModal()
   $('mode').textContent+=tr(' · 随意扫用时 ',' · free scan took ')+took+' s'
  }catch(e){$('freeHint').textContent=e.message}
 }
 // Every cell is read but the faces still fit together in more than one way.
 // Hand over to the one-sticker question the face by face scan already uses.
 function ask(list){
  halt();tap('end',{state:null,choices:list.length})
  box.close();options=list;narrow()
 }
 // The close event arrives a moment after close(). Ignore it if the dialog was reopened meanwhile.
 box.onclose=()=>{if(box.open)return;if(running)tap('end',{state:null});halt()}
 $('freeClose').onclick=()=>box.close()
 $('freeReset').onclick=()=>{if(running)tap('end',{state:null});reset()}
 $('freeClassic').onclick=classic
 return {open,reset,feed,trusted}
})()
// The default way to scan. Face by face stays available from inside it and as the fallback.
function startScan(){freeScan.open()}
