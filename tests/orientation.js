let max=0
for(let i=0;i<100;i++){
 let s=done;for(let j=0;j<i%29;j++)s=apply(s,Object.keys(moves)[Math.floor(Math.random()*18)])
 if(!legal(s))throw Error(s)
 let data=s.match(/.{9}/g).map(a=>{for(let j=Math.floor(Math.random()*4);j>0;j--)a=spin(a);return a}).join('')
 let list=align(data);max=Math.max(max,list.length)
 if(!list.includes(s))throw Error('missing')
 for(let c of list)if(!legal(c))throw Error()
}
console.log('100 scanned',max)
for(let i=0;i<6;i++)for(let j=0;j<6;j++)if(!dot(norm[i],norm[j])){
 grip(i,j)
 let map=tiles.map(t=>keys.indexOf(relative(t.p,axes)+';'+relative(t.n,axes)))
 for(let m in moves)for(let k=0;k<54;k++)if(map[moves[m][k]]!=moves[localMove(m)][map[k]])throw Error('bad grip')
}
console.log('24 grips OK')
