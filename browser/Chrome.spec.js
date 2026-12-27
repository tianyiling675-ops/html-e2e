const { expect } = require('chai')
const fs = require('node:fs')
const os = require('node:os')
const expectToThrow = require('expect-to-throw')
const startChrome = require('./Chrome')

describe('starting Chrome', function () {
  it('opens a browser that can load pages', async function () {
    const chrome = await startChrome()

    await chrome.driver.get('data:text/html,<title>hola</title>')

    expect(await chrome.driver.getTitle()).to.equal('hola')
    await chrome.quit()
  })

  it('leaves no profile folder behind once it is closed', async function () {
    const foldersBefore = profileFolders()

    const chrome = await startChrome()
    await chrome.quit()

    expect(profileFolders(), 'Closing Chrome should remove the profile folder it created').to.deep.equal(foldersBefore)
  })

  it('gives up after retrying when Chrome cannot start, leaving no profile folders behind', async function () {
    const foldersBefore = profileFolders()

    await expectToThrow(async function () {
      await startChrome({ binary: '/nonexistent/chrome' })
    })

    expect(profileFolders(), 'Failed attempts should not leave profile folders behind').to.deep.equal(foldersBefore)
  })

  function profileFolders () {
    return fs.readdirSync(os.tmpdir()).filter(name => name.startsWith(startChrome.PROFILE_PREFIX)).sort()
  }
})
