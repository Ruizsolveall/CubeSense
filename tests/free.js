// Free scan on drawn faces: no camera, no recorded frames.
const assert=require('node:assert')
const {blobs}=detectPart,{faces:findFaces}=latticePart,{decode}=decodePart
const ink=[[255,214,40],[255,120,30],[20,190,120],[240,244,250],[225,45,40],[40,110,235]]
// One face, square on, as a 480 x 480 frame with dark seams between stickers.
function picture(cells,shade=1){
 let data=new Uint8ClampedArray(480*480*4).fill(255)
 for(let i=0;i<480*480;i++)data.set([12,14,20],4*i)
 for(let k=0;k<9;k++){
  let x0=75+k%3*112,y0=75+Math.floor(k/3)*112,rgb=ink[faces.indexOf(cells[k])].map(v=>v*shade)
  for(let y=y0;y<y0+104;y++)for(let x=x0;x<x0+104;x++)data.set(rgb,4*(y*480+x))
 }
 return {data,width:480,height:480}
}
assert.equal(findFaces(picture('UUUUUUUUU'),blobs(picture('UUUUUUUUU'))).length,1)
let blank={data:new Uint8ClampedArray(480*480*4).fill(255),width:480,height:480}
assert.equal(findFaces(blank,blobs(blank)).length,0)
let direct=0,asked=0
for(let test=0;test<12;test++){
 let s=done;for(let j=0;j<25+test;j++)s=apply(s,Object.keys(moves)[Math.floor(Math.random()*18)])
 // Show the faces in a scrambled order, each at some quarter turn, in changing light.
 freeScan.reset()
 let out=null
 for(let round=0;round<4&&!out;round++)for(let i=0;i<6&&!out;i++){
  let f=(i*5+test)%6,a=s.slice(f*9,f*9+9)
  for(let j=(test+f)%4;j>0;j--)a=spin(a)
  for(let t=0;t<3&&!out;t++){let r=freeScan.feed(picture(a,.75+.08*t));if(r.state||r.choices)out=r}
 }
 assert(out,'free scan never settled')
 // Either one state fits, or the faces can be turned against each other and the app must ask.
 if(out.state){assert.equal(out.state,s);direct++}
 else{assert(out.choices.includes(s));assert(out.choices.every(legal));assert.equal(new Set(out.choices).size,out.choices.length);asked++}
}
console.log('12 free scans passed ·',direct,'direct ·',asked,'needing one question')
// A whole unread face is filled in from the other five.
let s="R U F2 L D' B U2 F R2 U' L2".split(' ').reduce(apply,done)
let read=[0,1,2,3,4,5].map(f=>[...s.slice(f*9,f*9+9)].map(c=>faces.indexOf(c)))
for(let hide=0;hide<6;hide++){
 let fills=decode(read.map((f,c)=>c==hide?f.map((x,k)=>k==4?x:-1):f),64)
 assert(fills.includes(s));assert(fills.every(legal))
}
// A reading that no cube allows is not explained away.
let bad=read.map(f=>f.slice());bad[0][0]=bad[0][0]==1?2:1;bad[0][2]=bad[0][0];bad[0][6]=bad[0][0];bad[0][8]=bad[0][0]
assert.equal(decode(bad).length,0)
console.log('legality fill passed')
