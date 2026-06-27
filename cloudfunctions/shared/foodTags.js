const MAP = {
  "红烧肉": ["spicy","oily"],
  "番茄炒蛋": [],
  "紫菜蛋花汤": ["hot"],
  "麻辣火锅": ["spicy","oily"],
  "冰激凌": ["cold"],
  "生鱼片": ["raw","cold"],
  "炸鸡": ["oily","greasy"],
  "白粥": [],
  "凉拌黄瓜": ["cold"],
  "清蒸鱼": [],
  "炒青菜": [],
  "水饺": [],
  "牛肉面": ["spicy","oily"],
}

module.exports = function tagsFor(name) {
  return MAP[name] || []
}
module.exports.MAP = MAP
