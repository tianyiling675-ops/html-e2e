const { expect } = require('chai')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { startChrome } = require('.')

describe('starting Chrome', function () {
  let profilesDir

  this.beforeEach(function () {
    profilesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'profiles-'))
  })

  this.afterEach(function () {
    fs.rmSync(profilesDir, { recursive: true, force: true })
  })

  it('opens a browser that can load pages', async function () {
    const chrome = await startChrome({ profilesDir })

    await chrome.driver.get('data:text/html,<title>hola</title>')

    expect(await chrome.driver.getTitle()).to.equal('hola')
    await chrome.quit()
  })

  it('leaves no profile behind once it is closed', async function () {
    const chrome = await startChrome({ profilesDir })
    await chrome.quit()

    expect(fs.readdirSync(profilesDir), 'Closing Chrome should remove the profile it created').to.be.empty
  })

  it('tries several times before giving up when Chrome cannot start, leaving no profiles behind', async function () {
    const outcome = await startChrome({ binary: '/nonexistent/chrome', attempts: 3, profilesDir }).catch(error => error)

    expect(outcome, 'Starting a Chrome that does not exist should fail').to.be.instanceOf(Error)
    expect(outcome.message).to.include('Chrome could not start after 3 attempts')
    expect(fs.readdirSync(profilesDir), 'Failed attempts should not leave profiles behind').to.be.empty
  })
})
