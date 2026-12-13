for(let i=0;i<100;i++){
let s=done;for(let j=0;j<30;j++)s=apply(s,Object.keys(moves)[Math.floor(Math.random()*18)])
let plan=solve(s);if(plan.reduce((s,a)=>apply(s,a.m),s)!=done)throw Error()
if(i%10==0)console.log(i,plan.length)
}
