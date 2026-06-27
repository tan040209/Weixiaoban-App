import { insertOne } from './db.js'

export async function loginAndEnsureUser(profile) {
  const res = await wx.cloud.callFunction({ name: 'login', data: { code: await getWxCode() } })
  const openid = res.result.openid
  if (res.result.isNew) {
    await insertOne('users', {
      _id: openid,
      openid, nickname: profile.nickname, avatarUrl: profile.avatarUrl,
      createdAt: new Date(),
      reminderTimes: { morning: '08:00', noon: '12:30', evening: '20:00' },
      ratingDelayMinutes: 90, streakDays: 0
    })
  }
  return openid
}

function getWxCode() {
  return new Promise((resolve) => {
    wx.login({ success: (res) => resolve(res.code) })
  })
}