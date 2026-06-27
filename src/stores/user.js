import { defineStore } from 'pinia'
import { ref } from 'vue'
import { loginAndEnsureUser } from '../services/auth.js'
import { setStorage, getStorage } from '../utils/storage.js'

export const useUserStore = defineStore('user', () => {
  const openid = ref(getStorage('openid') || '')
  const nickname = ref(getStorage('nickname') || '')
  const streakDays = ref(getStorage('streakDays') || 0)

  async function ensureLogin(profile) {
    const id = await loginAndEnsureUser(profile)
    openid.value = id
    nickname.value = profile.nickname
    setStorage('openid', id)
    setStorage('nickname', profile.nickname)
    return id
  }

  function setStreak(n) {
    streakDays.value = n
    setStorage('streakDays', n)
  }

  return { openid, nickname, streakDays, ensureLogin, setStreak }
})