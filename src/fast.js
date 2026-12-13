let databases
function coordinates(s){
 return pieces.map((list,k)=>list.map(g=>{
 let [id,ref]=reference[k].get(signature(s,g))
 return [id,(ref+ref).indexOf(g.map(i=>s[i]).join(''))]
 }))
}
function makePhase(second){
 const actions=Object.keys(moves).filter(m=>!second||'UD'.includes(m[0])||m.endsWith('2'))
 const transforms=actions.map(m=>coordinates(apply(done,m)))
 const width=actions.length
 const middle=pieces[0].map(g=>g.every(i=>tiles[i].p[1]==0))
 function encode(q){
 let [e,c]=q
 return second?[c.map(x=>x[0]),e.filter((_,i)=>!middle[i]).map(x=>x[0]),e.filter((_,i)=>middle[i]).map(x=>x[0])]:
 [c.map(x=>x[1]),e.map(x=>x[1]),e.map(x=>+middle[x[0]])]
 }
 const key=v=>String.fromCharCode(...v)
 const tables=encode(coordinates(done)).map((start,k)=>{
 let states=[start],ids=new Map([[key(start),0]]),table=new Uint16Array(40320*width)
 const changes=transforms.map(q=>{
 let list=q[k==0?1:0]
 if(!second||!k)return list
 let subset=list.map((_,i)=>i).filter(i=>middle[i]==(k==2))
 return subset.map(i=>[subset.indexOf(list[i][0]),0])
 })
 for(let i=0;i<states.length;i++){
 let a=states[i]
 for(let j=0;j<width;j++){
 let next=changes[j].map(([src,delta])=>second||k==2?a[src]:(a[src]+delta)%(3-k)),code=key(next)
 if(!ids.has(code)){ids.set(code,states.length);states.push(next)}
 table[i*width+j]=ids.get(code)
 }}
 return {table,ids}
 })
 const [A,B,C]=tables.map(t=>t.table),n=tables[2].ids.size
 function distances(k){
 let t=tables[k],size=t.ids.size*n,distances=new Uint8Array(size).fill(255),q=new Uint32Array(size),end=1
 distances[0]=0
 for(let i=0;i<end;i++){
 let x=q[i],a=Math.floor(x/n)*width,b=(x%n)*width
 for(let j=0;j<width;j++){
 let y=t.table[a+j]*n+C[b+j]
 if(distances[y]==255){distances[y]=distances[x]+1;q[end++]=y}
 }}
 return distances
 }
 let ac=distances(0),bc=distances(1),faceIds=actions.map(m=>faces.indexOf(m[0]))
 return (s,limit,visit)=>{
 let path=[],nodes=0
 function dfs(a,b,c,d,last){
 if(ac[a*n+c]>d||bc[b*n+c]>d)return false
 if(!d)return visit(path.slice())
 if(++nodes>3000000)return true
 for(let j=0;j<width;j++){
 let f=faceIds[j]
 if(f==last||f+3==last)continue
 path.push(actions[j])
 if(dfs(A[a*width+j],B[b*width+j],C[c*width+j],d-1,f))return true
 path.pop()
 }
 return false
 }
 let [a,b,c]=encode(coordinates(s)).map((v,i)=>tables[i].ids.get(key(v)))
 for(let d=0;d<=limit;d++)if(dfs(a,b,c,d,-1))break
 }
}
function compact(seq){
 let out=[]
 for(let m of seq){
 if(out.at(-1)?.[0]!=m[0])out.push(m)
 else{let amount=x=>x[1]=='2'?2:x[1]?3:1,t=(amount(out.pop())+amount(m))%4
 if(t)out.push(m[0]+['','','2',"'"][t])}
 }
 return out
}
function quickPlan(s,normal){
 if(!normal.length)return []
 if(!databases)databases=[makePhase(false),makePhase(true)]
 let best=compact(normal.map(a=>a.m))
 for(let pass=0;pass<2&&best.length>20;pass++){
 for(let up of [0,1,2]){
 let b=basis(up,up==2?0:2),labels=norm.map(n=>faces[norm.findIndex(x=>dot(relative(n,b),x)==1)]),tmp=[],tries=0
 tiles.forEach(({p,n},i)=>tmp[keys.indexOf(relative(p,b)+';'+relative(n,b))]=labels[faces.indexOf(s[i])])
 let start=tmp.join('')
 databases[0](start,12,p=>{
 if(pass&&++tries<=8)return false
 if(!pass)tries++
 let mid=p.reduce(apply,start)
 databases[1](mid,Math.min(pass?20-p.length:18,best.length-p.length-1),q=>{
 let cand=compact(p.concat(q)).map(m=>faces[labels.indexOf(m[0])]+m.slice(1))
 if(cand.length<best.length)best=cand
 return true
 })
 return tries>=(pass?1100:8)||best.length<=20
 })
 if(best.length<=20)break
 }}
 // Also search short positions, where a layer method can take a detour.
 if(best.length<=20){
 databases[0](s,Math.min(6,best.length-1),p=>{
 if(p.reduce(apply,s)==done){best=p;return true}
 return false
 })
 }
 if(best.reduce(apply,s)!=done)return normal
 return best.map(m=>{let item={s,m,stage:0};s=apply(s,m);return item})
}
