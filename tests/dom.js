const window={},localStorage={},devicePixelRatio=1,nodes={},cancelAnimationFrame=()=>{},requestAnimationFrame=f=>{f(performance.now()+3000);return 1}
const document={getElementById:id=>nodes[id]??={style:{},clientWidth:500,clientHeight:390,getContext:()=>new Proxy({},{get:()=>()=>{}}),showModal(){this.open=true},close(){this.open=false}}}
document.createElement=()=>document.getElementById('aux')
document.getElementById('video').parentElement={classList:{add(){},remove(){}}}
document.getElementById('scan').classList={toggle(){}}
