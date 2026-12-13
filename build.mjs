import { readFileSync, writeFileSync } from 'node:fs'
const read = name => readFileSync(new URL('src/' + name, import.meta.url), 'utf8')
// The free scan is written as ES modules so Node tools can import them directly.
// Each one is inlined as a scope of its own that returns its exports.
const inline = name => {
  const code = read('free/' + name + '.mjs'), names = [...code.matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1])
  return 'const ' + name + 'Part=(()=>{\n' + code.replace(/^export /gm, '') + 'return{' + names + '}})()\n'
}
const html = ['header.html','coach.js','cube.js','orientation.js','fast.js','view.js','scan.js','colors.js'].map(read).join('')
  + ['detect','lattice','fuse','decode'].map(inline).join('') + read('free.js') + read('footer.html')
const output = new URL('index.html', import.meta.url)
if (process.argv.includes('--check')) {
  if (readFileSync(output,'utf8') !== html) throw Error('Run node build.mjs to refresh index.html')
} else writeFileSync(output,html)
