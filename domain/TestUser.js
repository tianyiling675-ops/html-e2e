const { asyncFindAll } = require('async-javascript')
const { By } = require('selenium-webdriver')
const { startChrome, isStaleElementError, isDetached } = require('../libraries/browser')
const RecreatedElements = require('./RecreatedElements')

const STABILITY_PERIOD_MS = 200
const STABILITY_POLL_MS = 25
const STABILITY_TIMEOUT_MS = 10000

function sleep (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function findNotingRecreations ({ find, noteRecreation, deadline }) {
  while (true) {
    try {
      return await find()
    } catch (error) {
      if (!isStaleElementError(error) || Date.now() >= deadline) throw error
      noteRecreation()
      await sleep(STABILITY_POLL_MS)
    }
  }
}

async function staysAttached (element) {
  const end = Date.now() + STABILITY_PERIOD_MS
  while (Date.now() < end) {
    if (await isDetached(element)) return false
    await sleep(STABILITY_POLL_MS)
  }
  return !await isDetached(element)
}

async function typeInto (input, value) {
  await input.clear()
  await input.sendKeys(value)
}

async function isVisibleToUser(element) {
  const displayed = await element.isDisplayed()
  if (!displayed) return false
  const rect = await element.getRect()
  return rect.width > 1 || rect.height > 1
}

function makeRowObject (rowElement, headers) {
  return {
    get: async function (property) {
      const columnIndex = headers.indexOf(property.trim().toLowerCase())
      const cells = await rowElement.findElements(By.css('td'))
      const cell = cells[columnIndex]
      const inputs = await cell.findElements(By.css('input'))
      if (inputs.length > 0) return inputs[0].getAttribute('value')
      return cell.getText()
    },
    set: async function (property, value) {
      const columnIndex = headers.indexOf(property.trim().toLowerCase())
      const cells = await rowElement.findElements(By.css('td'))
      const inputs = await cells[columnIndex].findElements(By.css('input'))
      await inputs[0].clear()
      await inputs[0].sendKeys(value)
    },
    doAction: async function (text) {
      const buttons = await rowElement.findElements(By.css('button'))
      for (const button of buttons) {
        if ((await button.getText()).trim().toLowerCase() === text.trim().toLowerCase()) {
          return button.click()
        }
      }
      const links = await rowElement.findElements(By.css('a'))
      for (const link of links) {
        if ((await link.getText()).trim().toLowerCase() === text.trim().toLowerCase()) {
          return link.click()
        }
      }
      throw new Error(`Action "${text}" not found in row`)
    }
  }
}

async function getTableHeaders (table) {
  const headers = await table.findElements(By.css('thead th'))
  const texts = []
  for (const header of headers) {
    texts.push((await header.getText()).trim().toLowerCase())
  }
  return texts
}

async function getListItems (list) {
  const items = await list.findElements(By.css('li'))
  const texts = []
  for (const item of items) {
    texts.push(await item.getText())
  }
  return texts
}

module.exports = async function (testUserOptions) {
  const { showBrowser } = testUserOptions ?? {}
  let closed = false
  const recreatedElements = RecreatedElements()

  const chrome = await startChrome({ showBrowser })
  const driver = chrome.driver

  const instance = Object.freeze({
    open,
    mustBeAbleTo,
    get,
    getValueFor: get,
    set,
    setValueFor: set,
    doAction,
    getAll,
    close
  })

  async function open (url) {
    await driver.get(url)
  }

  async function doAction (description) {
    await waitFor(noRunningProgress.bind(this))
    const option = await stableElement({
      find: () => findActionFor(description),
      name: description,
      interaction: 'click'
    })

    if (!option) throw new Error(`"${description}" not found`)

    await clickUntilItTakes(option, description)
  }

  // A click only happens if the button pressed is the one released. When the
  // page replaces it on press, a person sees nothing happen and clicks again.
  async function clickUntilItTakes (option, description) {
    const deadline = Date.now() + STABILITY_TIMEOUT_MS
    let element = option
    await press(element)
    while (await isDetached(element) && Date.now() < deadline) {
      await release()
      recreatedElements.note({ name: description, interaction: 'click' })
      element = await stableElement({ find: () => findActionFor(description), name: description, interaction: 'click' })
      if (!element) throw new Error(`"${description}" not found`)
      await press(element)
    }
    await release()
  }

  function press (element) {
    return driver.actions().move({ origin: element }).press().perform()
  }

  function release () {
    return driver.actions().release().perform()
  }

  function findActionFor (description) {
    return Promise.race([
      waitFor(getActionButtonFor.bind(this, description)),
      waitFor(getActionInputFor.bind(this, description)),
      waitFor(getActionLinkFor.bind(this, description))
    ])
  }

  // A person waits until the page stops changing before acting on it; acting
  // earlier would hide from the test what a real user would experience.
  async function stableElement ({ find, name, interaction }) {
    const noteRecreation = () => recreatedElements.note({ name, interaction })
    const deadline = Date.now() + STABILITY_TIMEOUT_MS
    while (true) {
      const element = await findNotingRecreations({ find, noteRecreation, deadline })
      if (!element || Date.now() >= deadline || await staysAttached(element)) return element
      noteRecreation()
    }
  }

  async function noRunningProgress(){
    const progressTags = await driver.findElements(By.css('progress'))
    return (progressTags.length == 0)
  }

  async function set (property, value) {
    await waitFor(noRunningProgress.bind(this))
    await writeUntilItStays(property, value)
  }

  // A person whose text vanishes because the field was replaced types it again
  // in the new field; the replacement itself is still a defect to report.
  async function writeUntilItStays (property, value) {
    const deadline = Date.now() + STABILITY_TIMEOUT_MS
    let input = await stablePropertyInput(property, 'write')
    if (await cannotBeWritten(input)) throw new Error(`User is not able to write in "${property}"`)
    await typeInto(input, value)
    while (await isDetached(input) && Date.now() < deadline) {
      recreatedElements.note({ name: property, interaction: 'write' })
      input = await stablePropertyInput(property, 'write')
      await typeInto(input, value)
    }
  }

  async function get (property) {
    await waitFor(noRunningProgress.bind(this))
    const relatedInput = await stablePropertyInput(property, 'read')
    return relatedInput.getAttribute('value')
  }

  async function getInputLookingForLabels(property){
    let relatedInput

    const labels = await driver.findElements(By.css('label'))
    const propertyLabels = await asyncFindAll(labels, async function (label) {
      const labelText = await label.getText()
      return labelText.toLowerCase().replace(':', '') == property.toLowerCase()
    })

    if (propertyLabels.length > 0){
      const propertyLabel = propertyLabels[0]
      const relatedInputId = await propertyLabel.getAttribute('for')
      var relatedInputs = await driver.findElements(By.id(relatedInputId))
      if (relatedInputs.length == 0) {
        const propertyLabelText = await propertyLabel.getText()
        throw new Error(`Missing input field for label "${propertyLabelText}"`)
      }

      relatedInput = relatedInputs[0]
    }

    return relatedInput
  }

  async function getInputLookingForPlaceholders(property){
    let relatedInput
    // Look for placeholders in inputs
    const inputs = await driver.findElements(By.css('input'))
    var relatedInputs = await asyncFindAll(inputs, async function (input) {
      const inputType = await input.getAttribute('type')
      if (inputType == 'text' || inputType == 'password') {
        const inputPlaceholder = await input.getAttribute('placeholder')
        return inputPlaceholder.toLowerCase().trim().replace('...', '') == property.toLowerCase()
      }
    })

    if (relatedInputs.length == 0){
      //Look for placeholders in textarea
      const textAreas = await driver.findElements(By.css('textarea'))
      relatedInputs = await asyncFindAll(textAreas, async function (textarea) {
          const inputPlaceholder = await textarea.getAttribute('placeholder')
          return inputPlaceholder.toLowerCase().trim().replace('...', '') == property.toLowerCase()
      })

      if (relatedInputs.length > 0) relatedInput = relatedInputs[0]
    }else{
      relatedInput = relatedInputs[0]
    }

    return relatedInput
  }

  function stablePropertyInput (property, interaction) {
    return stableElement({ find: () => getPropertyInput(property), name: property, interaction })
  }

  async function getPropertyInput (property) {
    const relatedInput = await waitFor(() => findPropertyInput(property))
    if (!relatedInput) throw new Error(`Property "${property}" not found`)
    return relatedInput
  }

  async function findPropertyInput (property) {
    return await getInputLookingForLabels(property) ?? await getInputLookingForPlaceholders(property)
  }

  async function waitFor (fn) {
    try {
      return await driver.wait(async function () {
        return fn()
      }, 5000)
    } catch (e) {
      if (e.name != 'TimeoutError') throw e
    }
  }

  async function attributeHasValue({element, attribute, value}){
    const attributeValue = await element.getAttribute(attribute)
    if (!attributeValue) return false
    return attributeValue.toLowerCase().trim() == value.toLowerCase()
  }

  async function cannotBeWritten (input) {
    return await isDisabled(input) || await input.getAttribute('readonly') !== null
  }

  async function isDisabled(element){
    const attributeValue = await element.getAttribute('disabled')
    if (attributeValue) return true
  }

  async function getActionButtonFor (description) {
    const buttons = await driver.findElements(By.css('button'))
    const buttonOptions = await asyncFindAll(buttons, async function (button) {
      if (!await isVisibleToUser(button)) return false
      if (await isDisabled(button)) return false

      const buttonText = await button.getText()
      if (buttonText.toLowerCase().trim() == description.toLowerCase().trim()) return true

      if (await attributeHasValue({element: button, attribute: 'title', value: description})) return true
    })

    return buttonOptions[0]
  }

  async function getActionLinkFor (description) {
    const links = await driver.findElements(By.css('a'))
    const linkOptions = await asyncFindAll(links, async function (link) {
      if (!await isVisibleToUser(link)) return false
      if (await isDisabled(link)) return false

      const linkText = await link.getText()
      if (linkText.toLowerCase().trim() == description.toLowerCase().trim()) return true

      if (await attributeHasValue({element: link, attribute: 'title', value: description})) return true
    })

    return linkOptions[0]
  }

  async function getActionInputFor (description) {
    const inputs = await driver.findElements(By.css('input'))
    const inputOptions = await asyncFindAll(inputs, async function (input) {
      const inputType = await input.getAttribute('type')
      if (inputType == 'button' || inputType == 'submit') {
        if (!await isVisibleToUser(input)) return false
        if (await isDisabled(input)) return false
        if (await attributeHasValue({element: input, attribute: 'value', value: description})) return true
        if (await attributeHasValue({element: input, attribute: 'title', value: description})) return true
      }
    })

    return inputOptions[0]
  }

  async function getAll (label) {
    if (label) {
      const matchingTable = await findTableByCaption(label)
      if (matchingTable) {
        const headers = await getTableHeaders(matchingTable)
        const rows = await matchingTable.findElements(By.css('tbody tr'))
        return rows.map(row => makeRowObject(row, headers))
      }
    }

    const lists = await driver.findElements(By.css('ul, ol'))

    if (!label) {
      if (lists.length === 0) throw new Error('No list found')
      if (lists.length > 1) throw new Error('Multiple lists found, please specify a label')
      return getListItems(lists[0])
    }

    const matchingList = await findListByLabel(lists, label)
    if (matchingList) return getListItems(matchingList)

    throw new Error(`"${label}" not found`)
  }

  async function findTableByCaption (label) {
    const tables = await driver.findElements(By.css('table'))
    for (const table of tables) {
      const captions = await table.findElements(By.css('caption'))
      if (captions.length > 0) {
        const caption = captions[0]
        if (!await isVisibleToUser(caption)) continue
        const captionText = await caption.getText()
        if (captionText.trim().toLowerCase() === label.trim().toLowerCase()) return table
      }
    }
    return null
  }

  async function findListByLabel (lists, label) {
    for (const list of lists) {
      const heading = await driver.executeScript(`
        let sibling = arguments[0].previousElementSibling
        while (sibling) {
          if (/^H[1-6]$/.test(sibling.tagName)) return sibling
          sibling = sibling.previousElementSibling
        }
        return null
      `, list)

      if (heading) {
        if (!await isVisibleToUser(heading)) continue
        const headingText = await heading.getText()
        if (headingText.trim().toLowerCase() === label.trim().toLowerCase()) return list
      }
    }
    return null
  }

  async function mustBeAbleTo (description) {
    await waitFor(noRunningProgress.bind(this))
    const option = await stableElement({
      find: () => findActionFor(description),
      name: description,
      interaction: 'check'
    })

    if (!option) throw new Error(`User is not able to ${description}`)
  }

  async function close () {
    if (closed) return
    closed = true
    await chrome.quit()
    const report = recreatedElements.report()
    if (report) throw new Error(report)
  }

  return instance
}
