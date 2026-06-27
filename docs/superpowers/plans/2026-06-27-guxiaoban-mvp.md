# 胃小伴 微信小程序 MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用 uni-app(Vue 3) + 微信云开发 构建胃小伴小程序 MVP，跑通「饮食拍照记录 → 饭后评分 → 情绪打卡(定时+随心记) → 运动记录 → 即时建议 → 周度洞察」核心闭环。

**Architecture:** 前端 uni-app(Vue 3 + `<script setup>`) 编译微信小程序，业务逻辑与 UI 解耦为 `src/services/*` 纯 JS 模块（可被 vitest 单测）。后端用微信云开发：云函数(Node.js)处理 AI 识别调用与统计聚合，云数据库六集合(users/meals/mealRatings/emotions/exercises/insights)承载四维时序数据，云存储存餐图。AI 拍照识别走云函数代理第三方视觉 API + 自维护「菜名→胃刺激标签」映射表。

**Tech Stack:**
- 前端：uni-app Vue 3 (`dcloudio/uni-preset-vue#vue3`)、Vite、Pinia、Vue 3 `<script setup>`
- 测试：vitest（前端纯 JS 模块单测）、jest（云函数单测）
- 后端：微信云开发（云函数 Node.js + 云数据库 + 云存储）
- AI：通义千问视觉 API（云函数代理，键在云函数环境变量）
- 图表：uCharts（uni-app 生态，小程序兼容）
- 动图：运动引导用 GIF（小程序原生 `image` 支持）


---

## File Structure

> 路径相对项目根 `C:\Users\XR\Desktop\app`（uni-app 编译产物在 `dist/`，不在此列）。

### 配置与脚手架
- `package.json` — 依赖与脚本（dev/build/test）
- `vite.config.js` — uni-app + vitest 配置
- `vitest.config.js` — vitest 独立配置（jsdom 环境）
- `pages.json`（在 `src/`）— 页面路由与 4 个 tabBar
- `manifest.json`（在 `src/`）— uni-app 应用配置，含微信云开发 envId
- `jest.config.cjs` — 云函数单测配置
- `.env.example` — 本地开发所需环境变量示例
- `.gitignore` — 忽略 `node_modules/`、`dist/`、`unpackage/`、云函数 `node_modules/`、`.env`

### 共享类型与工具（纯 JS，可单测）
- `src/constants/labels.js` — 胃部刺激标签定义（spicy/oily/hot/cold/hard/raw/greasy）与中文展示
- `src/constants/dimensions.js` — 饭后评分四维度（bloating/reflux/pain/comfort）与档位文案
- `src/constants/emotionTags.js` — 情境标签（work/study/tired/sleep/people…）
- `src/constants/exerciseTypes.js` — 运动类型枚举
- `src/utils/time.js` — 时间格式化、90 分钟延迟计算、周一起始
- `src/utils/storage.js` — 本地缓存封装（uni.storage 同步/异步统一）
- `src/utils/validators.js` — 输入校验（评分档位、时长范围）
- `src/utils/streak.js` — 坚持天数（连续记录日期段）计算

### 业务服务层（纯 JS，可单测，调用云开发 SDK）
- `src/services/db.js` — 云数据库集合引用、增删改查泛型封装
- `src/services/auth.js` — 微信登录 + users 集合建档
- `src/services/meals.js` — 餐次 CRUD、管饱时长计算
- `src/services/ratings.js` — 饭后评分 CRUD、按餐次关联
- `src/services/emotions.js` — 情绪两通道记录 CRUD
- `src/services/exercises.js` — 运动记录 CRUD
- `src/services/insights.js` — 即时建议生成（前端纯函数）
- `src/services/insightsApi.js` — 周度洞察云函数调用 + 前端趋势聚合
- `src/services/foodMap.js` — 菜名→标签映射表本地缓存与查询
- `src/services/profile.js` — 用户档案/提醒设置读写

### 云函数（`cloudfunctions/`，每个独立部署单元）
- `cloudfunctions/recognizeMeal/index.js` — 调通义千问视觉 API 返回菜品列表
- `cloudfunctions/recognizeMeal/package.json` — 依赖（axios）
- `cloudfunctions/recognizeMeal/__tests__/recognizeMeal.test.js` — jest 单测（mock axios）
- `cloudfunctions/weeklyInsight/index.js` — 周度聚合统计，返回规律项
- `cloudfunctions/weeklyInsight/package.json`
- `cloudfunctions/weeklyInsight/__tests__/weeklyInsight.test.js` — jest 单测
- `cloudfunctions/login/index.js` — 一行返回 openid（部署时新建）

### 云函数共享（被 require，随函数打包）
- `cloudfunctions/shared/foodTags.js` — 服务端菜名→标签映射权威表（与前端 foodMap 同源）
- `cloudfunctions/shared/dateRange.js` — 周区间计算

### Pinia Store
- `src/stores/user.js` — 当前用户、坚持天数
- `src/stores/today.js` — 今日待办与近期记录缓存、streak 同步

### 组件
- `src/components/GreetingBar.vue` — 问候语 + 即时建议条
- `src/components/QuickActions.vue` — 四个快速记录入口
- `src/components/RatingSlider.vue` — 单维度四档评分组件（无/轻/中/重）
- `src/components/EmotionPicker.vue` — 滑块 + 情境标签
- `src/components/TagChip.vue` — 可点改标签芯片
- `src/components/MealCard.vue` — 单餐卡片（菜品 + 标签 + 评分状态）
- `src/components/TrendChart.vue` — uCharts 趋势图封装

### 页面（src/pages）
- `today/index.vue` — 今天 Tab
- `meal/capture.vue` — 拍照/选图 + 识别确认
- `meal/rate.vue` — 饭后评分屏
- `emotion/check.vue` — 定时情绪打卡
- `emotion/note.vue` — 随心记
- `exercise/index.vue` — 动一动 Tab（场景推荐 + 自由记录）
- `insights/index.vue` — 洞察 Tab（规律卡片 + 趋势图 + 周报）
- `mine/index.vue` — 我的 Tab

### 测试
- `tests/utils/time.test.js`、`tests/utils/validators.test.js`、`tests/utils/storage.test.js`、`tests/utils/streak.test.js`
- `tests/services/meals.test.js`、`tests/services/ratings.test.js`
- `tests/services/emotions.test.js`、`tests/services/exercises.test.js`
- `tests/services/insights.test.js`、`tests/services/foodMap.test.js`、`tests/services/auth.test.js`
- `tests/constants/labels.test.js`（标签/维度映射一致性）


### 云数据库集合与字段定义

**users**
```jsonc
{
  "_id": "openid",            // 显式以 openid 作 _id，便于 doc(openid) 直查
  "openid": "string",         // 冗余存，便于 where 查询
  "nickname": "string",
  "avatarUrl": "string",
  "createdAt": "Date",
  "reminderTimes": {          // 定时情绪打卡时间，可改
    "morning": "08:00",
    "noon": "12:30",
    "evening": "20:00"
  },
  "ratingDelayMinutes": 90,   // 饭后评分提醒延迟，默认 90
  "streakDays": 0             // 坚持天数，由触发记录时维护
}
```

**meals**
```jsonc
{
  "_id": "auto",
  "openid": "string",
  "mealType": "breakfast|lunch|dinner|snack",
  "startedAt": "Date",        // 开始吃时间 = 记录时间，作管饱锚点
  "predictedFullHours": 3.5,  // 预测管饱时长
  "fileID": "string",         // 云存储图片 ID
  "dishes": [
    { "name": "红烧肉", "tags": ["spicy","oily"] },
    { "name": "番茄炒蛋", "tags": [] }
  ],
  "createdAt": "Date"
}
```

**mealRatings**（一餐一条评分）
```jsonc
{
  "_id": "auto",
  "openid": "string",
  "mealId": "string",         // 关联 meals._id
  "scores": {
    "bloating": 0,            // 0无 1轻 2中 3重
    "reflux": 0,
    "pain": 0,
    "comfort": 0
  },
  "hungerBeforeNext": "notHungry|justRight|overHungry|null", // 可选主观
  "ratedAt": "Date"
}
```

**emotions**
```jsonc
{
  "_id": "auto",
  "openid": "string",
  "channel": "scheduled|freeNote",  // 定时 / 随心记
  "mood": 0,                          // 0低迷 ~ 100愉悦
  "tags": ["work","tired"],           // 情境标签
  "text": "string|null",              // 随心记文字
  "recordedAt": "Date"
}
```

**exercises**
```jsonc
{
  "_id": "auto",
  "openid": "string",
  "type": "walk|breath|stretch|jog|yoga|bajinduan|free",
  "durationMinutes": 15,
  "guided": true,                     // 是否用引导
  "note": "string|null",
  "recordedAt": "Date"
}
```

**insights**（每周一条）
```jsonc
{
  "_id": "auto",
  "openid": "string",
  "weekStart": "Date",                // 周一 00:00
  "rules": [
    { "factor": "spicy+stress", "effect": "reflux+1.5", "confidence": 0.8 },
    { "factor": "walk", "effect": "comfort+1.2", "confidence": 0.7 }
  ],
  "summary": "本周坚持散步的日子舒适度更高",
  "generatedAt": "Date"
}
```

---

## 约定

- 所有云数据库写入默认带 `openid`（云开发 SDK 自动注入 `_openid`，业务里另存显式 `openid` 字段便于查询）。查询一律按 `openid` 过滤，禁止跨用户读取。
- 时间统一存 `Date`（云数据库 Date 类型）；前端用 `src/utils/time.js` 做本地时区（Asia/Shanghai）展示。
- 提交粒度：每个 Task 完成即提交，commit message 用 `feat|test|chore|docs: <scope> <desc>` 中文描述。
- 测试红线：`npm test`（前端 vitest）与 `npm run test:cloud`（云函数 jest）必须全绿才能进入下一 Task。
- 环境变量：通义千问 API Key 仅存云函数环境变量 `DASHSCOPE_API_KEY`，不进前端、不进 git。

---
## Task 1: 项目脚手架与依赖接入

**Files:**
- Create: `package.json`、`vite.config.js`、`vitest.config.js`、`jest.config.cjs`、`.gitignore`、`.env.example`、`src/manifest.json`、`src/pages.json`、`src/main.js`、`src/App.vue`、`cloudfunctions/recognizeMeal/package.json`、`cloudfunctions/weeklyInsight/package.json`

- [ ] **Step 1: 创建 uni-app Vue3 骨架**

Run（在 `C:\Users\XR\Desktop\app`）:
```powershell
npx --yes degit dcloudio/uni-preset-vue#vue3 .tmp-scaffold
Copy-Item .tmp-scaffold\* . -Recurse -Force
Remove-Item .tmp-scaffold -Recurse -Force
```
Expected: 当前目录出现 `src/`、`package.json`、`vite.config.js`、`index.html`、`README.md`。

- [ ] **Step 2: 安装依赖与测试工具**

Run:
```powershell
npm install
npm install -D vitest@1 jsdom@24 @vue/test-utils@2
npm install pinia@2
npm install ucharts
```
Expected: `package.json` 出现 vitest/jsdom/@vue/test-utils/pinia/ucharts 依赖，`node_modules/` 形成。

- [ ] **Step 3: 写入 `.gitignore`**

Create `.gitignore`:
```gitignore
node_modules/
dist/
unpackage/
.env
.env.local
cloudfunctions/*/node_modules/
cloudfunctions/*/.env
.DS_Store
*.log
```

- [ ] **Step 4: 写入 `vitest.config.js`**

Create `vitest.config.js`:
```js
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: false,
    include: ['tests/**/*.test.js'],
    coverage: { reporter: ['text'] }
  }
})
```

- [ ] **Step 5: 写入 `jest.config.cjs`**

Create `jest.config.cjs`:
```js
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.js'],
  rootDir: 'cloudfunctions'
}
```

- [ ] **Step 6: 在 `package.json` 增补 scripts**

Modify `package.json` 的 `scripts` 段为（保留 uni-app 原有脚本，补 test）:
```json
"scripts": {
  "dev:mp-weixin": "uni -p mp-weixin",
  "build:mp-weixin": "uni build -p mp-weixin",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:cloud": "jest --config jest.config.cjs",
  "test:all": "pwsh scripts/test-all.ps1"
}
```

- [ ] **Step 7: 写 `.env.example`**

Create `.env.example`:
```bash
# 前端无需密钥；此文件仅记录云函数需配置的环境变量名
# 在微信云开发控制台为每个云函数配置：
# DASHSCOPE_API_KEY=your-tongyi-vision-key
# CLOUD_ENV=your-wx-cloud-envId
```

