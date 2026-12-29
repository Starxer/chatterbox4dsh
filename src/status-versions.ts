import { readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'

function version(file: string | URL, name: string): string {
  try {
    const pkg = JSON.parse(readFileSync(file, 'utf8'))
    if (pkg.name === name && typeof pkg.version === 'string') return pkg.version
  } catch { /* Missing metadata must not break /status. */ }
  return '—'
}

// Resolve from the running launcher, never the plugin's development SDK.
export function hostVersion(entry = process.argv[1]): string {
  if (!entry) return '—'
  try {
    const boot = createRequire(realpathSync(entry)).resolve('@deepseek-ai/dsh-app-boot')
    return version(resolve(dirname(boot), '../package.json'), '@deepseek-ai/dsh-app-boot')
  } catch { return '—' }
}

export const statusVersions = `DSH ${hostVersion()} · Chatterbox4DSH ${version(new URL('../package.json', import.meta.url), '@starxer/chatterbox4dsh')}`
