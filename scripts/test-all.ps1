Write-Host "=== vitest (前端) ==="
npx vitest run
if ($LASTEXITCODE -ne 0) { throw "前端测试失败" }
Write-Host "=== jest (云函数) ==="
npx jest --config jest.config.cjs
if ($LASTEXITCODE -ne 0) { throw "云函数测试失败" }
Write-Host "全部测试通过"
