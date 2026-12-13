// Each corner uses the same handedness, starting on the U/D sticker.
// Edges start on U/D or, in the middle layer, on F/B.
const pieces=[2,3].map(size=>groups.filter((g,i)=>g[0]==i&&g.length==size).map(g=>{
 let a=g.slice().sort((i,j)=>'UDFBRL'.indexOf(done[i])-'UDFBRL'.indexOf(done[j]))
 if(size==3&&dot(cross(tiles[a[0]].n,tiles[a[1]].n),tiles[a[2]].n)<0)[a[1],a[2]]=[a[2],a[1]]
 return a
}))
const reference=pieces.map(list=>new Map(list.map((g,i)=>[signature(done,g),[i,g.map(j=>done[j]).join('')]])))
function legal(s){
 let parity=0
 for(let k=0;k<2;k++){
 let perm=[],twist=0
 for(let g of pieces[k]){
 let match=reference[k].get(signature(s,g))
 if(!match||perm.includes(match[0]))return false
 let [id,ref]=match,actual=g.map(i=>s[i]).join(''),offset=(ref+ref).indexOf(actual)
 if(offset<0)return false
 twist+=offset
 for(let v of perm)if(v>id)parity^=1
 perm.push(id)
 }
 if(twist%(k+2))return false
 }
 return !parity
}
const spin=s=>[6,3,0,7,4,1,8,5,2].map(i=>s[i]).join('')
function align(s){
 let variants=norm.map((_,i)=>{
 let a=s.slice(9*i,9*i+9),b=spin(a),c=spin(b)
 return [...new Set([a,b,c,spin(c)])]
 }),options=[]
 function walk(i,prefix){
 if(i==6){if(legal(prefix))options.push(prefix);return}
 for(let v of variants[i])walk(i+1,prefix+v)
 }
 walk(0,'')
 return options
}
function basis(top,front){return [cross(norm[top],norm[front]),norm[top],norm[front]]}
function relative(v,axes){return axes.map(n=>dot(v,n))}
let topColor=0,frontColor=2,axes=basis(0,2)
function grip(up,front){
 if(!norm[up]||!norm[front]||dot(norm[up],norm[front]))return
 topColor=up;frontColor=front;axes=basis(up,front)
}
function localMove(m){
 if(!m)return ''
 let n=relative(norm[faces.indexOf(m[0])],axes)
 return faces[norm.findIndex(v=>dot(n,v)==1)]+m.slice(1)
}
