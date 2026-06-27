// 本地存储封装：统一 get/set/remove 同步接口
// 跨端依赖 uni.*StorageSync（uni-app 全局 API）。
// 注：driver 惰性解析——不在模块加载时捕获 uni，否则在测试中
// import 早于 beforeEach 注入 global.uni，会得到 null。
function driver() {
  if (typeof uni === 'undefined') {
    throw new Error('[storage] uni 运行时不可用：请在 uni-app 环境或注入 global.uni 后调用')
  }
  return uni
}

export function setStorage(key, value) {
  driver().setStorageSync(key, value)
}

export function getStorage(key) {
  const v = driver().getStorageSync(key)
  // uni.getStorageSync 在 key 不存在时返回空串 ''；统一归一化为 null
  return (v === '' || v === undefined || v === null) ? null : v
}

export function removeStorage(key) {
  driver().removeStorageSync(key)
}
