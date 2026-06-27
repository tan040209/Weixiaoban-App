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
