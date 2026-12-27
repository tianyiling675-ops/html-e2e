const previousNodeEnv = process.env.NODE_ENV
process.env.NODE_ENV = 'test' // needed to get the install file from chromedriver/install
process.env.DETECT_CHROMEDRIVER_VERSION = true
const ChromedriverInstaller = require('chromedriver/install')
process.env.NODE_ENV = previousNodeEnv

const { Builder } = require('selenium-webdriver')
const chrome = require('selenium-webdriver/chrome')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const START_ATTEMPTS = 4
const RETRY_DELAY_MS = 200
const PROFILE_PREFIX = 'html-e2e-'
let isChromedriverInstalled = false

module.exports = async function startChrome ({ showBrowser = false, binary } = {}) {
  await ensureChromedriverIsInstalled()
  let lastError
  for (let attempt = 1; attempt <= START_ATTEMPTS; attempt++) {
    try {
      return await launch({ showBrowser, binary })
    } catch (error) {
      lastError = error
      if (attempt < START_ATTEMPTS) await sleep(RETRY_DELAY_MS)
    }
  }
  throw lastError
}

module.exports.PROFILE_PREFIX = PROFILE_PREFIX

async function ensureChromedriverIsInstalled () {
  if (isChromedriverInstalled) return
  await new ChromedriverInstaller().install()
  isChromedriverInstalled = true
}

async function launch ({ showBrowser, binary }) {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), PROFILE_PREFIX))
  const options = new chrome.Options()
  options.addArguments('--user-data-dir=' + profileDir)
  if (!showBrowser) options.addArguments('--headless')
  if (binary) options.setChromeBinaryPath(binary)
  try {
    const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build()
    return { driver, quit: () => quit(driver, profileDir) }
  } catch (error) {
    removeProfile(profileDir)
    throw error
  }
}

async function quit (driver, profileDir) {
  await driver.quit()
  removeProfile(profileDir)
}

function removeProfile (profileDir) {
  fs.rmSync(profileDir, { recursive: true, force: true })
}

function sleep (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
