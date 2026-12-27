const { expect } = require('chai')
const { By } = require('selenium-webdriver')
const startChrome = require('./Chrome')
const { isDetached } = require('./elementPresence')

describe('knowing whether an element is still on the page', function () {
  let chrome, button

  this.beforeEach(async function () {
    chrome = await startChrome()
    await chrome.driver.get('data:text/html,<button id="save">save</button>')
    button = await chrome.driver.findElement(By.id('save'))
  })

  this.afterEach(async function () {
    await chrome.quit().catch(() => {})
  })

  it('tells that an element is still on the page', async function () {
    expect(await isDetached(button)).to.equal(false)
  })

  it('tells that an element was removed from the page', async function () {
    await chrome.driver.executeScript('document.getElementById("save").remove()')

    expect(await isDetached(button)).to.equal(true)
  })

  it('does not hide other browser errors', async function () {
    await chrome.quit()

    const outcome = await isDetached(button).catch(error => error)

    expect(outcome, 'A browser error other than a replaced element should reach the caller').to.be.instanceOf(Error)
  })
})
