module.exports = function nextVersion ({ published, commitMessages }) {
  const [major, minor, patch] = published.split('.').map(Number)
  const level = releaseLevel(commitMessages)
  if (level === 'major') return `${major + 1}.0.0`
  if (level === 'minor') return `${major}.${minor + 1}.0`
  return `${major}.${minor}.${patch + 1}`
}

function releaseLevel (commitMessages) {
  if (commitMessages.some(asksForMajor)) return 'major'
  if (commitMessages.some(asksForMinor)) return 'minor'
  return 'patch'
}

function asksForMajor (message) {
  return /(^|\s)#major\b/.test(message) || /^BREAKING CHANGE:/m.test(message)
}

function asksForMinor (message) {
  return /(^|\s)#minor\b/.test(message) || /^feat(\([^)]*\))?!?:/m.test(message)
}
