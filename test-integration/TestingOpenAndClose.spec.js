const { TestUser } = require('../index')

describe('opening and closing test users', function () {
  it('opens and closes a test user', async function () {
    const user = await TestUser()
    await user.close()
  })

  it('opens a second test user after closing the first', async function () {
    const user = await TestUser()
    await user.close()
    const user2 = await TestUser()
    await user2.close()
  })

  it('opens and closes 20 test users one after another', async function () {
    for (let i = 0; i < 20; i++) {
      const user = await TestUser()
      await user.close()
    }
  })
})
