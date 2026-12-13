const fs = require('node:fs')
const read = file => fs.readFileSync(__dirname+'/'+file,'utf8')
const app = read('index.html').split('<script>')[1].split('</script>')[0]
for (const suite of ['orientation','scan','solver','modes','free']) {
  const setup = suite === 'modes' ? "localStorage.cubeLang='en';localStorage.cubeFast='1'" : ''
  const code = [read('tests/dom.js'), setup, app, read('tests/'+suite+'.js')].join('\n')
  let seed = 42
  const math = Object.create(Math)
  math.random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296
  Function('require','Math','performance',code)(require,math,{now:()=>0})
  console.log(suite, 'passed')
}
