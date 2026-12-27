const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const nextVersion = require('./nextVersion')

// The CI runs this from the package root, like the npm and git commands below
const packageName = JSON.parse(fs.readFileSync('package.json', 'utf8')).name
const published = run('npm', ['view', packageName, 'version'])
const commitMessages = commitMessagesSince(published)
const version = nextVersion({ published, commitMessages })

run('npm', ['version', version, '--no-git-tag-version', '--allow-same-version'])
console.log(`Published ${published}, ${commitMessages.length} commits since then → ${version}`)
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`)

function commitMessagesSince (tag) {
  const range = tagExists(tag) ? `${tag}..HEAD` : 'HEAD^!'
  return run('git', ['log', range, '--format=%B%x00']).split('\0').map(m => m.trim()).filter(Boolean)
}

function tagExists (tag) {
  try {
    run('git', ['rev-parse', '--verify', '--quiet', `refs/tags/${tag}`])
    return true
  } catch {
    return false
  }
}

function run (command, args) {
  return execFileSync(command, args, { encoding: 'utf8' }).trim()
}