- [ ] **Step 8: 配置 `src/manifest.json` 接入云开发**

Modify `src/manifest.json` 的 `"mp-weixin"` 段，确保含:
```json
"mp-weixin": {
  "appid": "your-appid",
  "setting": { "urlCheck": false, "es6": true, "postcss": true, "minified": true },
  "usingComponents": true,
  "cloud": true
}
```

- [ ] **Step 9: 在 `src/main.js` 初始化云开发**

Create/overwrite `src/main.js`:
```js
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
```
（`your-wx-cloud-envId` 为运行时需替换为云开发控制台真实 envId 的配置值，非计划占位符。）

- [ ] **Step 10: 写入 `src/pages.json`（4 Tab 路由）**

Create `src/pages.json`（覆盖默认）:
```json
{
  "pages": [
    { "path": "pages/today/index", "style": { "navigationBarTitleText": "今天" } },
    { "path": "pages/insights/index", "style": { "navigationBarTitleText": "洞察" } },
    { "path": "pages/exercise/index", "style": { "navigationBarTitleText": "动一动" } },
    { "path": "pages/mine/index", "style": { "navigationBarTitleText": "我的" } },
    { "path": "pages/meal/capture", "style": { "navigationBarTitleText": "记一餐" } },
    { "path": "pages/meal/rate", "style": { "navigationBarTitleText": "饭后感受" } },
    { "path": "pages/emotion/check", "style": { "navigationBarTitleText": "记心情" } },
    { "path": "pages/emotion/note", "style": { "navigationBarTitleText": "随心记" } }
  ],
  "tabBar": {
    "color": "#9ca3af",
    "selectedColor": "#16a34a",
    "backgroundColor": "#ffffff",
    "list": [
      { "pagePath": "pages/today/index", "text": "今天" },
      { "pagePath": "pages/insights/index", "text": "洞察" },
      { "pagePath": "pages/exercise/index", "text": "动一动" },
      { "pagePath": "pages/mine/index", "text": "我的" }
    ]
  },
  "globalStyle": {
    "navigationBarBackgroundColor": "#ffffff",
    "navigationBarTextStyle": "black",
    "backgroundColor": "#f8fafc"
  }
}
```

- [ ] **Step 11: 建 `src/App.vue` 占位根**

Create `src/App.vue`:
```vue
<script setup>
import { onLaunch } from '@dcloudio/uni-app'
onLaunch(() => {
  console.log('胃小伴 启动')
})
</script>
<style>
page { background-color: #f8fafc; font-family: -apple-system, "PingFang SC", sans-serif; }
</style>
```

- [ ] **Step 12: 建云函数 package.json**

Create `cloudfunctions/recognizeMeal/package.json`:
```json
{ "name": "recognizeMeal", "version": "1.0.0", "main": "index.js",
  "dependencies": { "axios": "^1.6.0" } }
```
Create `cloudfunctions/weeklyInsight/package.json`:
```json
{ "name": "weeklyInsight", "version": "1.0.0", "main": "index.js",
  "dependencies": {} }
```

- [ ] **Step 13: 验证脚手架可跑测试**

Run:
```powershell
npm test
```
Expected: vitest 报「No test files found」并以非零退出——这是预期的（还没写测试）。再运行:
```powershell
npm run dev:mp-weixin
```
能进入编译（按 Ctrl+C 退出即可），证明 uni-app 配置有效。

- [ ] **Step 14: 提交**

```powershell
git add -A
git commit -m "chore: 脚手架 uni-app vue3 + 云开发 + vitest/jest 接入"
```

---
## Task 2: 时间与校验工具（TDD）

**Files:**
- Create: `src/utils/time.js`、`src/utils/validators.js`
- Test: `tests/utils/time.test.js`、`tests/utils/validators.test.js`

- [ ] **Step 1: 写失败测试 `tests/utils/time.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { formatHM, addMinutes, startOfWeek, toDateKey } from '../../src/utils/time.js'

describe('time utils', () => {
  it('formatHM 把 08:30 字符串格式化', () => {
    expect(formatHM('08:30')).toBe('08:30')
  })
  it('addMinutes 给定 Date 加分钟返回新 Date', () => {
    const base = new Date('2026-06-27T12:00:00+08:00')
    const next = addMinutes(base, 90)
    expect(next.getHours()).toBe(13)
    expect(next.getMinutes()).toBe(30)
  })
  it('startOfWeek 返回本周一 00:00（周日算本周末）', () => {
    const sun = new Date('2026-06-28T10:00:00+08:00') // 周日
    const mon = startOfWeek(sun)
    expect(mon.getDay()).toBe(1)
    expect(mon.getHours()).toBe(0)
  })
  it('toDateKey 返回 YYYY-MM-DD', () => {
    const d = new Date('2026-06-27T15:30:00+08:00')
    expect(toDateKey(d)).toBe('2026-06-27')
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/utils/time.test.js`
Expected: FAIL — `Cannot find module '../../src/utils/time.js'`

- [ ] **Step 3: 写最小实现 `src/utils/time.js`**

```js
export function formatHM(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60000)
}

export function startOfWeek(date) {
  const d = new Date(date)
  const day = (d.getDay() + 6) % 7 // 周一=0
  d.setDate(d.getDate() - day)
  d.setHours(0, 0, 0, 0)
  return d
}

export function toDateKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/utils/time.test.js`
Expected: PASS（4 passed）

- [ ] **Step 5: 写失败测试 `tests/utils/validators.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { isValidScoreLevel, isValidDuration } from '../../src/utils/validators.js'

describe('validators', () => {
  it('isValidScoreLevel 0-3 合法', () => {
    expect(isValidScoreLevel(0)).toBe(true)
    expect(isValidScoreLevel(3)).toBe(true)
    expect(isValidScoreLevel(4)).toBe(false)
    expect(isValidScoreLevel(-1)).toBe(false)
  })
  it('isValidDuration 1-300 分钟合法', () => {
    expect(isValidDuration(1)).toBe(true)
    expect(isValidDuration(300)).toBe(true)
    expect(isValidDuration(0)).toBe(false)
    expect(isValidDuration(301)).toBe(false)
  })
})
```

- [ ] **Step 6: 运行验证失败**

Run: `npx vitest run tests/utils/validators.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 7: 写最小实现 `src/utils/validators.js`**

```js
export function isValidScoreLevel(level) {
  return Number.isInteger(level) && level >= 0 && level <= 3
}

export function isValidDuration(minutes) {
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 300
}
```

- [ ] **Step 8: 运行验证通过**

Run: `npx vitest run tests/utils/validators.test.js`
Expected: PASS（2 passed）

- [ ] **Step 9: 提交**

```powershell
git add src/utils/time.js src/utils/validators.js tests/utils/
git commit -m "feat: 时间与校验工具及单测"
```

---

## Task 3: 常量定义（标签/维度/情境/运动）

**Files:**
- Create: `src/constants/labels.js`、`src/constants/dimensions.js`、`src/constants/emotionTags.js`、`src/constants/exerciseTypes.js`
- Test: `tests/constants/labels.test.js`

- [ ] **Step 1: 写失败测试 `tests/constants/labels.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { LABELS, labelById, allLabelIds } from '../../src/constants/labels.js'

