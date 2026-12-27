# browser

Starts Chrome reliably and tells whether a page element is still there.

**Its user:** code that drives Chrome through Selenium WebDriver (in this repository, html-e2e's `TestUser`).

## Interface

```js
const { startChrome, isDetached } = require('./libraries/browser')

const chrome = await startChrome({ showBrowser: false })
await chrome.driver.get('https://example.com')
const button = await chrome.driver.findElement(By.css('button'))
await isDetached(button) // true once the page has replaced or removed it
await chrome.quit()      // closes Chrome and removes its profile
```

`startChrome` options:

| Option | Default | Meaning |
|---|---|---|
| `showBrowser` | `false` | Show the window instead of running headless |
| `attempts` | `4` | How many times to try before giving up, 200 ms apart |
| `profilesDir` | the OS temp dir | Where each run's Chrome profile is created |
| `binary` | Chrome found by Selenium | Path of the Chrome executable |

If Chrome cannot start, it fails with `Chrome could not start after N attempts: <cause>` and leaves no profile behind.

## Tests

    npm test
