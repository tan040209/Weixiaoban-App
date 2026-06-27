import { describe, it, expect, beforeEach } from 'vitest'
import { setStorage, getStorage, removeStorage } from '../../src/utils/storage.js'

beforeEach(() => {
  global.uni = {
    setStorageSync: (k, v) => { global.__store[k] = v },
    getStorageSync: (k) => global.__store[k] ?? '',
    removeStorageSync: (k) => { delete global.__store[k] }
  }
  global.__store = {}
})

describe('storage', () => {
  it('set/get 存取对象', () => {
    setStorage('k', { a: 1 })
    expect(getStorage('k')).toEqual({ a: 1 })
  })
  it('get 不存在返回 null', () => {
    expect(getStorage('missing')).toBeNull()
  })
  it('remove 删除', () => {
    setStorage('k', 1)
    removeStorage('k')
    expect(getStorage('k')).toBeNull()
  })
})
