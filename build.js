'use strict'

const fs = require('node:fs')
const path = require('node:path')

const root = __dirname
const readText = (...parts) => fs.readFileSync(path.join(root, ...parts), 'utf8')
const readDataUri = (mime, ...parts) => {
  const buf = fs.readFileSync(path.join(root, ...parts))
  return `data:${mime};base64,${buf.toString('base64')}`
}

const sections = ['phenomena', 'people', 'process', 'expression']
const readJson = name => JSON.parse(readText('content', `${name}.json`))
const library = {
  entries: sections.flatMap(readJson),
  prompts: readJson('prompts'),
  scenes: readJson('scenes'),
  sources: readJson('sources'),
}

const markUri = readDataUri('image/svg+xml', 'src', 'mark.svg')
const fontUri = readDataUri('font/woff', 'src', 'heading.woff')
const egretUri = readDataUri('image/png', 'src', 'egret.png')

const css = readText('src', 'style.css')
  .replace(/url\(['"]?heading\.woff['"]?\)/g, `url('${fontUri}')`)
  .replace(/url\(['"]?egret\.png['"]?\)/g, `url('${egretUri}')`)

const coreJs = readText('src', 'core.js')
const appJs = readText('src', 'app.js').replace(/src="mark\.svg"/g, `src="${markUri}"`)
const wordsJs =
  'const library=' +
  JSON.stringify(library)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029') +
  ';\n'

if (/<\/style/i.test(css)) throw new Error('CSS contains closing </style> tag')
for (const [name, code] of [
  ['core.js', coreJs],
  ['app.js', appJs],
]) {
  if (/<\/script/i.test(code)) throw new Error(`${name} contains closing </script> tag`)
}

const csp =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; object-src 'none'; connect-src 'none'; base-uri 'none'"

const html = readText('src', 'index.html')
  .replace(
    /<meta http-equiv="Content-Security-Policy"[^>]*>/,
    `<meta http-equiv="Content-Security-Policy" content="${csp}">`,
  )
  .replace('href="mark.svg"', `href="${markUri}"`)
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script src="words.js"></script>', () => `<script>\n${wordsJs}</script>`)
  .replace('<script src="core.js"></script>', () => `<script>\n${coreJs}\n</script>`)
  .replace('<script src="app.js"></script>', () => `<script>\n${appJs}\n</script>`)

const outPath = path.join(root, 'index.html')
fs.writeFileSync(outPath, html, 'utf8')
console.log(`Built ${path.relative(process.cwd(), outPath)} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`)
