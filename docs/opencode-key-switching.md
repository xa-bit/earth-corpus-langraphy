# OpenCode Go key 注册与切换（2027-01-01）

## 当前状态

| registry label | OpenCode CLI label / credential ID | fingerprint (sha256 前 12) | 状态 |
|---|---|---|---|
| `go-1` | **OpenCode Go 2** / `cred_2d1c249eb001827vAZ3AKR4Ygw` | `af75a85c6018…xV94` | inactive；2027-01-01 查询为 Go weekly quota 429（距重置约 2d 9h） |
| `go-2` | **OpenCode Go** / `cred_2d1c0e61a001pQQqxggsY4l036` | `ddf4a081aad9…oFAQ` | **active / default**；新加入的 key |

- 两个 key 都已注册进 **OpenCode CLI auth**（`opencode auth export` 可见两条 `opencode-go` credential；`go-2` 为 active）。
- 两个 key 都已注册进本地 registry：`data/opencode-keys.local.json`（gitignored，chmod 600）。完整 key **未写入任何 tracked 文件或日志**。
- 默认模型保持 **`deepseek-v4.1-flash`**（`dsf`，`data/models.local.json` 的 `default` 未变）；`deepseek-flash` 官方 API key、`qwen4`、`glm-5.3-flash` 等其他 key 未改动。
- 同步结果：`.env` 的 `OPENCODE_API_KEY`、`data/models.local.json` 中 4 个 OpenCode 模型（`deepseek-v4.1-flash`、`beam-contributor`、`iceman-contributor-free`、`hy4-flash`）的 inline `apiKey` 均为 active `go-2`。

## 切换命令

```bash
# 查看登记/active（只显示指纹与末 4 位）
node scripts/opencode-key.js list
node scripts/opencode-key.js current

# 切换 active key（同步 .env / data/models.local.json / OpenCode CLI active account）
node scripts/opencode-key.js use go-1
node scripts/opencode-key.js use go-2
```

`use` 会：
1. 更新 `data/opencode-keys.local.json` 的 `active`；
2. 更新 `.env` 的 `OPENCODE_API_KEY`；
3. 更新 `data/models.local.json` 中所有 `OPENCODE_API_KEY` / `opencode-go` / `opencode-cli` 模型的 inline `apiKey`；
4. 在 OpenCode CLI auth 中找到匹配 key 的 credential，并尝试 `opencode auth switch opencode-go <credential-id>`（同步 CLI 的 active account）。

新增 key 的注册（本地 registry）：

```bash
node scripts/opencode-key.js register --label=go-3 --key-file=/path/to/keyfile --note="..." [--use]
```

OpenCode CLI auth 的注册需要交互式终端（API key 不走 `--answer`）：`opencode auth login opencode-go --method key`，按提示粘贴 key。本轮两条 credential 已通过该方式加入；registry 的 `opencodeCredentialId` 记录了它们的 ID。

## 重要发现：新 key 当前返回 401 Invalid credential

`go-2` 已按上述方式注册（OpenCode CLI 显示 `Connected to OpenCode Go` 且为 active account），但在 OpenCode 服务端仍无效：

- `POST https://opencode.ai/inference/go/openai/v1/chat/completions`（带 `x-opencode-session`，model `deepseek-v4.1-flash`）→ **401 `Invalid credential`**；
- `GET /inference/go/v1/models`、`/inference/go/v1/usage`、`/inference/v1/models`、`/console/api/v1/models` → 均 401；
- `opencode run --model opencode-go/deepseek-v4.1-flash ...`（CLI 使用新 active credential）→ provider.auth 401 Invalid credential；
- 同 endpoint 下旧 key 返回 429 `GoUsageLimitError`（weekly），说明请求格式与 session header 正常，401 是 `go-2` 自身未被 OpenCode 服务端接受。

因此这不是本地注册/同步失败，而是新 key 在 OpenCode 侧无效（可能需要在 Console 重新确认 key、是否属于正确 workspace/Go 订阅、是否已激活，或 key 有截断/字符错误）。

使用新默认 key 的 **新 gate 重跑结果**：`ch4-block02-regate-v3`，10/10 全部 `error`，错误均为 `HTTP 401 Invalid credential`；无任何 pass/pass_with_gaps/fail 结论。报告：[lean-verification-ch4-block02-regate-v3.md](lean-verification-ch4-block02-regate-v3.md)。未改回旧 key（它目前也处于 weekly 429；用户明确要求默认先换为新 key）。若新 key 在 Console 修复/激活后，无需再次改配置即可重跑：

```bash
node scripts/opencode-key.js use go-2
node scripts/lean-verify-block-questions.js --target-prefixes=4.1 \
  --gate-id=ch4-block02-regate-v4 --report=/tmp/ch4-block02-regate-v4.md \
  --question-ids="<10 ids>" --concurrency=2 --model=deepseek-v4.1-flash
```

（`go-2` 当前 active 后，直接重跑上述 gate 即可；若仍 401，先核对 Console 中该 key 的状态。）
