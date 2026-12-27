const http = require('node:http')

module.exports = function HttpClient () {
  return Object.freeze({ get })
}

function get (url) {
  return new Promise(function (resolve) {
    http.get(url, function (response) {
      let data = ''
      response.on('data', function (chunk) {
        data += chunk
      })
      response.on('end', function () {
        resolve(data)
      })
    })
  })
}
