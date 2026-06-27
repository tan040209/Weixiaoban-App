export function isValidScoreLevel(level) {
  return Number.isInteger(level) && level >= 0 && level <= 3
}

export function isValidDuration(minutes) {
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 300
}
