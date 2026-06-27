import { describe, it, expect, beforeEach } from 'vitest'

beforeEach(() => {
  const mem = {}
  global.wx = {
    cloud: {
      callFunction: async ({ name }) => {
        if (name === 'login') return { result: { openid: 'o-test', isNew: true } }
        return {}
      },
      database: () => ({
        collection: (c) => ({
          add: async ({ data }) => { const id = 'u_' + Object.keys(mem).length; mem[id] = data; return { _id: id } },
          where: () => ({ get: async () => ({ data: [] }) })
        })
      })
    },
    login: async ({ success }) => success({ code: 'wxcode' })
  }
})

describe('auth', () => {
  it('loginAndEnsureUser 返回 openid', async () => {
    const { loginAndEnsureUser } = await import('../../src/services/auth.js')
    const openid = await loginAndEnsureUser({ nickname: '小胃', avatarUrl: '' })
    expect(openid).toBe('o-test')
  })
})