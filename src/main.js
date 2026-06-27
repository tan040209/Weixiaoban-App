import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

export function createApp() {
  const app = createSSRApp(App)
  app.use(createPinia())
  if (typeof wx !== 'undefined' && wx.cloud) {
    wx.cloud.init({ env: 'your-wx-cloud-envId', traceUser: true })
  }
  return { app }
}
