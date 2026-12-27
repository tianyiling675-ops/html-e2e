function isStaleElementError (error) {
  return error.name === 'StaleElementReferenceError'
}

async function isDetached (element) {
  try {
    await element.isEnabled()
    return false
  } catch (error) {
    if (isStaleElementError(error)) return true
    throw error
  }
}

module.exports = { isStaleElementError, isDetached }
