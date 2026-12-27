const { describe, it, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const script = path.join(__dirname, 'prepareVersion.js')

const published = '2.3.10'

const examples = [
  { rule: 'publishes a patch for any change', commits: ['Update dependency mocha to v12'], expected: '2.3.11' },
  { rule: 'publishes a minor when a commit asks for it with #minor', commits: ['fix typo', 'add getAll #minor'], expected: '2.4.0' },
  { rule: 'publishes a minor for a conventional feat commit', commits: ['feat: add getAll method'], expected: '2.4.0' },
  { rule: 'publishes a minor for a conventional feat commit with scope', commits: ['feat(table): read rows'], expected: '2.4.0' },
  { rule: 'publishes a major when a commit asks for it with #major', commits: ['drop old api #major'], expected: '3.0.0' },
  { rule: 'publishes a major for a breaking change', commits: ['feat: new api\n\nBREAKING CHANGE: get renamed'], expected: '3.0.0' },
  { rule: 'does not publish a major for words that only contain "major"', commits: ['group all non-major updates'], expected: '2.3.11' },
  { rule: 'does not publish a minor for words that only contain "feat"', commits: ['defeat flaky test'], expected: '2.3.11' },
  { rule: 'does not publish a major when the description only mentions #major', commits: ['ci: publish\n\nVersion rules: #major or BREAKING CHANGE for major'], expected: '2.3.11' },
  { rule: 'does not publish a minor when the description only mentions #minor', commits: ['ci: publish\n\nVersion rules: #minor or feat: for minor'], expected: '2.3.11' }
]

describe('preparing the version to publish in CI', function () {
  let repo

  beforeEach(function () { repo = PackageRepository() })
  afterEach(function () { repo.remove() })

  for (const { rule, commits, expected } of examples) {
    it(rule, function () {
      repo.commit('published version')
      repo.tag(published)
      commits.forEach(message => repo.commit(message))

      const result = repo.prepareVersion({ published })

      assert.strictEqual(result.packageVersion, expected,
        `With commits ${JSON.stringify(commits)} since ${published}, package.json should carry ${expected}, but it carries ${result.packageVersion}`)
      assert.strictEqual(result.output, `version=${expected}\n`, 'CI should receive the version to tag')
    })
  }

  it('looks only at the last commit when the published version has no tag', function () {
    repo.commit('feat: something already published')
    repo.commit('fix typo')

    const result = repo.prepareVersion({ published })

    assert.strictEqual(result.packageVersion, '2.3.11', 'Without a tag, only the last commit should decide the version')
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
