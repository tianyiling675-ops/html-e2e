const { TestUser } = require('html-e2e')

describe('html-e2e installed from its npm package', function () {
  it('lets a user open and close a test user', async function () {
    const user = await TestUser()
    await user.close()
  })
})
