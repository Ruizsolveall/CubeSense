import { readFileSync, writeFileSync } from 'node:fs'
const parts = ['header.html','coach.js','cube.js','orientation.js','fast.js','view.js','scan.js','colors.js','footer.html']
const html = parts.map(name => readFileSync(new URL('src/' + name, import.meta.url), 'utf8')).join('')
const output = new URL('index.html', import.meta.url)
if (process.argv.includes('--check')) {
  if (readFileSync(output,'utf8') !== html) throw Error('Run node build.mjs to refresh index.html')
} else writeFileSync(output,html)
