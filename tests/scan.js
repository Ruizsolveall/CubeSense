function synthetic(s){
 let buf=new Uint8ClampedArray(360000)
 for(let y=0;y<300;y++)for(let x=0;x<300;x++){
 let row=Math.floor((y-27)/82),col=Math.floor((x-27)/82)
 if(row<0||row>2||col<0||col>2||(x-27)%82<4||(y-27)%82<4)continue
 let rgb=colors[faces.indexOf(s[row*3+col])].slice(1).match(/../g).map(c=>parseInt(c,16))
 buf.set(rgb,4*(y*300+x))
 }
 return buf
}
const assert=require('node:assert')
assert(!extract(new Uint8ClampedArray(360000).fill(255)))
for(let test=0;test<32;test++){
 let s=done;for(let j=0;j<test;j++)s=apply(s,Object.keys(moves)[Math.floor(Math.random()*18)])
 resetSession(test%2==0);$('scan').showModal();face=0;resumeScan()
 let now=0
 for(let f of cal?sequence:[5,2,4,3,0,1]){
 let a=s.slice(f*9,f*9+9)
 for(let j=0;j<(test+f)%4;j++)a=spin(a)
 let data=extract(synthetic(a));assert(data)
 for(let j=0;j<3;j++)processGrid(data,now+=70)
 processGrid(null,now+=70)
 for(let j=0;j<18&&!paused;j++)processGrid(data,now+=70)
 now+=550
 }
 while($('match').open)answer(faces.indexOf(s[askIndex]))
 assert.equal(initial,s);assert(!$('scan').open)
 setGrip(1,3)
 if(plan.length){play();advance(1);advance(-1)}
}
console.log('32 calibration / reuse simulations passed')
resetSession(true);$('scan').showModal();resumeScan()
let now=0
for(let f of sequence){
 let a=initial.slice(f*9,f*9+9)
 for(let t=0;t<20&&!paused;t++){
 let pixels=synthetic(a)
 for(let i=0;i<pixels.length;i+=4)for(let j=0;j<3;j++)pixels[i+j]=pixels[i+j]*(.8+.04*(t%4))*[1,.91,.85][j]
 processGrid(extract(pixels),now+=70)
 if(t==2){pauseScan();resumeScan()}
 }
 now+=600
}
assert(!cal);assert(!entries.includes('?'))
console.log('warm light & pause passed')
resetSession();resumeScan()
for(let f of order)storeGrid(extract(synthetic(done.slice(f*9,f*9+9))),f)
entries[0]='R';measurements[0][0]=[{f:1,d:.1},{f:0,d:.16},{f:4,d:.6}]
assert(correctColors(entries.join('')).includes(done))
console.log('orange yellow correction passed')
// Synthetic blue ink on a white center. No camera fixture required.
let logoFrame=synthetic('DDDDDDDDD')
for(let y=130;y<=170;y++)for(let x=130;x<=170;x++){
 if((x-150)**2+(y-150)**2<=400)logoFrame.set([0,55,160,255],4*(300*y+x))
}
assert(matches(extract(logoFrame)[4],3))
console.log('center logo passed')