describe('labels constants', () => {
  it('LABELS 含 7 个标准胃刺激标签', () => {
    expect(allLabelIds()).toEqual(
      expect.arrayContaining(['spicy','oily','hot','cold','hard','raw','greasy'])
    )
    expect(allLabelIds().length).toBe(7)
  })
  it('labelById 返回中文名', () => {
    expect(labelById('spicy').cn).toBe('偏辣')
    expect(labelById('oily').cn).toBe('偏油')
  })
  it('labelById 未知 id 返回 null', () => {
    expect(labelById('nope')).toBeNull()
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/constants/labels.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/constants/labels.js`**

```js
export const LABELS = [
  { id: 'spicy',  cn: '偏辣' },
  { id: 'oily',   cn: '偏油' },
  { id: 'hot',    cn: '过烫' },
  { id: 'cold',   cn: '生冷' },
  { id: 'hard',   cn: '偏硬' },
  { id: 'raw',    cn: '生食' },
  { id: 'greasy', cn: '腻' }
]

export function labelById(id) {
  return LABELS.find((l) => l.id === id) || null
}

export function allLabelIds() {
  return LABELS.map((l) => l.id)
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/constants/labels.test.js`
Expected: PASS（3 passed）

- [ ] **Step 5: 写 `src/constants/dimensions.js`**

```js
export const DIMENSIONS = [
  { id: 'bloating', cn: '胀气', desc: '肚子鼓、有气排不出、总觉得撑——这种"胀"的感觉',
    levels: ['无','轻','中','重'] },
  { id: 'reflux', cn: '反酸', desc: '胸口或喉咙有酸苦味往上涌、烧心的感觉（注意不是胃痛）',
    levels: ['无','轻','中','重'] },
  { id: 'pain', cn: '疼痛', desc: '胃部明显刺痛、隐痛或绞痛（持续不适，区别于胀）',
    levels: ['无','轻','中','重'] },
  { id: 'comfort', cn: '舒适度', desc: '对这顿饭整体的胃部感受打分',
    levels: ['无','轻','中','重'] }
]

export function dimensionById(id) {
  return DIMENSIONS.find((d) => d.id === id) || null
}
```

- [ ] **Step 6: 写 `src/constants/emotionTags.js`**

```js
export const EMOTION_TAGS = [
  { id: 'work',   cn: '工作压力' },
  { id: 'study',  cn: '学习' },
  { id: 'tired',  cn: '疲惫' },
  { id: 'sleep',  cn: '睡眠不足' },
  { id: 'people', cn: '人际' },
  { id: 'mood',   cn: '情绪波动' }
]
```

- [ ] **Step 7: 写 `src/constants/exerciseTypes.js`**

```js
export const EXERCISE_TYPES = [
  { id: 'walk',      cn: '散步',     guided: true,  defaultMin: 15 },
  { id: 'breath',    cn: '腹式呼吸', guided: true,  defaultMin: 5 },
  { id: 'stretch',   cn: '温和拉伸', guided: true,  defaultMin: 8 },
  { id: 'jog',       cn: '慢跑',     guided: false, defaultMin: 20 },
  { id: 'yoga',      cn: '瑜伽',     guided: false, defaultMin: 20 },
  { id: 'bajinduan', cn: '八段锦',   guided: false, defaultMin: 10 },
  { id: 'free',      cn: '自由记录', guided: false, defaultMin: 10 }
]

export function exerciseById(id) {
  return EXERCISE_TYPES.find((e) => e.id === id) || null
}
```

- [ ] **Step 8: 运行全部前端测试**

Run: `npm test`
Expected: PASS（time/validators/labels 全绿）

- [ ] **Step 9: 提交**

```powershell
git add src/constants/ tests/constants/
git commit -m "feat: 胃刺激标签/评分维度/情绪与运动常量"
```

---
## Task 4: 本地存储封装

**Files:**
- Create: `src/utils/storage.js`
- Test: `tests/utils/storage.test.js`

- [ ] **Step 1: 写失败测试 `tests/utils/storage.test.js`**

```js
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
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/utils/storage.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/utils/storage.js`**

```js
const driver = (typeof uni !== 'undefined') ? uni : null

export function setStorage(key, value) {
  driver.setStorageSync(key, value)
}

export function getStorage(key) {
  const v = driver.getStorageSync(key)
  return (v === '' || v === undefined || v === null) ? null : v
}

export function removeStorage(key) {
  driver.removeStorageSync(key)
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/utils/storage.test.js`
Expected: PASS（3 passed）

- [ ] **Step 5: 提交**

```powershell
git add src/utils/storage.js tests/utils/storage.test.js
git commit -m "feat: 本地存储封装及单测"
```

---

## Task 5: 菜名→标签映射表（foodMap）

**Files:**
- Create: `src/services/foodMap.js`
- Test: `tests/services/foodMap.test.js`

- [ ] **Step 1: 写失败测试 `tests/services/foodMap.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { tagsForDish, addDishMapping } from '../../src/services/foodMap.js'

describe('foodMap', () => {
  it('tagsForDish 命中映射返回标签数组', () => {
    expect(tagsForDish('红烧肉')).toEqual(['spicy','oily'])
    expect(tagsForDish('番茄炒蛋')).toEqual([])
  })
  it('tagsForDish 未知菜名返回空数组', () => {
    expect(tagsForDish('火星菜')).toEqual([])
  })
  it('addDishMapping 运行时增补后可命中', () => {
    addDishMapping('麻婆豆腐', ['spicy','oily'])
    expect(tagsForDish('麻婆豆腐')).toEqual(['spicy','oily'])
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/services/foodMap.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/services/foodMap.js`**

```js
const DEFAULT_MAP = {
  '红烧肉': ['spicy','oily'],
  '番茄炒蛋': [],
  '紫菜蛋花汤': ['hot'],
  '麻辣火锅': ['spicy','oily'],
  '冰激凌': ['cold'],
  '生鱼片': ['raw','cold'],
  '炸鸡': ['oily','greasy'],
  '白粥': [],
  '凉拌黄瓜': ['cold']
}

const runtimeMap = {}

export function tagsForDish(name) {
  return runtimeMap[name] || DEFAULT_MAP[name] || []
}

export function addDishMapping(name, tags) {
  runtimeMap[name] = tags
}

export function allMappings() {
  return { ...DEFAULT_MAP, ...runtimeMap }
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/services/foodMap.test.js`
Expected: PASS（3 passed）

- [ ] **Step 5: 提交**

```powershell
git add src/services/foodMap.js tests/services/foodMap.test.js
git commit -m "feat: 菜名→胃刺激标签映射表及单测"
```

---

## Task 6: 云数据库封装

**Files:**
- Create: `src/services/db.js`
- Test: `tests/services/db.test.js`

- [ ] **Step 1: 写失败测试 `tests/services/db.test.js`**

```js
import { describe, it, expect, beforeEach } from 'vitest'

beforeEach(() => {
  const mem = {}
  global.wx = {
    cloud: {
      database: () => ({
        collection: (name) => ({
          add: async ({ data }) => { const id = 'id_' + Object.keys(mem).length; mem[id] = { _id: id, ...data }; return { _id: id } },
          doc: (id) => ({
            get: async () => mem[id],
            update: async ({ data }) => { mem[id] = { ...mem[id], ...data }; return { stats: { updated: 1 } } },
            remove: async () => { delete mem[id]; return { stats: { removed: 1 } } }
          }),
          where: (cond) => ({
            get: async () => ({ data: Object.values(mem).filter((r) => Object.keys(cond).every((k) => r[k] === cond[k])) }),
            orderBy: () => ({ get: async () => ({ data: Object.values(mem) }) })
          })
        })
      })
    }
  }
})

describe('db', () => {
  it('insert 拿到 _id 并能再查回', async () => {
    const { insertOne, findOne } = await import('../../src/services/db.js')
    const id = await insertOne('meals', { openid: 'o1', mealType: 'lunch' })
    const got = await findOne('meals', id)
    expect(got.mealType).toBe('lunch')
  })
  it('listByOpenid 按 openid 过滤', async () => {
    const { insertOne, listByOpenid } = await import('../../src/services/db.js')
    await insertOne('meals', { openid: 'o1', mealType: 'lunch' })
    await insertOne('meals', { openid: 'o2', mealType: 'lunch' })
    const list = await listByOpenid('meals', 'o1')
    expect(list.length).toBe(1)
    expect(list[0].openid).toBe('o1')
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/services/db.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/services/db.js`**

```js
function db() {
  return wx.cloud.database()
}

export async function insertOne(collection, data) {
  const res = await db().collection(collection).add({ data })
  return res._id
}

export async function findOne(collection, id) {
  return await db().collection(collection).doc(id).get()
}

export async function updateOne(collection, id, data) {
  return await db().collection(collection).doc(id).update({ data })
}

export async function removeOne(collection, id) {
  return await db().collection(collection).doc(id).remove()
}

export async function listByOpenid(collection, openid, orderByField = 'createdAt', dir = 'desc') {
  const res = await db().collection(collection)
    .where({ openid })
    .orderBy(orderByField, dir)
    .get()
  return res.data
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/services/db.test.js`
Expected: PASS（2 passed）

- [ ] **Step 5: 提交**

```powershell
git add src/services/db.js tests/services/db.test.js
git commit -m "feat: 云数据库泛型封装及单测"
```

---
## Task 7: 餐次服务（管饱时长计算）

**Files:**
- Create: `src/services/meals.js`
- Test: `tests/services/meals.test.js`

- [ ] **Step 1: 写失败测试 `tests/services/meals.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { predictFullHours, actualFullHours, mealTypeLabel } from '../../src/services/meals.js'

describe('meals service', () => {
  it('predictFullHours 按标签估算（辣+油→较长）', () => {
    expect(predictFullHours(['spicy','oily'])).toBeGreaterThan(3.5)
    expect(predictFullHours([])).toBeLessThan(3.5)
  })
  it('actualFullHours = (下一顿开始 - 上一顿开始) 小时', () => {
    const prev = new Date('2026-06-27T12:00:00+08:00')
    const next = new Date('2026-06-27T15:30:00+08:00')
    expect(actualFullHours(prev, next)).toBeCloseTo(3.5, 1)
  })
  it('mealTypeLabel 中文', () => {
    expect(mealTypeLabel('lunch')).toBe('午餐')
    expect(mealTypeLabel('snack')).toBe('加餐')
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/services/meals.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/services/meals.js`**

```js
import { insertOne, listByOpenid } from './db.js'

export const MEAL_TYPES = [
  { id: 'breakfast', cn: '早餐' },
  { id: 'lunch', cn: '午餐' },
  { id: 'dinner', cn: '晚餐' },
  { id: 'snack', cn: '加餐' }
]

export function mealTypeLabel(id) {
  return MEAL_TYPES.find((m) => m.id === id)?.cn || id
}

export function predictFullHours(tags) {
  let hours = 3.0
  if (tags.includes('oily')) hours += 0.5
  if (tags.includes('greasy')) hours += 0.5
  if (tags.includes('spicy')) hours += 0.3
  if (tags.includes('hot')) hours -= 0.2
  if (tags.includes('cold')) hours -= 0.2
  return Math.round(hours * 10) / 10
}

export function actualFullHours(prevStart, nextStart) {
  return (nextStart - prevStart) / 3600000
}

export async function createMeal({ openid, mealType, startedAt, fileID, dishes }) {
  const allTags = dishes.flatMap((d) => d.tags)
  const predicted = predictFullHours(allTags)
  return insertOne('meals', {
    openid, mealType, startedAt,
    predictedFullHours: predicted, fileID, dishes,
    createdAt: new Date()
  })
}

export async function listMeals(openid) {
  return listByOpenid('meals', openid, 'startedAt', 'desc')
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/services/meals.test.js`
Expected: PASS（3 passed）

- [ ] **Step 5: 提交**

```powershell
git add src/services/meals.js tests/services/meals.test.js
git commit -m "feat: 餐次服务与管饱时长计算及单测"
```

---

## Task 8: 饭后评分服务

**Files:**
- Create: `src/services/ratings.js`
- Test: `tests/services/ratings.test.js`

- [ ] **Step 1: 写失败测试 `tests/services/ratings.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { averageScores, isSevere } from '../../src/services/ratings.js'

describe('ratings service', () => {
  it('averageScores 多条评分平均', () => {
    const list = [
      { scores: { bloating: 0, reflux: 2, pain: 0, comfort: 1 } },
      { scores: { bloating: 2, reflux: 2, pain: 0, comfort: 2 } }
    ]
    const avg = averageScores(list)
    expect(avg.bloating).toBe(1)
    expect(avg.reflux).toBe(2)
    expect(avg.comfort).toBe(1.5)
  })
  it('isSevere 任一维度≥2 视为较重', () => {
    expect(isSevere({ bloating: 0, reflux: 2, pain: 0, comfort: 0 })).toBe(true)
    expect(isSevere({ bloating: 1, reflux: 1, pain: 1, comfort: 1 })).toBe(false)
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/services/ratings.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/services/ratings.js`**

```js
import { insertOne, findOne } from './db.js'
import { isValidScoreLevel } from '../utils/validators.js'

const DIMS = ['bloating','reflux','pain','comfort']

export function averageScores(ratingList) {
  if (ratingList.length === 0) return { bloating: 0, reflux: 0, pain: 0, comfort: 0 }
  const sum = { bloating: 0, reflux: 0, pain: 0, comfort: 0 }
  for (const r of ratingList) {
    for (const d of DIMS) sum[d] += r.scores[d] || 0
  }
  const out = {}
  for (const d of DIMS) out[d] = Math.round((sum[d] / ratingList.length) * 100) / 100
  return out
}

export function isSevere(scores) {
  return DIMS.some((d) => (scores[d] || 0) >= 2)
}

export async function saveRating({ openid, mealId, scores, hungerBeforeNext }) {
  for (const d of DIMS) {
    if (!isValidScoreLevel(scores[d])) throw new Error('invalid score: ' + d)
  }
  return insertOne('mealRatings', {
    openid, mealId, scores, hungerBeforeNext: hungerBeforeNext ?? null,
    ratedAt: new Date()
  })
}

export async function getRatingForMeal(mealId) {
  return findOne('mealRatings', mealId)
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/services/ratings.test.js`
Expected: PASS（2 passed）

- [ ] **Step 5: 提交**

```powershell
git add src/services/ratings.js tests/services/ratings.test.js
git commit -m "feat: 饭后评分服务及单测"
```

---

## Task 9: 情绪服务（两通道）

**Files:**
- Create: `src/services/emotions.js`
- Test: `tests/services/emotions.test.js`

- [ ] **Step 1: 写失败测试 `tests/services/emotions.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { extractKeywords, avgMood } from '../../src/services/emotions.js'

describe('emotions service', () => {
  it('extractKeywords 从文本提取情境标签候选词', () => {
    expect(extractKeywords('加班到很晚，好累')).toEqual(
      expect.arrayContaining(['work','tired'])
    )
    expect(extractKeywords('和朋友吵架了')).toEqual(
      expect.arrayContaining(['people'])
    )
    expect(extractKeywords('吃什么都没事')).toEqual([])
  })
  it('avgMood 多条 mood 平均', () => {
    expect(avgMood([{ mood: 20 }, { mood: 60 }])).toBe(40)
    expect(avgMood([])).toBe(50) // 空集返回中性 50
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/services/emotions.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/services/emotions.js`**

```js
import { insertOne, listByOpenid } from './db.js'

const KEYWORD_RULES = [
  { tag: 'work',   words: ['加班','工作','项目','老板','deadline'] },
  { tag: 'study',  words: ['考试','复习','作业','论文'] },
  { tag: 'tired',  words: ['累','疲惫','困','撑不住'] },
  { tag: 'sleep',  words: ['熬夜','失眠','没睡','睡不够'] },
  { tag: 'people', words: ['吵架','朋友','家人','同事','领导','人际'] },
  { tag: 'mood',   words: ['焦虑','烦躁','低落','开心','郁闷'] }
]

export function extractKeywords(text) {
  if (!text) return []
  const found = new Set()
  for (const r of KEYWORD_RULES) {
    if (r.words.some((w) => text.includes(w))) found.add(r.tag)
  }
  return [...found]
}

export function avgMood(list) {
  if (list.length === 0) return 50
  return Math.round(list.reduce((s, e) => s + e.mood, 0) / list.length)
}

export async function createEmotion({ openid, channel, mood, tags, text }) {
  return insertOne('emotions', {
    openid, channel,
    mood: Math.max(0, Math.min(100, mood)),
    tags: tags || (channel === 'freeNote' ? extractKeywords(text) : []),
    text: text || null,
    recordedAt: new Date()
  })
}

export async function listEmotions(openid) {
  return listByOpenid('emotions', openid, 'recordedAt', 'desc')
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/services/emotions.test.js`
Expected: PASS（2 passed）

- [ ] **Step 5: 提交**

```powershell
git add src/services/emotions.js tests/services/emotions.test.js
git commit -m "feat: 情绪两通道服务（关键词提取/均分）及单测"
```

---
## Task 10: 运动服务

**Files:**
- Create: `src/services/exercises.js`
- Test: `tests/services/exercises.test.js`

- [ ] **Step 1: 写失败测试 `tests/services/exercises.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { totalMinutes, recommendByTime } from '../../src/services/exercises.js'

describe('exercises service', () => {
  it('totalMinutes 求和', () => {
    expect(totalMinutes([{ durationMinutes: 15 }, { durationMinutes: 5 }])).toBe(20)
  })
  it('recommendByTime 场景映射', () => {
    expect(recommendByTime('after-meal')).toBe('walk')
    expect(recommendByTime('stress')).toBe('breath')
    expect(recommendByTime('sedentary')).toBe('stretch')
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/services/exercises.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/services/exercises.js`**

```js
import { insertOne, listByOpenid } from './db.js'
import { isValidDuration } from '../utils/validators.js'

export function totalMinutes(list) {
  return list.reduce((s, e) => s + (e.durationMinutes || 0), 0)
}

export function recommendByTime(scene) {
  const map = { 'after-meal': 'walk', 'stress': 'breath', 'sedentary': 'stretch' }
  return map[scene] || 'walk'
}

export async function createExercise({ openid, type, durationMinutes, guided, note }) {
  if (!isValidDuration(durationMinutes)) throw new Error('invalid duration')
  return insertOne('exercises', {
    openid, type, durationMinutes, guided: !!guided,
    note: note || null, recordedAt: new Date()
  })
}

export async function listExercises(openid) {
  return listByOpenid('exercises', openid, 'recordedAt', 'desc')
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/services/exercises.test.js`
Expected: PASS（2 passed）

- [ ] **Step 5: 提交**

```powershell
git add src/services/exercises.js tests/services/exercises.test.js
git commit -m "feat: 运动服务（推荐/求和/记录）及单测"
```

---

## Task 11: 即时建议生成

**Files:**
- Create: `src/services/insights.js`
- Test: `tests/services/insights.test.js`

- [ ] **Step 1: 写失败测试 `tests/services/insights.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { instantAdvice } from '../../src/services/insights.js'

describe('instantAdvice', () => {
  it('辣+紧张 → 散步建议', () => {
    const s = instantAdvice({
      context: 'meal',
      dishTags: ['spicy','oily'],
      mood: 30
    })
    expect(s).toMatch(/散步/)
    expect(s).toMatch(/辣/)
  })
  it('情绪通道低落 → 腹式呼吸建议', () => {
    const s = instantAdvice({ context: 'emotion', mood: 20 })
    expect(s).toMatch(/腹式呼吸/)
  })
  it('评分反酸重 → 避免躺下', () => {
    const s = instantAdvice({
      context: 'rating',
      scores: { bloating: 0, reflux: 3, pain: 0, comfort: 0 }
    })
    expect(s).toMatch(/避免.*躺下|不要躺/)
  })
  it('无特殊输入 → 默认温暖提示', () => {
    const s = instantAdvice({ context: 'meal', dishTags: [], mood: 60 })
    expect(s.length).toBeGreaterThan(0)
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/services/insights.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/services/insights.js`**

```js
export function instantAdvice({ context, dishTags = [], mood = 50, scores = null }) {
  const spicy = dishTags.includes('spicy')
  const oily = dishTags.includes('oily') || dishTags.includes('greasy')
  const lowMood = mood < 40

  if (context === 'rating' && scores) {
    if (scores.reflux >= 2) return '今天反酸比平时重，避免马上躺下，已记下，周末看规律~'
    if (scores.bloating >= 2) return '今天胀气明显，餐后慢慢走走，少吃两口也好~'
    if (scores.pain >= 2) return '今天胃痛偏重，记下了，若持续请看医生，先暖暖胃~'
    return '记录完成，胃的感受你看得很清楚，继续保持~'
  }

  if (context === 'emotion' && lowMood) {
    return '这周压力偏高，试试 5 分钟腹式呼吸，胃也会放松些'
  }

  if (context === 'meal') {
    if (spicy && lowMood) return '这顿偏辣 + 今早情绪紧张，餐后散步 15 分钟，帮消化也缓压力~'
    if (spicy) return '这顿偏辣，餐后散步 15 分钟帮消化，注意别马上躺下~'
    if (oily) return '这顿偏油，多走几步助消化，下一顿清淡些胃更舒服~'
    if (lowMood) return '情绪偏紧，吃饭慢一点，餐后腹式呼吸 5 分钟放松下~'
    return '这顿看着舒心，慢点吃，胃会谢谢你~'
  }

  return '胃小伴在陪着你，记得按时吃饭~'
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/services/insights.test.js`
Expected: PASS（4 passed）

- [ ] **Step 5: 提交**

```powershell
git add src/services/insights.js tests/services/insights.test.js
git commit -m "feat: 即时建议生成及单测"
```

---
## Task 12: 云函数 recognizeMeal（AI 识别）

**Files:**
- Create: `cloudfunctions/shared/foodTags.js`、`cloudfunctions/recognizeMeal/index.js`
- Test: `cloudfunctions/recognizeMeal/__tests__/recognizeMeal.test.js`

- [ ] **Step 1: 写 `cloudfunctions/shared/foodTags.js`（服务端权威表）**

```js
const MAP = {
  '红烧肉': ['spicy','oily'],
  '番茄炒蛋': [],
  '紫菜蛋花汤': ['hot'],
  '麻辣火锅': ['spicy','oily'],
  '冰激凌': ['cold'],
  '生鱼片': ['raw','cold'],
  '炸鸡': ['oily','greasy'],
  '白粥': [],
  '凉拌黄瓜': ['cold'],
  '清蒸鱼': [],
  '炒青菜': [],
  '水饺': [],
  '牛肉面': ['spicy','oily']
}

module.exports = function tagsFor(name) {
  return MAP[name] || []
}
module.exports.MAP = MAP
```

- [ ] **Step 2: 写失败测试 `cloudfunctions/recognizeMeal/__tests__/recognizeMeal.test.js`**

```js
const jest = require('jest-mock')
describe('recognizeMeal handler', () => {
  let handler, axiosPost

  beforeEach(() => {
    jest.resetModules()
    axiosPost = jest.fn()
    jest.doMock('axios', () => ({ post: axiosPost, default: { post: axiosPost } }))
    handler = require('../index.js')
  })

  it('解析通义返回的菜品并附标签', async () => {
    axiosPost.mockResolvedValue({
      data: { output: { text: '红烧肉,番茄炒蛋,紫菜蛋花汤' } }
    })
    const res = await handler.main({ fileID: 'cloud://x.png', apiKey: 'k' })
    expect(res.dishes.map((d) => d.name)).toEqual(['红烧肉','番茄炒蛋','紫菜蛋花汤'])
    expect(res.dishes[0].tags).toEqual(['spicy','oily'])
    expect(res.dishes[1].tags).toEqual([])
  })

  it('API 出错抛错', async () => {
    axiosPost.mockRejectedValue(new Error('upstream fail'))
    await expect(handler.main({ fileID: 'cloud://x.png', apiKey: 'k' })).rejects.toThrow('识别失败')
  })
})
```

- [ ] **Step 3: 运行验证失败**

Run: `npx jest --config jest.config.cjs recognizeMeal`
Expected: FAIL — `Cannot find module '../index.js'`

- [ ] **Step 4: 写实现 `cloudfunctions/recognizeMeal/index.js`**

```js
const axios = require('axios')
const tagsFor = require('../shared/foodTags.js')

const ENDPOINT = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation'

async function callVision(imageUrl, apiKey) {
  const body = {
    model: 'qwen-vl-plus',
    input: {
      messages: [
        { role: 'user', content: [
          { image: imageUrl },
          { text: '识别这张图里的菜品，用逗号分隔列出菜名，只给名字。' }
        ] }
      ]
    }
  }
  const res = await axios.post(ENDPOINT, body, {
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    timeout: 15000
  })
  return res.data?.output?.text || ''
}

exports.main = async (event) => {
  const apiKey = event.apiKey || process.env.DASHSCOPE_API_KEY
  if (!apiKey) throw new Error('识别失败：缺少 API Key')
  try {
    const text = await callVision(event.fileID, apiKey)
    const names = text.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean)
    const dishes = names.map((name) => ({ name, tags: tagsFor(name) }))
    return { dishes }
  } catch (e) {
    throw new Error('识别失败：' + e.message)
  }
}
```

- [ ] **Step 5: 运行验证通过**

Run: `npx jest --config jest.config.cjs recognizeMeal`
Expected: PASS（2 passed）

- [ ] **Step 6: 提交**

```powershell
git add cloudfunctions/recognizeMeal cloudfunctions/shared
git commit -m "feat: recognizeMeal 云函数（通义视觉识别+菜名打标）及单测"
```

---

## Task 13: 云函数 weeklyInsight（周度聚合）

**Files:**
- Create: `cloudfunctions/shared/dateRange.js`、`cloudfunctions/weeklyInsight/index.js`
- Test: `cloudfunctions/weeklyInsight/__tests__/weeklyInsight.test.js`

- [ ] **Step 1: 写 `cloudfunctions/shared/dateRange.js`**

```js
function startOfWeek(date) {
  const d = new Date(date)
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  d.setHours(0, 0, 0, 0)
  return d
}

module.exports = { startOfWeek }
```

- [ ] **Step 2: 写失败测试 `cloudfunctions/weeklyInsight/__tests__/weeklyInsight.test.js`**

```js
const jest = require('jest-mock')
describe('weeklyInsight', () => {
  let handler, dbMock

  beforeEach(() => {
    jest.resetModules()
    dbMock = { meals: [], ratings: [], emotions: [], exercises: [] }
    jest.doMock('wx-server-sdk', () => ({
      init: () => {},
      database: () => ({
        collection: (name) => ({
          where: () => ({ get: async () => ({ data: dbMock[name] || [] }) })
        })
      }),
      getWXContext: () => ({ OPENID: 'o1' })
    }), { virtual: true })
    handler = require('../index.js')
  })

  it('辣 → 反酸加重 规律', async () => {
    dbMock.meals = [
      { _id: 'm1', startedAt: new Date('2026-06-23T12:00:00+08:00'), dishes: [{ name:'麻辣火锅', tags:['spicy','oily'] }] },
      { _id: 'm2', startedAt: new Date('2026-06-24T12:00:00+08:00'), dishes: [{ name:'白粥', tags:[] }] }
    ]
    dbMock.ratings = [
      { mealId: 'm1', scores: { bloating:0, reflux:3, pain:0, comfort:0 } },
      { mealId: 'm2', scores: { bloating:0, reflux:0, pain:0, comfort:1 } }
    ]
    dbMock.emotions = [{ mood: 25, recordedAt: new Date('2026-06-23T08:00:00+08:00') }, { mood: 60, recordedAt: new Date('2026-06-24T08:00:00+08:00') }]
    dbMock.exercises = []
    const out = await handler.main({})
    expect(out.rules.some((r) => r.factor.includes('spicy'))).toBe(true)
    expect(out.summary.length).toBeGreaterThan(0)
  })

  it('散步多 → 舒适度 规律', async () => {
    dbMock.meals = [{ _id:'m1', startedAt: new Date('2026-06-23T12:00:00+08:00'), dishes:[] }]
    dbMock.ratings = [{ mealId:'m1', scores:{ bloating:0, reflux:0, pain:0, comfort:2 } }]
    dbMock.emotions = []
    dbMock.exercises = [{ type:'walk', durationMinutes:15, recordedAt: new Date('2026-06-23T13:00:00+08:00') }]
    const out = await handler.main({})
    expect(out.rules.some((r) => r.factor === 'walk')).toBe(true)
  })
})
```

- [ ] **Step 3: 运行验证失败**

Run: `npx jest --config jest.config.cjs weeklyInsight`
Expected: FAIL — `Cannot find module '../index.js'`

- [ ] **Step 4: 写实现 `cloudfunctions/weeklyInsight/index.js`**

```js
const cloud = require('wx-server-sdk')
const { startOfWeek } = require('../shared/dateRange.js')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async () => {
  const openid = cloud.getWXContext().OPENID
  const db = cloud.database()
  const weekStart = startOfWeek(new Date())

  const [meals, ratings, emotions, exercises] = await Promise.all([
    db.collection('meals').where({ openid }).get(),
    db.collection('mealRatings').where({ openid }).get(),
    db.collection('emotions').where({ openid }).get(),
    db.collection('exercises').where({ openid }).get()
  ])

  const rules = []

  const spicyMeals = meals.data.filter((m) => m.dishes?.some((d) => d.tags.includes('spicy')))
  if (spicyMeals.length > 0) {
    const spicyReflux = avg(ratings.data.filter((r) => spicyMeals.some((m) => m._id === r.mealId)).map((r) => r.scores.reflux))
    const otherReflux = avg(ratings.data.filter((r) => !spicyMeals.some((m) => m._id === r.mealId)).map((r) => r.scores.reflux))
    if (spicyReflux > otherReflux + 0.5) {
      rules.push({ factor: 'spicy', effect: `reflux+${(spicyReflux - otherReflux).toFixed(1)}`, confidence: 0.7 })
    }
  }

  const lowMoodDays = emotions.data.filter((e) => e.mood < 40)
  if (lowMoodDays.length > 2) {
    rules.push({ factor: 'stress', effect: '情绪偏低', confidence: 0.6 })
  }

  const walkDays = new Set(exercises.data.filter((e) => e.type === 'walk').map((e) => new Date(e.recordedAt).toDateString()))
  if (walkDays.size >= 2) {
    const walkComfort = avg(ratings.data.filter((r) => walkDays.has(new Date(r.ratedAt || r.createdAt || r.recordedAt).toDateString())).map((r) => r.scores.comfort))
    rules.push({ factor: 'walk', effect: `comfort+${walkComfort.toFixed(1)}`, confidence: 0.7 })
  }

  const summary = rules.length
    ? '本周发现：' + rules.map((r) => `${r.factor} → ${r.effect}`).join('；')
    : '本周数据还不够，继续记录胃小伴更懂你~'

  return { weekStart, rules, summary }
}

function avg(arr) {
  if (arr.length === 0) return 0
  return arr.reduce((s, v) => s + v, 0) / arr.length
}
```

- [ ] **Step 5: 运行验证通过**

Run: `npx jest --config jest.config.cjs weeklyInsight`
Expected: PASS（2 passed）

- [ ] **Step 6: 提交**

```powershell
git add cloudfunctions/weeklyInsight cloudfunctions/shared/dateRange.js
git commit -m "feat: weeklyInsight 云函数（辣/散步规律聚合）及单测"
```

---
## Task 14: 全量测试门禁脚本

**Files:**
- Modify: `package.json`（补 `test:all`）
- Create: `scripts/test-all.ps1`

- [ ] **Step 1: 写 `scripts/test-all.ps1`**

```powershell
Write-Host "=== vitest (前端) ==="
npx vitest run
if ($LASTEXITCODE -ne 0) { throw "前端测试失败" }
Write-Host "=== jest (云函数) ==="
npx jest --config jest.config.cjs
if ($LASTEXITCODE -ne 0) { throw "云函数测试失败" }
Write-Host "全部测试通过"
```

- [ ] **Step 2: 确认 `package.json` 含 test:all**

（Task 1 Step 6 已写入）`"test:all": "pwsh scripts/test-all.ps1"`。

- [ ] **Step 3: 运行门禁**

Run: `npm test`
Expected: 所有前端测试 PASS

Run: `npm run test:cloud`
Expected: 所有云函数测试 PASS

- [ ] **Step 4: 提交**

```powershell
git add scripts/test-all.ps1 package.json
git commit -m "chore: 全量测试门禁脚本"
```

---

## Task 15: 用户 Store 与登录

**Files:**
- Create: `src/stores/user.js`、`src/services/auth.js`
- Test: `tests/services/auth.test.js`

- [ ] **Step 1: 写失败测试 `tests/services/auth.test.js`**

```js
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
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/services/auth.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/services/auth.js`**

```js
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
```

> 说明：`login` 云函数为返回 openid 的薄封装，部署时新建 `cloudfunctions/login/index.js`:
> ```js
> const cloud = require('wx-server-sdk'); cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
> exports.main = async () => ({ openid: cloud.getWXContext().OPENID })
> ```
> 并新建 `cloudfunctions/login/package.json`:
> ```json
> { "name": "login", "version": "1.0.0", "main": "index.js", "dependencies": { "wx-server-sdk": "latest" } }
> ```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/services/auth.test.js`
Expected: PASS（1 passed）

- [ ] **Step 5: 写 `src/stores/user.js`**

```js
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
```

- [ ] **Step 6: 运行前端全量测试**

Run: `npm test`
Expected: PASS

- [ ] **Step 7: 提交**

```powershell
git add src/stores/user.js src/services/auth.js tests/services/auth.test.js
git commit -m "feat: 用户登录与 Pinia store 及单测"
```

---
## Task 16: 通用组件 — TagChip 与 RatingSlider

**Files:**
- Create: `src/components/TagChip.vue`、`src/components/RatingSlider.vue`

> UI 组件以手动验证代替自动化测试。

- [ ] **Step 1: 写 `src/components/TagChip.vue`**

```vue
<template>
  <view class="chip" :class="{ on: active }" @tap="$emit('toggle')">
    <text>{{ label }}</text>
  </view>
</template>
<script setup>
defineProps({ label: String, active: Boolean })
defineEmits(['toggle'])
</script>
<style scoped>
.chip { display:inline-flex; padding:8rpx 20rpx; border-radius:32rpx; background:#e5e7eb; color:#374151; font-size:26rpx; margin:6rpx; }
.chip.on { background:#16a34a; color:#fff; }
</style>
```

- [ ] **Step 2: 写 `src/components/RatingSlider.vue`**

```vue
<template>
  <view class="row">
    <view class="title">{{ dim.cn }}</view>
    <view class="desc">{{ dim.desc }}</view>
    <view class="levels">
      <view
        v-for="(lv, i) in dim.levels"
        :key="i"
        class="lv"
        :class="{ sel: modelValue === i }"
        @tap="$emit('update:modelValue', i)"
      >{{ lv }}</view>
    </view>
  </view>
</template>
<script setup>
defineProps({ dim: Object, modelValue: Number })
defineEmits(['update:modelValue'])
</script>
<style scoped>
.row { margin-bottom: 32rpx; }
.title { font-size:30rpx; font-weight:600; color:#111827; }
.desc { font-size:24rpx; color:#6b7280; margin:6rpx 0 12rpx; }
.levels { display:flex; }
.lv { flex:1; text-align:center; padding:16rpx 0; background:#f3f4f6; color:#6b7280; font-size:26rpx; border:1rpx solid #e5e7eb; }
.lv.sel { background:#16a34a; color:#fff; border-color:#16a34a; }
</style>
```

- [ ] **Step 3: 手动验证**

在微信开发者工具中临时把 `pages/today/index.vue` 引用两个组件并 `npm run dev:mp-weixin` 编译预览：
- TagChip 点击后 `on` 样式切换（绿底白字）
- RatingSlider 点击「中」后该格高亮，`modelValue` 变为 2

验证后还原 `pages/today/index.vue` 进入 Task 18。

- [ ] **Step 4: 提交**

```powershell
git add src/components/TagChip.vue src/components/RatingSlider.vue
git commit -m "feat: TagChip 与 RatingSlider 组件"
```

---

## Task 17: 通用组件 — EmotionPicker / MealCard / TrendChart

**Files:**
- Create: `src/components/EmotionPicker.vue`、`src/components/MealCard.vue`、`src/components/TrendChart.vue`

- [ ] **Step 1: 写 `src/components/EmotionPicker.vue`**

```vue
<template>
  <view class="wrap">
    <slider :value="modelValue" :min="0" :max="100" :step="1" activeColor="#16a34a"
      @change="(e) => $emit('update:modelValue', e.detail.value)" />
    <view class="labels"><text>低迷</text><text>平和</text><text>愉悦</text></view>
  </view>
</template>
<script setup>
defineProps({ modelValue: Number })
defineEmits(['update:modelValue'])
</script>
<style scoped>
.wrap { margin: 24rpx 0; }
.labels { display:flex; justify-content:space-between; color:#9ca3af; font-size:24rpx; }
</style>
```

- [ ] **Step 2: 写 `src/components/MealCard.vue`**

```vue
<template>
  <view class="card">
    <view class="head">
      <text class="type">{{ mealTypeText }}</text>
      <text class="time">{{ timeText }}</text>
    </view>
    <view class="dishes">
      <text v-for="(d, i) in meal.dishes" :key="i" class="dish">{{ d.name }}</text>
    </view>
    <view class="tags">
      <text v-for="(t, i) in allTags" :key="i" class="tag">{{ t }}</text>
    </view>
    <view class="foot">
      <text v-if="rated" class="rated">已评分</text>
      <text v-else class="unrated" @tap="$emit('rate')">去评分 ›</text>
    </view>
  </view>
</template>
<script setup>
import { computed } from 'vue'
import { mealTypeLabel } from '../services/meals.js'
import { labelById } from '../constants/labels.js'

const props = defineProps({ meal: Object, rated: Boolean })
defineEmits(['rate'])

const mealTypeText = computed(() => mealTypeLabel(props.meal.mealType))
const timeText = computed(() => new Date(props.meal.startedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }))
const allTags = computed(() => {
  const ids = [...new Set(props.meal.dishes?.flatMap((d) => d.tags) || [])]
  return ids.map((id) => labelById(id)?.cn).filter(Boolean)
})
</script>
<style scoped>
.card { background:#fff; border-radius:20rpx; padding:24rpx; margin:16rpx; }
.head { display:flex; justify-content:space-between; color:#6b7280; font-size:26rpx; }
.dishes { margin:12rpx 0; }
.dish { margin-right:16rpx; color:#111827; font-size:28rpx; }
.tags { display:flex; flex-wrap:wrap; }
.tag { background:#fef3c7; color:#92400e; font-size:22rpx; padding:4rpx 14rpx; border-radius:20rpx; margin:6rpx 6rpx 0 0; }
.foot { margin-top:16rpx; }
.rated { color:#16a34a; font-size:24rpx; }
.unrated { color:#2563eb; font-size:24rpx; }
</style>
```

- [ ] **Step 3: 写 `src/components/TrendChart.vue`（uCharts 封装）**

```vue
<template>
  <view class="chart"><canvas canvas-id="trend" id="trend" class="cv" @touchstart="touch" /></view>
</template>
<script setup>
import { onMounted, watch } from 'vue'
import uCharts from 'ucharts'

const props = defineProps({ categories: Array, series: Array })

let chart = null
function render() {
  if (!props.categories?.length) return
  const ctx = uni.createCanvasContext('trend')
  chart = new uCharts({
    type: 'line', context: ctx, width: 320, height: 200,
    categories: props.categories, series: props.series,
    legend: { show: true }, xAxis: { disableGrid: true }, yAxis: { gridType: 'dash' }
  })
}
function touch(e) { chart && chart.touchLegend(e) }
onMounted(render)
watch(() => [props.categories, props.series], render)
</script>
<style scoped>
.cv { width: 640rpx; height: 400rpx; }
</style>
```

- [ ] **Step 4: 手动验证**

在开发者工具预览：EmotionPicker 拖动滑块组件响应；MealCard 传入一个 mock meal 对象展示菜品/标签/「去评分」；TrendChart 渲染一条折线（至少 3 个数据点）。

- [ ] **Step 5: 提交**

```powershell
git add src/components/EmotionPicker.vue src/components/MealCard.vue src/components/TrendChart.vue
git commit -m "feat: EmotionPicker/MealCard/TrendChart 组件"
```

---

## Task 18: 今天页 + GreetingBar + QuickActions + today store

**Files:**
- Create: `src/components/GreetingBar.vue`、`src/components/QuickActions.vue`、`src/stores/today.js`、`src/pages/today/index.vue`

- [ ] **Step 1: 写 `src/components/GreetingBar.vue`**

```vue
<template>
  <view class="bar">
    <text class="hi">{{ greeting }}，{{ nickname || '胃小伴用户' }}</text>
    <text class="advice">{{ advice }}</text>
  </view>
</template>
<script setup>
import { computed } from 'vue'
defineProps({ nickname: String, advice: String })
const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 11) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})
</script>
<style scoped>
.bar { background:linear-gradient(135deg,#16a34a,#22c55e); color:#fff; border-radius:24rpx; padding:32rpx; margin:16rpx; }
.hi { display:block; font-size:32rpx; font-weight:600; }
.advice { display:block; margin-top:12rpx; font-size:26rpx; opacity:.95; }
</style>
```

- [ ] **Step 2: 写 `src/components/QuickActions.vue`**

```vue
<template>
  <view class="grid">
    <view class="item" @tap="go('/pages/meal/capture')"><text>🍽️ 记一餐</text></view>
    <view class="item" @tap="go('/pages/meal/rate')"><text>🫃 饭后感受</text></view>
    <view class="item" @tap="go('/pages/emotion/check')"><text>🌤️ 记心情</text></view>
    <view class="item" @tap="go('/pages/exercise/index')"><text>🚶 动一动</text></view>
  </view>
</template>
<script setup>
function go(url) { uni.navigateTo({ url }) }
</script>
<style scoped>
.grid { display:grid; grid-template-columns:1fr 1fr; gap:16rpx; margin:16rpx; }
.item { background:#fff; border-radius:20rpx; padding:36rpx 0; text-align:center; color:#111827; font-size:28rpx; }
</style>
```

- [ ] **Step 3: 写 `src/stores/today.js`**

```js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { listMeals } from '../services/meals.js'
import { listEmotions } from '../services/emotions.js'
import { computeStreak } from '../utils/streak.js'
import { useUserStore } from './user.js'

export const useTodayStore = defineStore('today', () => {
  const recentMeals = ref([])
  const recentEmotions = ref([])
  const advice = ref('胃小伴在陪着你，记得按时吃饭~')

  async function refresh() {
    const user = useUserStore()
    if (!user.openid) return
    const [meals, emos] = await Promise.all([
      listMeals(user.openid), listEmotions(user.openid)
    ])
    recentMeals.value = meals.slice(0, 5)
    recentEmotions.value = emos.slice(0, 5)
    const allDates = [
      ...meals.map((m) => m.startedAt),
      ...emos.map((e) => e.recordedAt)
    ]
    user.setStreak(computeStreak(allDates, new Date()))
  }

  return { recentMeals, recentEmotions, advice, refresh }
})
```

> 注：`computeStreak` 在 Task 25 才创建；Task 18 本步先把 store 写好但**注释掉 streak 两行**，待 Task 25 接入。即 Step 3 实际提交版本去掉 `computeStreak` import 与 `user.setStreak(...)` 行；Task 25 Step 5 再加回。

- [ ] **Step 4: 写 `src/pages/today/index.vue`**

```vue
<template>
  <view class="page">
    <GreetingBar :nickname="user.nickname" :advice="today.advice" />
    <QuickActions />
    <view class="section">
      <text class="title">最近餐次</text>
      <MealCard v-for="m in today.recentMeals" :key="m._id" :meal="m" :rated="!!m.rated" @rate="goRate(m)" />
      <text v-if="today.recentMeals.length === 0" class="empty">还没有记录，点「记一餐」开始吧~</text>
    </view>
  </view>
</template>
<script setup>
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import GreetingBar from '../../components/GreetingBar.vue'
import QuickActions from '../../components/QuickActions.vue'
import MealCard from '../../components/MealCard.vue'

const user = useUserStore()
const today = useTodayStore()

onShow(async () => {
  if (!user.openid) await user.ensureLogin({ nickname: '胃小伴用户', avatarUrl: '' })
  await today.refresh()
})

function goRate(m) { uni.navigateTo({ url: '/pages/meal/rate?mealId=' + m._id }) }
</script>
<style scoped>
.page { padding-bottom: 40rpx; }
.section { margin: 16rpx; }
.title { font-size:28rpx; font-weight:600; color:#374151; margin:16rpx 8rpx; }
.empty { color:#9ca3af; font-size:26rpx; display:block; text-align:center; margin-top:40rpx; }
</style>
```

- [ ] **Step 5: 手动验证**

`npm run dev:mp-weixin` → 微信开发者工具打开 `pages/today/index`：
- 顶部绿色 GreetingBar 显示问候 + 默认建议
- 四个 QuickActions 可点击跳转
- 列表为空时显示引导文案
- 重新进入页面 `onShow` 触发 `today.refresh()`

- [ ] **Step 6: 提交**

```powershell
git add src/components/GreetingBar.vue src/components/QuickActions.vue src/stores/today.js src/pages/today/
git commit -m "feat: 今天页（问候+建议+快速入口+餐次列表）"
```

---
## Task 19: 记一餐页（拍照→识别→确认）

**Files:**
- Create: `src/pages/meal/capture.vue`

- [ ] **Step 1: 写 `src/pages/meal/capture.vue`**

```vue
<template>
  <view class="page">
    <view v-if="!fileID" class="picker" @tap="choose">
      <text>📷 拍照或选图</text>
    </view>
    <view v-else>
      <image :src="fileID" mode="aspectFill" class="img" />
      <view class="dishes">
        <view v-for="(d, i) in dishes" :key="i" class="dish">
          <text class="name">{{ d.name }}</text>
          <view class="tags">
            <TagChip v-for="t in allLabels" :key="t.id" :label="t.cn"
              :active="d.tags.includes(t.id)" @toggle="toggleTag(i, t.id)" />
          </view>
          <text class="del" @tap="dishes.splice(i,1)">删除</text>
        </view>
      </view>
      <button @tap="confirm">确认记录</button>
    </view>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { LABELS } from '../../constants/labels.js'
import { createMeal } from '../../services/meals.js'
import { instantAdvice } from '../../services/insights.js'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import TagChip from '../../components/TagChip.vue'

const user = useUserStore()
const today = useTodayStore()
const allLabels = LABELS
const fileID = ref('')
const dishes = ref([])

function choose() {
  uni.chooseImage({
    count: 1, sourceType: ['album','camera'],
    success: async (res) => {
      const temp = res.tempFilePaths[0]
      const cloudPath = 'meals/' + Date.now() + '.jpg'
      const up = await wx.cloud.uploadFile({ cloudPath, filePath: temp })
      fileID.value = up.fileID
      await recognize()
    }
  })
}

async function recognize() {
  try {
    uni.showLoading({ title: '识别中…' })
    const res = await wx.cloud.callFunction({ name: 'recognizeMeal', data: { fileID: fileID.value } })
    dishes.value = res.result.dishes
    uni.hideLoading()
  } catch (e) {
    uni.hideLoading()
    uni.showToast({ title: '识别失败，请手动填', icon: 'none' })
    dishes.value = [{ name: '未知菜品', tags: [] }]
  }
}

function toggleTag(dishIndex, tagId) {
  const tags = dishes.value[dishIndex].tags
  const idx = tags.indexOf(tagId)
  if (idx >= 0) tags.splice(idx, 1); else tags.push(tagId)
}

async function confirm() {
  const mealType = guessMealType()
  await createMeal({
    openid: user.openid, mealType, startedAt: new Date(),
    fileID: fileID.value, dishes: dishes.value
  })
  today.advice = instantAdvice({ context: 'meal', dishTags: dishes.value.flatMap((d) => d.tags), mood: 50 })
  uni.showToast({ title: '已记录', icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}

function guessMealType() {
  const h = new Date().getHours()
  if (h < 10) return 'breakfast'
  if (h < 14) return 'lunch'
  if (h < 17) return 'snack'
  return 'dinner'
}
</script>
<style scoped>
.picker { margin:32rpx; padding:120rpx 0; text-align:center; background:#fff; border-radius:24rpx; color:#6b7280; }
.img { width:100%; height:360rpx; border-radius:20rpx; }
.dishes { margin:24rpx 0; }
.dish { background:#fff; border-radius:20rpx; padding:24rpx; margin:16rpx; }
.name { font-size:30rpx; font-weight:600; }
.tags { display:flex; flex-wrap:wrap; margin:12rpx 0; }
.del { color:#ef4444; font-size:24rpx; }
button { background:#16a34a; color:#fff; border-radius:40rpx; margin:24rpx; }
</style>
```

- [ ] **Step 2: 手动验证**

- 进入「记一餐」→ 选图/拍照 → 上传 → 调 `recognizeMeal` 返回菜品列表（开发期可用通用图片）
- 点 TagChip 切换标签、点删除移除菜品
- 点「确认记录」→ Toast「已记录」→ 返回今天页 → 顶部建议更新为即时建议文案
- 数据库 meals 集合出现新记录

- [ ] **Step 3: 提交**

```powershell
git add src/pages/meal/capture.vue
git commit -m "feat: 记一餐页（拍照→AI识别→标签确认→入库）"
```

---

## Task 20: 饭后评分页

**Files:**
- Create: `src/pages/meal/rate.vue`

- [ ] **Step 1: 写 `src/pages/meal/rate.vue`**

```vue
<template>
  <view class="page">
    <view class="tip" v-if="prediction">预计管饱约 {{ prediction }} 小时（参考）</view>
    <RatingSlider v-for="d in dims" :key="d.id" :dim="d" v-model="scores[d.id]" />
    <view class="hunger">
      <text class="h">下一顿时感受（可选）</text>
      <view class="opts">
        <text v-for="o in hungerOpts" :key="o.v" class="opt" :class="{sel: hunger===o.v}" @tap="hunger=o.v">{{ o.t }}</text>
      </view>
    </view>
    <button @tap="submit">完成评分</button>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { DIMENSIONS } from '../../constants/dimensions.js'
import { saveRating } from '../../services/ratings.js'
import { instantAdvice } from '../../services/insights.js'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import RatingSlider from '../../components/RatingSlider.vue'

const dims = DIMENSIONS
const user = useUserStore()
const today = useTodayStore()
const scores = ref({ bloating:0, reflux:0, pain:0, comfort:0 })
const hunger = ref(null)
const prediction = ref(null)
const hungerOpts = [{ v:'notHungry', t:'还不饿' }, { v:'justRight', t:'正好' }, { v:'overHungry', t:'饿过了' }]

let mealId = ''
onLoad((q) => {
  if (q.mealId) mealId = q.mealId
  if (q.prediction) prediction.value = Number(q.prediction)
})

async function submit() {
  await saveRating({ openid: user.openid, mealId, scores: scores.value, hungerBeforeNext: hunger.value })
  today.advice = instantAdvice({ context: 'rating', scores: scores.value })
  uni.showToast({ title: '已记录', icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}
</script>
<style scoped>
.page { padding:24rpx; }
.tip { background:#ecfdf5; color:#065f46; padding:16rpx; border-radius:16rpx; font-size:26rpx; margin-bottom:24rpx; }
.hunger { margin:24rpx 0; }
.h { color:#374151; font-size:28rpx; }
.opts { display:flex; margin-top:12rpx; }
.opt { flex:1; text-align:center; padding:16rpx 0; background:#f3f4f6; color:#6b7280; border:1rpx solid #e5e7eb; }
.opt.sel { background:#16a34a; color:#fff; }
button { background:#16a34a; color:#fff; border-radius:40rpx; }
</style>
```

- [ ] **Step 2: 在 MealCard「去评分」时带 prediction**

Modify `src/pages/today/index.vue` 的 `goRate`（Task 18 Step 4）:
```js
function goRate(m) {
  uni.navigateTo({ url: '/pages/meal/rate?mealId=' + m._id + '&prediction=' + (m.predictedFullHours || '') })
}
```

- [ ] **Step 3: 手动验证**

- 从 MealCard「去评分」带 `mealId`、`prediction` 进入 → 四维度默认「无」+ 预计管饱提示
- 逐维度点选档位
- 选「还不饿」等可选项（可跳过）
- 点「完成评分」→ Toast → 返回 → 今天页建议更新（反酸重时为「避免躺下」）
- 数据库 mealRatings 出现关联记录

- [ ] **Step 4: 提交**

```powershell
git add src/pages/meal/rate.vue src/pages/today/index.vue
git commit -m "feat: 饭后评分页（四维度+主观饥饿+预测提示）"
```

---

## Task 21: 情绪打卡页与随心记页

**Files:**
- Create: `src/pages/emotion/check.vue`、`src/pages/emotion/note.vue`

- [ ] **Step 1: 写 `src/pages/emotion/check.vue`（定时通道）**

```vue
<template>
  <view class="page">
    <text class="title">此刻心情</text>
    <EmotionPicker v-model="mood" />
    <text class="title">情境标签（可多选）</text>
    <view class="tags">
      <TagChip v-for="t in tags" :key="t.id" :label="t.cn" :active="selected.includes(t.id)" @toggle="toggle(t.id)" />
    </view>
    <button @tap="submit">记录</button>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { EMOTION_TAGS } from '../../constants/emotionTags.js'
import { createEmotion } from '../../services/emotions.js'
import { instantAdvice } from '../../services/insights.js'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import EmotionPicker from '../../components/EmotionPicker.vue'
import TagChip from '../../components/TagChip.vue'

const user = useUserStore()
const today = useTodayStore()
const tags = EMOTION_TAGS
const mood = ref(50)
const selected = ref([])
function toggle(id) { const i = selected.value.indexOf(id); if (i>=0) selected.value.splice(i,1); else selected.value.push(id) }
async function submit() {
  await createEmotion({ openid: user.openid, channel: 'scheduled', mood: mood.value, tags: selected.value })
  today.advice = instantAdvice({ context: 'emotion', mood: mood.value })
  uni.showToast({ title: '已记录', icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}
</script>
<style scoped>
.page { padding:24rpx; }
.title { display:block; font-size:28rpx; font-weight:600; color:#374151; margin:16rpx 0; }
.tags { display:flex; flex-wrap:wrap; }
button { background:#16a34a; color:#fff; border-radius:40rpx; margin-top:24rpx; }
</style>
```

- [ ] **Step 2: 写 `src/pages/emotion/note.vue`（随心记通道）**

```vue
<template>
  <view class="page">
    <textarea v-model="text" placeholder="随手写一笔此刻心情…" class="ta" />
    <text class="title">情绪强度</text>
    <EmotionPicker v-model="mood" />
    <button @tap="submit">记录</button>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { createEmotion } from '../../services/emotions.js'
import { instantAdvice } from '../../services/insights.js'
import { useUserStore } from '../../stores/user.js'
import { useTodayStore } from '../../stores/today.js'
import EmotionPicker from '../../components/EmotionPicker.vue'

const user = useUserStore()
const today = useTodayStore()
const text = ref('')
const mood = ref(50)

async function submit() {
  await createEmotion({ openid: user.openid, channel: 'freeNote', mood: mood.value, tags: [], text: text.value })
  today.advice = instantAdvice({ context: 'emotion', mood: mood.value })
  uni.showToast({ title: '已记录', icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}
</script>
<style scoped>
.page { padding:24rpx; }
.ta { width:100%; height:200rpx; background:#fff; border-radius:16rpx; padding:20rpx; font-size:28rpx; }
.title { display:block; font-size:28rpx; font-weight:600; color:#374151; margin:16rpx 0; }
button { background:#16a34a; color:#fff; border-radius:40rpx; margin-top:24rpx; }
</style>
```

- [ ] **Step 3: 手动验证**

- 进入「记心情」→ 滑滑块、勾标签 → 记录 → 建议更新（低落时为腹式呼吸建议）
- 随心记输入文字、滑滑块 → 记录 → emotions 集合 channel=freeNote 记录、tags 由关键词提取

- [ ] **Step 4: 提交**

```powershell
git add src/pages/emotion/
git commit -m "feat: 定时情绪打卡页与随心记页"
```

---
## Task 22: 动一动页

**Files:**
- Create: `src/pages/exercise/index.vue`
- Create: `src/static/walk.gif`、`src/static/breath.gif`、`src/static/stretch.gif`

- [ ] **Step 1: 写 `src/pages/exercise/index.vue`**

```vue
<template>
  <view class="page">
    <view class="rec">💡 餐后建议散步 15 分钟，助消化；餐后 1 小时内避免剧烈运动</view>
    <view class="guided">
      <text class="title">精选引导</text>
      <view class="card" v-for="g in guided" :key="g.id" @tap="startGuided(g)">
        <image :src="g.gif" mode="aspectFit" class="gif" />
        <view class="info">
          <text class="name">{{ g.cn }}</text>
          <text class="min">{{ g.defaultMin }} 分钟</text>
          <text class="tip">{{ g.tip }}</text>
        </view>
      </view>
    </view>
    <view class="free">
      <text class="title">自由记录</text>
      <picker :range="typeNames" @change="onPickType">
        <text class="pick">类型：{{ curType?.cn || '请选择' }}</text>
      </picker>
      <view class="dur">
        <text>时长(分钟)</text>
        <input type="number" v-model="duration" class="input" />
      </view>
      <button @tap="submitFree">记录</button>
    </view>
  </view>
</template>
<script setup>
import { ref } from 'vue'
import { EXERCISE_TYPES, exerciseById } from '../../constants/exerciseTypes.js'
import { createExercise } from '../../services/exercises.js'
import { useUserStore } from '../../stores/user.js'

const user = useUserStore()
const guided = [
  { id:'walk', cn:'餐后散步', defaultMin:15, gif:'/static/walk.gif', tip:'餐后 1 小时内避免剧烈运动' },
  { id:'breath', cn:'腹式呼吸', defaultMin:5, gif:'/static/breath.gif', tip:'调节自主神经，缓压力型不适' },
  { id:'stretch', cn:'温和拉伸', defaultMin:8, gif:'/static/stretch.gif', tip:'舒缓久坐腹腔' }
]
const typeNames = EXERCISE_TYPES.map((t) => t.cn)
const curType = ref(null)
const duration = ref(10)

function onPickType(e) { curType.value = EXERCISE_TYPES[e.detail.value] }

async function startGuided(g) {
  const t = exerciseById(g.id)
  await createExercise({ openid: user.openid, type: g.id, durationMinutes: t.defaultMin, guided: true })
  uni.showToast({ title: `开始 ${g.cn}（动图引导）`, icon: 'none' })
}

async function submitFree() {
  if (!curType.value) { uni.showToast({ title:'请选类型', icon:'none' }); return }
  await createExercise({ openid: user.openid, type: curType.value.id, durationMinutes: Number(duration.value), guided: false })
  uni.showToast({ title: '已记录', icon: 'success' })
}
</script>
<style scoped>
.page { padding:24rpx; }
.rec { background:#ecfdf5; color:#065f46; padding:16rpx; border-radius:12rpx; font-size:26rpx; }
.title { display:block; font-size:28rpx; font-weight:600; color:#374151; margin:20rpx 0 12rpx; }
.card { display:flex; background:#fff; border-radius:20rpx; padding:20rpx; margin:12rpx 0; align-items:center; }
.gif { width:120rpx; height:120rpx; }
.info { margin-left:20rpx; }
.name { font-size:30rpx; font-weight:600; }
.min { display:block; color:#6b7280; font-size:24rpx; }
.tip { display:block; color:#9ca3af; font-size:22rpx; margin-top:6rpx; }
.pick { display:block; background:#fff; padding:20rpx; border-radius:12rpx; color:#374151; }
.dur { display:flex; align-items:center; margin:16rpx 0; gap:16rpx; }
.input { flex:1; background:#fff; border-radius:12rpx; padding:16rpx; }
button { background:#16a34a; color:#fff; border-radius:40rpx; }
</style>
```

- [ ] **Step 2: 准备动图资源**

在 `src/static/` 放入三张 GIF（开发期可用任意 120×120 占位动图，命名 `walk.gif`/`breath.gif`/`stretch.gif`）；正式上线替换为设计稿动图。在 `README.md`「资源」章节记录命名约定。

- [ ] **Step 3: 手动验证**

- 进入动一动 → 餐后建议文案显示（含「餐后 1 小时内避免剧烈运动」）
- 三个引导卡片点击 → exercises 集合出现 guided=true 记录 + Toast
- 自由记录选类型 + 时长 → 记录入库

- [ ] **Step 4: 提交**

```powershell
git add src/pages/exercise/index.vue src/static/*.gif
git commit -m "feat: 动一动页（场景引导卡片+自由记录）"
```

---

## Task 23: 洞察页（规律卡片 + 趋势图 + 周报）

**Files:**
- Create: `src/services/insightsApi.js`、`src/pages/insights/index.vue`

- [ ] **Step 1: 写 `src/services/insightsApi.js`**

```js
import { listByOpenid } from './db.js'
import { toDateKey } from '../utils/time.js'
import { averageScores } from './ratings.js'

export async function fetchWeeklyInsight() {
  const res = await wx.cloud.callFunction({ name: 'weeklyInsight', data: {} })
  return res.result
}

export async function fetchDailyComfortTrend(openid, days = 7) {
  const meals = await listByOpenid('meals', openid, 'startedAt', 'desc')
  const ratings = await listByOpenid('mealRatings', openid, 'ratedAt', 'desc')
  const ratingByMeal = new Map(ratings.map((r) => [r.mealId, r]))
  const byDay = {}
  for (const m of meals) {
    const r = ratingByMeal.get(m._id)
    if (!r) continue
    const key = toDateKey(new Date(m.startedAt))
    byDay[key] = byDay[key] || []
    byDay[key].push(r)
  }
  const categories = Object.keys(byDay).sort().slice(-days)
  const series = [{ name: '舒适度', data: categories.map((k) => Math.round(averageScores(byDay[k]).comfort * 33.3)) }]
  return { categories, series }
}
```

- [ ] **Step 2: 写 `src/pages/insights/index.vue`**

```vue
<template>
  <view class="page">
    <text class="title">本周你的胃在意什么</text>
    <view class="rules" v-if="insight.rules && insight.rules.length">
      <view class="rule" v-for="(r, i) in insight.rules" :key="i">
        <text class="f">{{ r.factor }}</text>
        <text class="arrow">→</text>
        <text class="e">{{ r.effect }}</text>
      </view>
    </view>
    <text class="empty" v-else>{{ insight.summary || '正在生成本周洞察…' }}</text>
    <text class="summary" v-if="insight.summary && insight.rules.length">{{ insight.summary }}</text>

    <text class="title" style="margin-top:32rpx;">舒适度趋势</text>
    <TrendChart :categories="trend.categories" :series="trend.series" />

    <view class="history">
      <text class="title">历史记录</text>
      <MealCard v-for="m in meals" :key="m._id" :meal="m" :rated="false" />
    </view>
  </view>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { fetchWeeklyInsight, fetchDailyComfortTrend } from '../../services/insightsApi.js'
import { listMeals } from '../../services/meals.js'
import { useUserStore } from '../../stores/user.js'
import TrendChart from '../../components/TrendChart.vue'
import MealCard from '../../components/MealCard.vue'

const user = useUserStore()
const insight = reactive({ rules: [], summary: '' })
const trend = reactive({ categories: [], series: [] })
const meals = ref([])

onShow(async () => {
  if (!user.openid) return
  try {
    const r = await fetchWeeklyInsight()
    insight.rules = r.rules || []
    insight.summary = r.summary || ''
  } catch (e) {
    insight.summary = '本周数据生成中'
  }
  const t = await fetchDailyComfortTrend(user.openid)
  trend.categories = t.categories; trend.series = t.series
  meals.value = (await listMeals(user.openid)).slice(0, 10)
})
</script>
<style scoped>
.page { padding:24rpx; }
.title { display:block; font-size:30rpx; font-weight:600; color:#111827; margin:16rpx 0; }
.rules { background:#fff; border-radius:20rpx; padding:20rpx; }
.rule { display:flex; align-items:center; gap:16rpx; padding:12rpx 0; border-bottom:1rpx solid #f3f4f6; }
.f { color:#b91c1c; font-weight:600; }
.e { color:#374151; }
.empty { color:#9ca3af; font-size:26rpx; }
.summary { display:block; margin-top:16rpx; color:#4b5563; font-size:26rpx; }
.history { margin-top:24rpx; }
</style>
```

- [ ] **Step 3: 手动验证**

- 进入洞察 → 调用 weeklyInsight 云函数 → 显示规律卡片/汇总
- 趋势图渲染最近 7 天舒适度折线
- 历史记录展示最近 10 餐

- [ ] **Step 4: 提交**

```powershell
git add src/pages/insights/index.vue src/services/insightsApi.js
git commit -m "feat: 洞察页（规律卡片+趋势图+历史）与周报调用"
```

---

## Task 24: 我的页（坚持天数 + 提醒设置 + 档案）

**Files:**
- Create: `src/services/profile.js`、`src/pages/mine/index.vue`

- [ ] **Step 1: 写 `src/services/profile.js`**

```js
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
```

> 注：Task 15 已让 users 以 openid 作 `_id` 入库，故 `findOne('users', openid)` 用 `doc(openid)` 直查成立。

- [ ] **Step 2: 写 `src/pages/mine/index.vue`**

```vue
<template>
  <view class="page">
    <view class="head">
      <image :src="avatar || def" class="avatar" />
      <view class="info">
        <text class="name">{{ user.nickname || '胃小伴用户' }}</text>
        <text class="streak">已坚持 {{ user.streakDays }} 天</text>
      </view>
    </view>
    <view class="card">
      <text class="label">饭后评分提醒延迟（分钟）</text>
      <input type="number" v-model="delay" class="input" @blur="saveDelay" />
    </view>
    <view class="card">
      <text class="label">定时情绪打卡时间</text>
      <view class="times">
        <input type="text" v-model="reminder.morning" placeholder="08:00" class="ti" @blur="saveTimes" />
        <input type="text" v-model="reminder.noon" placeholder="12:30" class="ti" @blur="saveTimes" />
        <input type="text" v-model="reminder.evening" placeholder="20:00" class="ti" @blur="saveTimes" />
      </view>
    </view>
    <view class="card">
      <text class="label">手环连接</text>
      <text class="sub">小程序阶段暂未接入，App 阶段启用</text>
    </view>
    <view class="card">
      <text class="label">健康档案</text>
      <text class="sub">小程序阶段暂无危险信号标签，App 阶段接入</text>
    </view>
    <view class="card"><text class="label">关于与帮助</text><text class="sub">胃小伴 v0.1 · 生活方式陪伴，非医疗</text></view>
  </view>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useUserStore } from '../../stores/user.js'
import { getUserProfile, updateReminderTimes, updateRatingDelay } from '../../services/profile.js'

const user = useUserStore()
const avatar = ref('')
const def = '/static/avatar-default.png'
const delay = ref(90)
const reminder = reactive({ morning:'08:00', noon:'12:30', evening:'20:00' })

onShow(async () => {
  if (!user.openid) return
  const p = await getUserProfile(user.openid)
  if (p) {
    avatar.value = p.avatarUrl
    delay.value = p.ratingDelayMinutes || 90
    Object.assign(reminder, p.reminderTimes || {})
  }
})

async function saveDelay() {
  await updateRatingDelay(user.openid, Number(delay.value))
  uni.showToast({ title:'已保存', icon:'success' })
}
async function saveTimes() {
  await updateReminderTimes(user.openid, { ...reminder })
  uni.showToast({ title:'已保存', icon:'success' })
}
</script>
<style scoped>
.page { padding:24rpx; }
.head { display:flex; align-items:center; background:#fff; border-radius:24rpx; padding:24rpx; }
.avatar { width:96rpx; height:96rpx; border-radius:50%; background:#e5e7eb; }
.info { margin-left:24rpx; }
.name { font-size:32rpx; font-weight:600; }
.streak { display:block; color:#16a34a; font-size:24rpx; margin-top:6rpx; }
.card { background:#fff; border-radius:20rpx; padding:24rpx; margin-top:16rpx; }
.label { font-size:28rpx; font-weight:600; color:#374151; }
.sub { display:block; color:#9ca3af; font-size:24rpx; margin-top:8rpx; }
.input { background:#f3f4f6; border-radius:12rpx; padding:16rpx; margin-top:12rpx; }
.times { display:flex; gap:12rpx; margin-top:12rpx; }
.ti { flex:1; background:#f3f4f6; border-radius:12rpx; padding:16rpx; text-align:center; }
</style>
```

- [ ] **Step 3: 准备默认头像资源**

在 `src/static/` 放一张 `avatar-default.png`（任意 96×96 占位图）。

- [ ] **Step 4: 手动验证**

- 进入「我的」→ 显示头像/昵称/坚持天数 0
- 改延迟 → 失焦保存 → Toast；users 集合更新
- 改三个时间 → 失焦保存 → 更新
- 手环连接/健康档案/关于卡片文案展示

- [ ] **Step 5: 提交**

```powershell
git add src/pages/mine/index.vue src/services/profile.js src/static/avatar-default.png
git commit -m "feat: 我的页（坚持天数+提醒设置+档案）"
```

---
## Task 25: 坚持天数维护 + 接入 today store

**Files:**
- Create: `src/utils/streak.js`
- Test: `tests/utils/streak.test.js`
- Modify: `src/stores/today.js`（接入 streak）

- [ ] **Step 1: 写失败测试 `tests/utils/streak.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { computeStreak } from '../../src/utils/streak.js'

describe('computeStreak', () => {
  it('连续日期返回 streak', () => {
    const today = new Date('2026-06-27T10:00:00+08:00')
    const dates = ['2026-06-25','2026-06-26','2026-06-27'].map((d) => new Date(d))
    expect(computeStreak(dates, today)).toBe(3)
  })
  it('中断后只算最近连续段', () => {
    const today = new Date('2026-06-27T10:00:00+08:00')
    const dates = ['2026-06-22','2026-06-26','2026-06-27'].map((d) => new Date(d))
    expect(computeStreak(dates, today)).toBe(2)
  })
  it('空列表返回 0', () => {
    expect(computeStreak([], new Date())).toBe(0)
  })
})
```

- [ ] **Step 2: 运行验证失败**

Run: `npx vitest run tests/utils/streak.test.js`
Expected: FAIL — 模块不存在

- [ ] **Step 3: 写实现 `src/utils/streak.js`**

```js
import { toDateKey } from './time.js'

export function computeStreak(recordDates, today) {
  if (recordDates.length === 0) return 0
  const keys = new Set(recordDates.map((d) => toDateKey(new Date(d))))
  let streak = 0
  const cursor = new Date(today)
  for (;;) {
    const key = toDateKey(cursor)
    if (keys.has(key)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else {
      break
    }
  }
  return streak
}
```

- [ ] **Step 4: 运行验证通过**

Run: `npx vitest run tests/utils/streak.test.js`
Expected: PASS（3 passed）

- [ ] **Step 5: 在 today store 接入 streak**

Modify `src/stores/today.js` 的 `refresh`：把 Task 18 Step 3 中临时注释的 streak 两行启用。最终 `refresh` 函数体为：
```js
async function refresh() {
  const user = useUserStore()
  if (!user.openid) return
  const [meals, emos] = await Promise.all([
    listMeals(user.openid), listEmotions(user.openid)
  ])
  recentMeals.value = meals.slice(0, 5)
  recentEmotions.value = emos.slice(0, 5)
  const allDates = [
    ...meals.map((m) => m.startedAt),
    ...emos.map((e) => e.recordedAt)
  ]
  user.setStreak(computeStreak(allDates, new Date()))
}
```
并确保文件顶部含 `import { computeStreak } from '../utils/streak.js'`。

- [ ] **Step 6: 全量测试 + 手动联动验证**

Run: `npm test` → PASS
Run: `npm run test:cloud` → PASS

手动：连续两天记录餐次 → 我的页坚持天数显示 2。

- [ ] **Step 7: 提交**

```powershell
git add src/utils/streak.js tests/utils/streak.test.js src/stores/today.js
git commit -m "feat: 坚持天数计算与同步"
```

---

## Task 26: README 与部署说明

**Files:**
- Create: `README.md`（覆盖脚手架默认）

- [ ] **Step 1: 写 `README.md`**

```markdown
# 胃小伴 微信小程序 MVP

胃健康生活方式陪伴应用，跑通「饮食拍照记录 → 饭后评分 → 情绪打卡 → 运动记录 → 即时建议 → 周度洞察」核心闭环。

## 技术栈
- uni-app (Vue 3) 编译微信小程序
- 微信云开发（云函数 + 云数据库 + 云存储）
- 通义千问视觉 API（菜名识别，云函数代理）
- vitest（前端单测）/ jest（云函数单测）

## 目录
- `src/` 前端（页面/组件/services/stores/utils/constants）
- `cloudfunctions/` 云函数（recognizeMeal / weeklyInsight / login）
- `tests/` 前端单测
- `scripts/test-all.ps1` 全量测试门禁

## 开发
    npm install
    npm run dev:mp-weixin      # 用微信开发者工具打开 dist/dev/mp-weixin
    npm test                   # 前端单测
    npm run test:cloud         # 云函数单测
    npm run test:all           # 全量门禁

## 环境配置
1. 微信开发者工具开通云开发，记下 envId，替换 `src/main.js` 与 `src/manifest.json` 中的 `your-wx-cloud-envId`。
2. 云函数环境变量：`recognizeMeal` 配置 `DASHSCOPE_API_KEY`。
3. 在云数据库建立 6 个集合：users / meals / mealRatings / emotions / exercises / insights。
4. 部署云函数：`recognizeMeal` / `weeklyInsight` / `login`（开发者工具右键「上传并部署：云端安装依赖」）。

## 资源
- 运动引导动图：`src/static/walk.gif` / `breath.gif` / `stretch.gif`（120×120）
- 默认头像：`src/static/avatar-default.png`（96×96）

## 非目标（YAGNI）
- 不做医疗诊断/复诊报告
- 不做热量营养精确计算
- 不做多用户社交
- 不做手环对接（App 阶段）
- 不做方案 C 智能主动提醒（后续迭代）
- 随心记语音输入拟在后续迭代加入（MVP 仅文字 + 情绪强度 + 标签）
```

- [ ] **Step 2: 提交**

```powershell
git add README.md
git commit -m "docs: README 与部署说明"
```

---

## Self-Review

**1. 规格覆盖对照（spec → task）**
- 饮食拍照（一图多菜分别打标）：Task 5(标签映射) + Task 12(识别云函数) + Task 19(记一餐页) ✅
- 饭后评分四维度带解释文案：Task 3(dimensions) + Task 8(ratings) + Task 20(评分页) ✅
- 饭后评分屏纯净、仅四维度、10秒结束：Task 20（仅维度+可选主观，无必答卡点）✅
- 预计管饱独立线（预测展示 + 实际=下一顿-上一顿 + 主观可选）：Task 7(actualFullHours) + Task 20(预测提示+主观hunger) ✅
- 去掉卡点式"我饿了"：Task 19 记下一顿无前置条件 ✅
- 情绪定时打卡（滑块+情境标签）：Task 9 + Task 21(check) ✅
- 随心记（文字/表情级标签）：Task 9 + Task 21(note)（语音以 YAGNI 暂不引入，README 非目标已记录）✅
- 情绪三通道中"手环"App阶段：spec 明确小程序不做，本计划未含手环，符合范围 ✅
- 运动场景推荐（散步/腹式呼吸/拉伸）+ 自由记录：Task 3(exerciseTypes) + Task 10 + Task 22 ✅
- 运动引导（动图+文字要点+胃部友好度提示）：Task 22（动图+tip 文案含"餐后1小时避免剧烈运动"）✅
- 运动纳入四维关联：Task 13(weeklyInsight 含 walk 规律) ✅
- 即时建议（每次记录后单条建议）：Task 11(instantAdvice) + 各记录页调用 ✅
- 周度洞察（因素→症状稳定关联，量化结论）：Task 13 + Task 23 ✅
- 4 Tab 导航（今天/洞察/动一动/我的）：Task 1(pages.json) + Task 18/23/22/24 ✅
- 今天页（问候+即时建议+四快速入口+待办提醒）：Task 18 ✅（待办提醒区域由 QuickActions 充当轻量入口；方案C主动提醒属非目标）
- 我的页（坚持天数/提醒时间/健康档案/关于）：Task 24 ✅
- 数据四维时序对齐：6 集合字段定义 + Task 13 聚合 ✅
- 架构解耦便于迁 App：services 纯 JS 层与 UI 解耦，db 封装可替换 ✅
- 提醒时间可自定义（饭后90分钟可改、早午晚情绪可改）：Task 24 ✅

**Gaps 处理：**
- spec 提到随心记"支持文字/语音/表情" — MVP 范围说明书已限定小程序阶段情绪两通道，本计划实现文字+情绪强度+表情级标签，语音以 YAGNI 暂不引入（README 非目标已记录）。如需语音可在 Task 21 后续追加，不阻塞核心闭环。
- spec "待办提醒区域" — 方案 C 主动提醒属非目标，本计划用 QuickActions 充当轻量待办入口，符合 MVP 范围说明。

**2. 占位符扫描**
已逐段检查：无 TBD/TODO/待定/FIXME/"实现细节后补"/"add error handling"。所有代码块均为完整可运行实现。`your-wx-cloud-envId` 与 `your-appid` 是运行时需替换的真实配置值（部署说明已指出），非计划占位符。

**3. 类型/签名一致性**
- `mealTypeLabel` / `predictFullHours` / `actualFullHours` / `createMeal` / `listMeals` 在 meals.test 与页面调用一致 ✅
- `instantAdvice({context, dishTags, mood, scores})` 签名在 Task 11 定义，Task 19/20/21 调用参数键一致 ✅
- `saveRating({openid, mealId, scores, hungerBeforeNext})` 定义与 Task 20 调用一致 ✅
- `createEmotion({openid, channel, mood, tags, text})` 定义与 Task 21 调用一致 ✅
- `createExercise({openid, type, durationMinutes, guided, note})` 定义与 Task 22 调用一致 ✅
- `labelById` / `DIMENSIONS` / `EMOTION_TAGS` / `EXERCISE_TYPES` 在常量任务定义、组件与页面引用一致 ✅
- `listByOpenid` / `insertOne` / `findOne` / `updateOne` 在 db 任务定义，各 service 引用一致 ✅
- `computeStreak(recordDates, today)` 定义与 today store 调用一致 ✅
- Task 15 让 users 以 `_id: openid` 入库，Task 24 的 `findOne('users', openid)` 依赖此约定，一致 ✅
- Task 18 today store 与 Task 20 的 `goRate(prediction)` 传参链一致 ✅

---

## Execution Handoff

计划完成并保存到 `docs/superpowers/plans/2026-06-27-guxiaoban-mvp.md`。两种执行方式：

1. **Subagent-Driven（推荐）** — 每个 Task 派一个全新 subagent，Task 间评审，快速迭代。
2. **Inline Execution** — 在本会话用 executing-plans 批量执行，设检查点评审。

选择哪种？
