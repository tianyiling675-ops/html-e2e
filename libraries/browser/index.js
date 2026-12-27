const startChrome = require('./startChrome')
const { isStaleElementError, isDetached } = require('./elementPresence')

module.exports = { startChrome, isStaleElementError, isDetached }
