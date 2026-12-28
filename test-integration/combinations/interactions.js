const { expect } = require('chai')
const expectToThrow = require('expect-to-throw')
const { FIELD_VALUE } = require('./elements')
const { NAME, FINDS_AND_USES_IT, DOES_NOT_FIND_IT, FINDS_IT_BUT_CANNOT_WRITE_IN_IT, CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN } = require('./situations')

const HIDDEN = `"${NAME}" is on the page but hidden`

const NEW_VALUE = 'new value'

const interactions = [
  {
    name: 'doAction',
    on: 'action',
    [FINDS_AND_USES_IT]: async user => {
      await user.doAction(NAME)
      expect(await user.get('result'), `Doing "${NAME}" should take effect once the page has finished loading`).to.equal('clicked')
    },
    [DOES_NOT_FIND_IT]: user => expectToThrow(`"${NAME}" not found`, () => user.doAction(NAME)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: user => expectToThrow(HIDDEN, () => user.doAction(NAME))
  },
  {
    name: 'mustBeAbleTo',
    on: 'action',
    [FINDS_AND_USES_IT]: user => user.mustBeAbleTo(NAME),
    [DOES_NOT_FIND_IT]: user => expectToThrow(`User is not able to ${NAME}`, () => user.mustBeAbleTo(NAME)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: user => expectToThrow(HIDDEN, () => user.mustBeAbleTo(NAME))
  },
  {
    name: 'get',
    on: 'field',
    [FINDS_AND_USES_IT]: async user => {
      expect(await user.get(NAME), `Reading "${NAME}" should give what the field shows once the page has finished loading`).to.equal(FIELD_VALUE)
    },
    [DOES_NOT_FIND_IT]: user => expectToThrow(`Property "${NAME}" not found`, () => user.get(NAME)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: user => expectToThrow(HIDDEN, () => user.get(NAME))
  },
  {
    name: 'set',
    on: 'field',
    [FINDS_AND_USES_IT]: async user => {
      await user.set(NAME, NEW_VALUE)
      expect(await user.get(NAME), `What the user writes in "${NAME}" should stay in the field`).to.equal(NEW_VALUE)
    },
    [DOES_NOT_FIND_IT]: user => expectToThrow(`Property "${NAME}" not found`, () => user.set(NAME, NEW_VALUE)),
    [CANNOT_USE_IT_BECAUSE_IT_IS_HIDDEN]: user => expectToThrow(HIDDEN, () => user.set(NAME, NEW_VALUE)),
    [FINDS_IT_BUT_CANNOT_WRITE_IN_IT]: user => expectToThrow(`User is not able to write in "${NAME}"`, () => user.set(NAME, NEW_VALUE))
  }
]

module.exports = { interactions }
