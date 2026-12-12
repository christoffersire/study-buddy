import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const paths = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => (f.parentPath.slice(4) + '/' + f.name).replaceAll('\\', '/'))
  .sort()
const digest = createHash('sha256')
const template = await readFile('scripts/sw.template.js', 'utf8')
digest.update(template)
for (const path of paths) digest.update(path).update(await readFile('dist' + path))
await writeFile(
  'dist/sw.js',
  template
    .replace('__REV__', digest.digest('hex').slice(0, 16))
    .replace('__FILES__', JSON.stringify(paths)),
)
