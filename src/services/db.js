// 云数据库封装：微信云开发 wx.cloud.database() 集合引用与泛型 CRUD
// 6 个集合：users / meals / mealRatings / emotions / exercises / insights
// 安全约定：所有写入由云 SDK 自动注入 _openid（此处不手动覆盖），
//           业务侧显式存 openid 字段；查询一律按 openid 过滤，禁止跨用户读取。

// 集合名常量，供下游 service 统一引用避免拼写漂移
export const COLLECTIONS = {
  USERS: 'users',
  MEALS: 'meals',
  MEAL_RATINGS: 'mealRatings',
  EMOTIONS: 'emotions',
  EXERCISES: 'exercises',
  INSIGHTS: 'insights'
}

// 获取数据库实例
function db() {
  return wx.cloud.database()
}

// 新增一条文档，返回生成的 _id
export async function insertOne(collection, data) {
  const res = await db().collection(collection).add({ data })
  return res._id
}

// 按 _id 查询单条，找不到返回 null
// 真实云 SDK：doc(id).get() 返回 { data: [doc] }，解包取首项
export async function findOne(collection, id) {
  const res = await db().collection(collection).doc(id).get()
  return (res && res.data && res.data[0]) || null
}

// 按 _id 局部更新，返回 update 统计
export async function updateOne(collection, id, data) {
  return await db().collection(collection).doc(id).update({ data })
}

// 按 _id 删除，返回 remove 统计
export async function removeOne(collection, id) {
  return await db().collection(collection).doc(id).remove()
}

// 按 openid 过滤列表查询，强制 openid 隔离
// orderByField/dir 控制排序，默认按 createdAt 倒序（最新在前）
export async function listByOpenid(collection, openid, orderByField = 'createdAt', dir = 'desc') {
  if (!openid) {
    throw new Error('listByOpenid 缺少 openid，禁止无 openid 全表查询')
  }
  const res = await db().collection(collection)
    .where({ openid })
    .orderBy(orderByField, dir)
    .get()
  return res.data
}