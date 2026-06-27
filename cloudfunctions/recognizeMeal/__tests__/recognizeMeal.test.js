describe("recognizeMeal handler", () => {
  let handler, axiosPost

  beforeEach(() => {
    jest.resetModules()
    axiosPost = jest.fn()
    jest.doMock("axios", () => ({ post: axiosPost, default: { post: axiosPost } }))
    handler = require("../index.js")
  })

  it("解析通义返回的菜品并附标签", async () => {
    axiosPost.mockResolvedValue({
      data: { output: { text: "红烧肉,番茄炒蛋,紫菜蛋花汤" } }
    })
    const res = await handler.main({ fileID: "cloud://x.png", apiKey: "k" })
    expect(res.dishes.map((d) => d.name)).toEqual(["红烧肉","番茄炒蛋","紫菜蛋花汤"])
    expect(res.dishes[0].tags).toEqual(["spicy","oily"])
    expect(res.dishes[1].tags).toEqual([])
  })

  it("API 出错抛错", async () => {
    axiosPost.mockRejectedValue(new Error("upstream fail"))
    await expect(handler.main({ fileID: "cloud://x.png", apiKey: "k" })).rejects.toThrow("识别失败")
  })
})
