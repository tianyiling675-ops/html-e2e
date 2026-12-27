const { describe, it } = require('node:test')
const assert = require('node:assert')
const nextVersion = require('./nextVersion')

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

describe(`next version to publish after ${published}`, function () {
  for (const { rule, commits, expected } of examples) {
    it(rule, function () {
      const actual = nextVersion({ published, commitMessages: commits })
      assert.strictEqual(actual, expected,
        `With commits ${JSON.stringify(commits)} the published version should be ${expected}, but it would be ${actual}`)
    })
  }
})
