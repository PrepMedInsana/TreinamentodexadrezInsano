import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = new URL('../dist/', import.meta.url)
const dependencies = [
  'chess.js',
  '@supabase/supabase-js',
  '@supabase/auth-js',
  '@supabase/postgrest-js',
  '@supabase/realtime-js',
  '@supabase/phoenix',
  '@supabase/storage-js',
  '@supabase/functions-js',
  'iceberg-js',
  'tslib',
  'cm-chessboard',
  '@mliebelt/pgn-parser',
  'lucide',
  '@fontsource-variable/manrope',
  '@fontsource-variable/archivo',
  '@fontsource/dm-mono',
]
const licenseTexts = await Promise.all(
  dependencies.map(async (name) => {
    const suffix = name === 'tslib' ? '.txt' : name === '@supabase/phoenix' ? '.md' : ''
    const license = await readFile(
      new URL('../node_modules/' + name + '/LICENSE' + suffix, import.meta.url),
      'utf8',
    )
    return '=== ' + name + ' ===\n' + license.trim()
  }),
)
const credits = await readFile(new URL('../CREDITOS.md', import.meta.url), 'utf8')
await writeFile(new URL('CREDITOS.txt', dist), credits + '\n\n' + licenseTexts.join('\n\n'))
const files = (await readdir(dist, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => relative(fileURLToPath(dist), join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .sort()
const hash = createHash('sha256')
const template = await readFile(new URL('./sw-template.js', import.meta.url), 'utf8')
hash.update(template)
for (const file of files) hash.update(file).update(await readFile(new URL(file, dist)))
await writeFile(
  new URL('sw.js', dist),
  template
    .replace('__CACHE_VERSION__', hash.digest('hex').slice(0, 16))
    .replace('__PRECACHE_FILES__', JSON.stringify(files)),
)
