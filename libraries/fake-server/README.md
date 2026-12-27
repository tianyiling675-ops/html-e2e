# fake-server

A local web server whose page and API responses a test can set.

**Its user:** whoever writes tests that need a page to open (in this repository, html-e2e's integration tests).

## Interface

```js
const FakeServer = require('./libraries/fake-server')

const server = await FakeServer()          // listens on a free port
server.setBody('<button>save</button>')    // GET / returns this body inside <html><body>
server.setHtmlFile('testHtmlFile')         // or serves <name>.html from this directory
server.setApiData({ items: [] })           // GET /api/data returns { data: ... }
server.setApiResponseTime(500)             // delays /api/data by 500 ms
await user.open(server.url)
await server.close()
```

With nothing set, `GET /` returns an empty page and `/api/data` returns `{ data: 'defaultApiData' }`.

## Tests

    npm test
