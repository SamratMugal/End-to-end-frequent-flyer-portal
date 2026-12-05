import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const rootDir = path.resolve(__dirname, '..')
const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm'

const children = []
let shuttingDown = false

function startProcess(label, args) {
  const child = spawn(npmBin, args, {
    cwd: rootDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })

  child.on('exit', (code) => {
    if (!shuttingDown) {
      shuttingDown = true
      for (const other of children) {
        if (other !== child && !other.killed) {
          other.kill()
        }
      }
      process.exit(code ?? 0)
    }
  })

  children.push(child)
  console.log(`[dev] Started ${label}`)
}

process.on('SIGINT', () => {
  shuttingDown = true
  for (const child of children) {
    if (!child.killed) child.kill('SIGINT')
  }
  process.exit(0)
})

process.on('SIGTERM', () => {
  shuttingDown = true
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM')
  }
  process.exit(0)
})

startProcess('Backend API (port 4000)', ['--prefix', 'server', 'run', 'dev'])
startProcess('Frontend Vite (port 5173)', ['run', 'dev:client'])
