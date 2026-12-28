module.exports = function PartiallyPerceivedNames () {
  const noted = new Map()

  function note ({ name, leftOut, heard }) {
    noted.set(name, { leftOut, heard })
  }

  function report () {
    if (noted.size === 0) return undefined
    return [
      'Some elements have a name that only part of the users can perceive:',
      ...[...noted].map(([name, { leftOut, heard }]) => `  - "${name}": ${whatIsMissing(leftOut, heard)}`),
      'For the user: whoever is left out cannot tell what the element is for, or hears a name that does not match what is shown.',
      'Technically: the visible text and the accessible name that screen readers announce are different.',
      'How to avoid it: show the name as text, or link visible text with aria-labelledby, and keep the accessible name equal to the visible text.',
      '  https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html',
      '  https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html'
    ].join('\n')
  }

  function whatIsMissing (leftOut, heard) {
    if (heard !== undefined) return `${leftOut} hear "${heard}" instead`
    return `${leftOut} cannot see it; it is only in aria-label or alternative text`
  }

  return Object.freeze({ note, report })
}
