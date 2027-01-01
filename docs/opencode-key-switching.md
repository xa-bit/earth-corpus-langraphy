# OpenCode Go key 注册与切换（2027-01-01，更新）

## 当前状态

| registry label | OpenCode CLI label / credential ID | fingerprint (sha256 前 12) | 状态 |
|---|---|---|---|
| `go-1` | **OpenCode Go 2** / `cred_2d1c249eb001827vAZ3AKR4Ygw` | `af75a85c6018…xV94` | inactive；2027-01-01 查询为 Go weekly quota 429（距重置约 2d 9h） |
| `go-2` | **OpenCode Go** / `cred_2d1c9d02c001ZjZVyjGtBtP753` | `7317a7156acb…oFAQ` | **active / default**；有效 Go key（已实测 chat 200） |

- 两个 key 都已注册进 **OpenCode CLI auth**（`opencode auth export` 可见两条 `opencode-go` credential；`go-2` 为 active）。
- 两个 key 都已登记到本地 registry：`data/opencode-keys.local.json`（gitignored，chmod 600）。完整 key **未写入任何 tracked 文件或日志**。
- 默认模型保持 **`deepseek-v4.1-flash`**（`dsf`，`data/models.local.json` 的 `default` 未变）；`deepseek-flash` 官方 API key、`qwen4`、`glm-5.3-flash` 等其他 key 未改动。
- 同步结果：`.env` 的 `OPENCODE_API_KEY`、`data/models.local.json` 中 4 个 OpenCode 模型（`deepseek-v4.1-flash`、`beam-contributor`、`iceman-contributor-free`、`hy4-flash`）的 inline `apiKey` 均为 active `go-2`（`7317a7156acb`）。

## 关键更正：key 大小写

第一次收到的 key 字符串在 `oc_sk_c8f36f6bdf91_` 之后是 **大写 `R`**（`…_RZcb…`）；该字符串对 OpenCode 返回 401。随后收到/确认的可用 key 在相同位置是 **小写 `r`**（`…_rZcb…`）。按小写版本更新后：

- `POST /inference/go/openai/v1/chat/completions`（带 `x-opencode-session`，model `deepseek-v4.1-flash`）→ **200**，返回 `OK`；
- 因此 `go-2` 的 registry/env/models/OpenCode auth 已全部改为大小写正确的 key（fingerprint `7317a7156acb`）；
- `go-2` 原错误大小写的 credential（`cred_2d1c0e61a001pQQqxggsY4l036`）已从 OpenCode auth 移除；
- 之前 `ch4-block02-regate-v3` 的 10/10 401 报告是大小写错误 key 的历史记录，保留但不再代表当前状态。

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

新增 key 的本地注册：

```bash
node scripts/opencode-key.js register --label=go-3 --key-file=/path/to/keyfile --note="..." [--use]
```

OpenCode CLI auth 的注册需要交互式终端（API key 不走 `--answer`）：`opencode auth login opencode-go --method key`，按提示粘贴 key。当前 `go-1`/`go-2` 两条 credential 已通过该方式加入；registry 的 `opencodeCredentialId` 记录了它们的 ID。

## 新 gate 重跑（最终结果）

使用正确小写 key + `deepseek-v4.1-flash`（dsf）运行 `ch4-block02-regate-v4`（block 02 全部 10 题，snapshot `296de181da3f`，prompt `61d38445f395877d`）：

- **10/10 `pass_with_gaps`，0 error，0 fail**
- `gateOk=true`，`gateStatus=pass_with_gaps`；`coverageComplete=false`
- `required_hypothesis_coverage`: `expected=98, returned=98, missing=0, invalidEvidence=0`
- `auditGapItems=0`（无漏检查/无效 evidence）
- `semanticGapItems=10`（每题的推导均因 4.3/4.4 等 semantic review 仍 blocked/changes_requested 而记录 semantic gap；这是本轮 gate 的预期行为：source-supported 推导只能 `pass_with_gaps`，不是 full Lean pass）
- 报告：[lean-verification-ch4-block02-regate-v4.md](lean-verification-ch4-block02-regate-v4.md)

之前的 `v3`（错误大小写 key）为 10/10 error 401，报告保留在 [lean-verification-ch4-block02-regate-v3.md](lean-verification-ch4-block02-regate-v3.md) 作为历史。

复跑命令：

```bash
node scripts/lean-verify-block-questions.js --target-prefixes=4.1 \
  --gate-id=ch4-block02-regate-v4 --report=/tmp/ch4-block02-regate-v4.md \
  --question-ids="<block2 10 ids>" --concurrency=2 --model=deepseek-v4.1-flash
```

（若用新的 gate id，请同时替换 `--gate-id` 与 `--report`。）
