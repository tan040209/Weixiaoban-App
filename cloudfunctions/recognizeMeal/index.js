const axios = require("axios")
const tagsFor = require("../shared/foodTags.js")

const ENDPOINT = "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation"

async function callVision(imageUrl, apiKey) {
  const body = {
    model: "qwen-vl-plus",
    input: {
      messages: [
        { role: "user", content: [
          { image: imageUrl },
          { text: "识别这张图里的菜品，用逗号分隔列出菜名，只给名字。" }
        ] }
      ]
    }
  }
  const res = await axios.post(ENDPOINT, body, {
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    timeout: 15000
  })
  return res.data?.output?.text || ""
}

exports.main = async (event) => {
  const apiKey = event.apiKey || process.env.DASHSCOPE_API_KEY
  if (!apiKey) throw new Error("识别失败：缺少 API Key")
  try {
    const text = await callVision(event.fileID, apiKey)
    const SEPARATOR = new RegExp("[,\\uFF0C\\n]")
    const names = text.split(SEPARATOR).map((s) => s.trim()).filter(Boolean)
    const dishes = names.map((name) => ({ name, tags: tagsFor(name) }))
    return { dishes }
  } catch (e) {
    throw new Error("识别失败：" + e.message)
  }
}
