const { describe, it, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const script = path.join(__dirname, 'prepareVersion.js')

describe('preparing the version to publish in CI', function () {
  let repo

  beforeEach(function () { repo = PackageRepository() })
  afterEach(function () { repo.remove() })

  it('applies the next version computed from the commits since the published one', function () {
    repo.commit('first version')
    repo.tag('1.2.3')
    repo.commit('feat: add getAll')

    const result = repo.prepareVersion({ published: '1.2.3' })

    assert.strictEqual(result.packageVersion, '1.3.0', 'package.json should carry the version to publish')
    assert.strictEqual(result.output, 'version=1.3.0\n', 'CI should receive the version to tag')
  })

  it('looks only at the last commit when the published version has no tag', function () {
    repo.commit('feat: something already published')
    repo.commit('fix typo')

    const result = repo.prepareVersion({ published: '1.2.3' })

    assert.strictEqual(result.packageVersion, '1.2.4', 'Without a tag, only the last commit should decide the version')
  })
})

function PackageRepository () {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prepare-version-'))
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' })
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'some-package', version: '0.0.0' }))
  git('init', '-q')
  git('config', 'user.email', 'ci@example.com')
  git('config', 'user.name', 'CI')

  return {
    commit (message) { git('commit', '-q', '--allow-empty', '-m', message) },
    tag (name) { git('tag', name) },
    prepareVersion ({ published }) {
      const output = path.join(dir, 'github-output')
      execFileSync(process.execPath, [script], {
        cwd: dir,
        env: { ...process.env, PATH: `${npmPublishing(published)}${path.delimiter}${process.env.PATH}`, GITHUB_OUTPUT: output },
        encoding: 'utf8'
      })
      return {
        packageVersion: JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version,
        output: fs.readFileSync(output, 'utf8')
      }
    },
    remove () { fs.rmSync(dir, { recursive: true, force: true }) }
  }

  // The registry is the only part replaced: it answers which version is published
  function npmPublishing (version) {
    const bin = path.join(dir, 'fake-bin')
    fs.mkdirSync(bin, { recursive: true })
    const realNpm = execFileSync('sh', ['-c', 'command -v npm'], { encoding: 'utf8' }).trim()
    fs.writeFileSync(path.join(bin, 'npm'), `#!/bin/sh\nif [ "$1" = "view" ]; then echo "${version}"; else exec "${realNpm}" "$@"; fi\n`, { mode: 0o755 })
    return bin
  }
}
