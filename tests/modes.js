const assert=require('node:assert')
if(en)assert.equal(names[0],'Yellow')
if(fast)changeMode(false)
console.log($('piece').textContent,$('turn').textContent)
for(let i=0;i<plan.length;i++){
 index=i;render();let a=plan[i],{after}=lesson()
 if(a.stage<3)assert.equal(locate(after)[a.target],a.target)
 findTarget();peek();findTarget();assert(preview);peek();assert(!preview)
}
index=5;let s=plan[index].s
changeMode(true);assert.equal(plan[0].s,s);assert.equal(plan.reduce((s,x)=>apply(s,x.m),s),done)
console.log($('level').textContent,plan.length)
advance(1);s=plan[index].s;changeMode(false);assert.equal(plan[0].s,s)
for(let i=0;i<50;i++){
let s=done;for(let j=0;j<30;j++)s=apply(s,Object.keys(moves)[Math.floor(Math.random()*18)])
let p=quickPlan(s,solve(s));if(p.reduce((s,x)=>apply(s,x.m),s)!=done)throw Error()
console.log('moves',p.length)
}
