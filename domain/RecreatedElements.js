const consequenceForTheUser = {
  click: 'a click at that moment may have no effect',
  check: 'what the user is looking for flickers',
  read: 'what the user is looking at flickers',
  write: 'what the user types at that moment is lost'
}

const interactionName = {
  click: 'click',
  check: 'look for',
  read: 'read',
  write: 'write on'
}

module.exports = function RecreatedElements () {
  const recreated = new Map()

  function note ({ name, interaction }) {
    recreated.set(name, interaction)
  }

  function report () {
    if (recreated.size === 0) return undefined
    return [
      'The application was replacing elements of the page while it was loading and the user tried to:',
      ...[...recreated].map(([name, interaction]) => `  - ${interactionName[interaction]} "${name}": ${consequenceForTheUser[interaction]}`),
      'For the user: elements flicker, and what is clicked or typed while they are being replaced can be lost.',
      'Technically: each element is replaced by a new DOM node, which loses its value, focus and event handlers.',
      'How to avoid it: make client-side rendering reuse the server HTML instead of replacing it',
      '(React: hydration mismatches, component keys; Blazor: prerendering, persistent component state).',
      '  https://react.dev/reference/react-dom/client/hydrateRoot',
      '  https://react.dev/learn/preserving-and-resetting-state',
      '  https://learn.microsoft.com/aspnet/core/blazor/components/prerender'
    ].join('\n')
  }

  return Object.freeze({ note, report })
}
