import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const tracked = execFileSync('git', ['ls-files', '-z'], {encoding:'utf8'}).split('\0').filter(Boolean)
test('public files have no account state, private paths or local packages', () => {
  for (const file of tracked) {
    assert.doesNotMatch(file, /(^|\/)(\.env|\.local|cookies|\.douyin|node_modules|out\/|dist\/)|\.(pem|key|zip|har|log)$/i)
    if (!/\.(md|js|mjs|html|json|yml|css|sh|py)$/.test(file)) continue
    const source = readFileSync(file, 'utf8')
    assert.doesNotMatch(source, /\/Users\/[a-z][^/]*\/|gh[pousr]_[a-z0-9]{30}|-----BEGIN [A-Z ]*PRIVATE KEY-----|github_pat_[a-z0-9_]{20}/i, file)
  }
})
test('all project links resolve in a fresh checkout', () => {
  for (const file of tracked.filter(f => f.endsWith('.md'))) {
    const text = readFileSync(file, 'utf8')
    for (const [,ref] of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^https:\/\/|^#/.test(ref)) continue
      const target = path.posix.join(path.dirname(file), decodeURIComponent(ref.split('#')[0]))
      const present=tracked.includes(target)||tracked.some(item=>item.startsWith(target.replace(/\/$/,'')+'/'))
      assert.ok(present && existsSync(target), file + ' -> ' + target)
    }
  }
})
