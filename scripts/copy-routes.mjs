import fs from 'node:fs'
import path from 'node:path'

const distDir = path.resolve('dist')
const indexHtml = path.join(distDir, 'index.html')

if (!fs.existsSync(indexHtml)) {
  console.error('dist/index.html not found')
  process.exit(1)
}

const routes = [
  'automations',
  'plugins',
  'hub/legal/terms-of-service',
]

const html = fs.readFileSync(indexHtml, 'utf8')

for (const route of routes) {
  const targetDir = path.join(distDir, route)
  fs.mkdirSync(targetDir, { recursive: true })
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8')
}

console.log(`Generated static route entrypoints for: ${routes.join(', ')}`)
