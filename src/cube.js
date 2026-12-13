const faces='URFDLB', names=[tr('黄',"Yellow"),tr('橙',"Orange"),tr('绿',"Green"),tr('白',"White"),tr('红',"Red"),tr('蓝',"Blue")], colors=['#ffda38','#ff842f','#16c88b','#f1f5ff','#f54b58','#408bff']
const done=Array.from(faces,f=>f.repeat(9)).join('')
const norm=[[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]]
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
function rotate(v,n,t){let c=Math.cos(t),s=Math.sin(t);return add(add(v.map(x=>x*c),cross(n,v),s),n,dot(v,n)*(1-c))}
const tiles=Array.from(done,(f,i)=>{
 let n=norm[faces.indexOf(f)],u=f=='U'?norm[5]:f=='D'?norm[2]:norm[0],r=cross(u,n)
 return {p:add(add(n,r,i%3-1),u,1-Math.floor(i%9/3)),n,r,u}
})
const moves={}, keys=tiles.map(t=>t.p+';'+t.n)
for(let f of faces)for(let end of ['',"'",'2']){
 let n=norm[faces.indexOf(f)],turn=v=>rotate(v,n,(end=="'"?1:end=='2'?2:-1)*Math.PI/2).map(Math.round)
 moves[f+end]=tiles.map(({p,n:a},i)=>dot(p,n)==1?keys.indexOf(turn(p)+';'+turn(a)):i)
}
function apply(s,m){let a=[];moves[m].forEach((j,i)=>a[j]=s[i]);return a.join('')}
const inverse=a=>a.slice().reverse().map(m=>m.endsWith('2')?m:m.length==2?m[0]:m+"'")
function algs(...seq){
 let out=[['U'],["U'"],['U2']]
 for(let s of seq)for(let k=0;k<4;k++){
 let a=s.replace(/[FRBL]/g,f=>'FRBL'[('FRBL'.indexOf(f)+k)%4]).split(' ')
 out.push(a,inverse(a))}
 return out
}
const stages=[
 [tr('白色十字',"White cross"),tr('让四条白棱朝下，侧面的颜色也要对齐中心。',"Match each white edge to both centers."), [28,30,32,34],Object.keys(moves).map(m=>[m])],
 [tr('白色底层',"White corners"),tr('把带白色的角块送回三个中心色相交的位置。',"Place each corner between its three centers."),[27,29,33,35],algs("R U R'","R U' R'","R U2 R'")],
 [tr('中层棱块',"Middle layer"),tr('把不含黄色的棱块放到中间一层。',"Insert the middle edges."),[23,14,50,41],algs("U R U' R' U' F' U F")],
 [tr('黄色十字',"Yellow cross"),tr('让顶面的四条棱都露出黄色，先不用管侧面。',"Orient the yellow edges."),[1,3,5,7],algs("F R U R' U' F'"),true],
 [tr('黄色顶面',"Yellow face"),tr('调整四个角的朝向，让整个顶面变黄。',"Orient the yellow corners."),[0,2,6,8],algs("R U R' U R U2 R'"),true],
 [tr('顶层归位',"Last layer"),tr('交换顶层角块和棱块，直到四个侧面都对齐。',"Permute the last pieces."),[0,2,6,8,1,3,5,7],algs("R U R' U' R' F R2 U' R' U' R U R' F'","R U' R U R U R U' R' U' R2")]
]
const groups=tiles.map(({p})=>tiles.flatMap((t,j)=>String(p)==String(t.p)?[j]:[]))
const signature=(s,g)=>g.map(i=>s[i]).sort().join('')
function locate(s){
 let ids=groups.map((g,i)=>groups.findIndex((h,j)=>s[j]==done[i]&&signature(done,g)==signature(s,h)))
 if(new Set(ids).size!=54||ids.includes(-1))throw Error(tr('有重复或缺失的色块组合。请核对每面的朝向和颜色。',"Missing or repeated pieces. Check the colors and orientation."))
 return ids
}
function search(start,target,actions,unordered){
 const code=a=>String.fromCharCode(...(unordered?a.slice().sort((a,b)=>a-b):a))
 let goal=code(target),q=[code(start)],prev=[-1],via=[null],seen=new Set(q)
 for(let i=0;i<q.length;i++){
 let k=q[i]
 if(k==goal){let path=[];while(i){path.unshift(via[i]);i=prev[i]}return path.flat()}
 for(let [a,perm] of actions){
 let next=code(Array.from(k,c=>perm[c.charCodeAt(0)]))
 if(!seen.has(next)){seen.add(next);prev.push(i);via.push(a);q.push(next)}
 }}
 throw Error(tr('当前状态无法还原。请检查各面的上边方向和角块、棱块颜色。',"Unsolvable state. Check the edges and corners."))
}
function solve(s){
 for(let i=0;i<6;i++)if(s[i*9+4]!=faces[i]||s.split(faces[i]).length!=10)throw Error(tr('请检查中心色，每种颜色应有 9 格。',"Check the centers. Each color needs nine stickers."))
 let pos=locate(s),plan=[]
 stages.forEach(([, ,ids,actions,unordered],stage)=>{
 let perms=actions.map(a=>[a,tiles.map((_,i)=>a.reduce((j,m)=>moves[m][j],i))])
 for(let count=stage<3?1:ids.length;count<=ids.length;count++){
 let goal=ids.slice(0,count),path=search(goal.map(i=>pos[i]),goal,perms,unordered)
 for(let m of path){plan.push({s,m,stage,target:goal.at(-1)});s=apply(s,m);pos=pos.map(j=>moves[m][j])}
 }
 })
 if(s!=done)throw Error(tr('有色块朝向异常，请核对六面。',"Invalid orientation. Check all six faces."))
 return plan
}
