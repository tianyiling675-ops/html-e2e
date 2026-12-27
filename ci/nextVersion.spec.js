const { describe, it } = require('node:test')
const assert = require('node:assert')
const nextVersion = require('./nextVersion')

describe('next version to publish', function () {
  function expectNextVersion ({ published = '2.3.10', commitMessages = ['any change'], expected }) {
    const actual = nextVersion({ published, commitMessages })
    assert.strictEqual(actual, expected,
      `After ${published} with commits ${JSON.stringify(commitMessages)} the published version should be ${expected}, but it would be ${actual}`)
  }

  it('publishes a patch for any change', function () {
    expectNextVersion({ published: '2.3.10', commitMessages: ['Update dependency mocha to v12'], expected: '2.3.11' })
  })

  it('publishes a minor when a commit asks for it with #minor', function () {
    expectNextVersion({ published: '2.3.10', commitMessages: ['fix typo', 'add getAll #minor'], expected: '2.4.0' })
  })

  it('publishes a minor for a conventional feat commit', function () {
    expectNextVersion({ published: '2.3.10', commitMessages: ['feat: add getAll method'], expected: '2.4.0' })
  })

  it('publishes a minor for a conventional feat commit with scope', function () {
    expectNextVersion({ published: '2.3.10', commitMessages: ['feat(table): read rows'], expected: '2.4.0' })
  })

  it('publishes a major when a commit asks for it with #major', function () {
    expectNextVersion({ published: '2.3.10', commitMessages: ['drop old api #major'], expected: '3.0.0' })
  })

  it('publishes a major for a breaking change', function () {
    expectNextVersion({ published: '2.3.10', commitMessages: ['feat: new api\n\nBREAKING CHANGE: get renamed'], expected: '3.0.0' })
  })

  it('does not publish a major for words that only contain "major"', function () {
    expectNextVersion({ published: '2.3.10', commitMessages: ['group all non-major updates'], expected: '2.3.11' })
  })

  it('does not publish a minor for words that only contain "feat"', function () {
    expectNextVersion({ published: '2.3.10', commitMessages: ['defeat flaky test'], expected: '2.3.11' })
  })
})
