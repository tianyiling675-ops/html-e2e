const NAME_HOLDER_ID = 'name-holder'
const CONTROL_ID = 'control'
const FIELD_VALUE = '18'
const MARK_CLICKED = "document.getElementById('result').value = document.querySelector('progress') ? 'clicked while loading' : 'clicked'"

const actions = [
  action({
    description: 'button',
    nameIsIn: 'innerText',
    html: ({ name, attributes }) => `<button ${attributes}>${name}</button>`
  }),
  action({
    description: 'input button',
    nameIsIn: 'value',
    html: ({ name, attributes }) => `<input type="button" ${attributes} value="${name}">`
  }),
  action({
    description: 'input submit',
    nameIsIn: 'value',
    html: ({ name, attributes }) => `<input type="submit" ${attributes} value="${name}">`
  }),
  action({
    description: 'link',
    nameIsIn: 'innerText',
    html: ({ name, attributes }) => `<a href="#" ${attributes}>${name}</a>`
  })
]

const fields = [
  fieldNamedByLabel({ type: 'text' }),
  fieldNamedByPlaceholder({ type: 'text' }),
  fieldNamedByLabel({ type: 'textarea' }),
  fieldNamedByPlaceholder({ type: 'textarea' }),
  fieldNamedByLabel({ type: 'password' }),
  fieldNamedByPlaceholder({ type: 'password' })
]

function action ({ description, nameIsIn, html }) {
  return {
    description,
    kind: 'action',
    namedBy: 'its text',
    render: ({ name, nameAttributes = '', controlAttributes = '' }) =>
      resultField() + html({ name, attributes: `id="${CONTROL_ID}" onclick="${MARK_CLICKED}" ${nameAttributes} ${controlAttributes}` }),
    rename: newName => setProperty(CONTROL_ID, nameIsIn, newName),
    fill: () => ''
  }
}

function fieldNamedByLabel ({ type }) {
  return {
    description: `${type} field named by a label`,
    kind: 'field',
    namedBy: 'label',
    render: ({ name, value = FIELD_VALUE, nameAttributes = '', controlAttributes = '' }) =>
      `<label id="${NAME_HOLDER_ID}" for="${CONTROL_ID}" ${nameAttributes}>${name}</label>` +
      field({ type, value, attributes: `id="${CONTROL_ID}" ${controlAttributes}` }),
    rename: newName => setProperty(NAME_HOLDER_ID, 'innerText', newName),
    fill: value => setProperty(CONTROL_ID, 'value', value)
  }
}

function fieldNamedByPlaceholder ({ type }) {
  return {
    description: `${type} field named by a placeholder`,
    kind: 'field',
    namedBy: 'placeholder',
    render: ({ name, value = FIELD_VALUE, nameAttributes = '', controlAttributes = '' }) =>
      field({ type, value, attributes: `id="${CONTROL_ID}" placeholder="${name}" ${nameAttributes} ${controlAttributes}` }),
    rename: newName => setProperty(CONTROL_ID, 'placeholder', newName),
    fill: value => setProperty(CONTROL_ID, 'value', value)
  }
}

function field ({ type, value, attributes }) {
  if (type === 'textarea') return `<textarea ${attributes}>${value}</textarea>`
  return `<input type="${type}" ${attributes} value="${value}">`
}

function resultField () {
  return '<label for="result">Result</label><input type="text" id="result">'
}

function setProperty (id, property, value) {
  return `document.getElementById('${id}').${property} = '${value}'`
}

module.exports = { elements: [...actions, ...fields], FIELD_VALUE }
