// A local, single-file review build. The deployed PWA stays in dist/.
import { mkdir, readFile, writeFile } from 'node:fs/promises'

const load = (path) => readFile('dist' + path, 'utf8')
const uri = async (path, type) =>
  'data:' + type + ';base64,' + (await readFile('dist' + path)).toString('base64')
let html = await load('/index.html')
const script = html.match(/<script [^>]*src="([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/)
if (!script || !style) throw new Error('Compiled entry assets missing')
let js = await load(script[1])
let css = await load(style[1])
for (const [, file] of css.matchAll(/url\(["']?(\/[^'")]+)["']?\)/g)) {
  css = css.replaceAll(file, await uri(file, file.endsWith('.svg') ? 'image/svg+xml' : 'font/woff2'))
}
const fox = await uri('/fox.svg', 'image/svg+xml')
js = js.replaceAll('/fox.svg', fox).replaceAll('</script', '<\\/script')
html = html
  .replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>\s*/g, '')
  .replaceAll('/fox.svg', fox)
  .replace(script[0], '')
  .replace(style[0], () => '<style>' + css + '</style>')
  .replace('</body>', () => '<script type="module">' + js + '</script></body>')
await mkdir('review', { recursive: true })
await writeFile('review/Study Buddy.html', html)
