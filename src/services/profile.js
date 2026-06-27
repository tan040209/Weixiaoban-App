import { findOne, updateOne } from './db.js'

export async function getUserProfile(openid) {
  return findOne('users', openid)
}

export async function updateReminderTimes(openid, times) {
  return updateOne('users', openid, { reminderTimes: times })
}

export async function updateRatingDelay(openid, minutes) {
  return updateOne('users', openid, { ratingDelayMinutes: minutes })
}
