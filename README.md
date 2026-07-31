# 体内归途 · 细胞守护战（Build a vibe-coded application powered by Hy3）

> **犀牛鸟实战 issue**：[Build a vibe-coded application powered by Hy3](https://www.codebuddy.cn)
>
> 基于原创游戏设计方案《体内归途》（癌症预防科普游戏），用 [CodeBuddy / WorkBuddy](https://www.codebuddy.cn) 协作开发（vibe coding），运行时智能由 **腾讯混元 Hy3** API 驱动。
>
> 一款**可探索的 3D 细胞城市** + **AI 生活记录与巡检** + **导师自由问答** 的防癌科普互动体验。

>演示视频：【《体内归途》&腾讯混元Hy3模型】https://www.bilibili.com/video/BV15gGP6KEg3?vd_source=dc42826d07ac5bebadc975721a09c07a

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)

---

## 这是什么

《体内归途》把人的身体隐喻成一座「细胞城市」：免疫细胞是守护者，癌细胞是走歪了的正常细胞。玩家在 **3D 体内世界**中穿梭五个器官区域，通过小精灵「芽芽」记录每日生活，由 Hy3 分析并规划**体内巡检路线**；完成巡检后世界景象回升；还可向「巨噬细胞导师」自由提问，回答会结合今日生活习惯。

### 核心玩法

| 模块 | 说明 |
|------|------|
| **3D 探索** | 骨髓广场枢纽 + 5 个器官区域（免疫 / 血管 / 肠道 / 肺 / 作息），WASD 移动，传送门穿越，与 NPC 对话 |
| **芽芽 · 今日生活** | 记录饮食、运动、久坐、睡眠；Hy3 生成分析摘要与健康建议 |
| **体内巡检** | 根据今日生活由 Hy3 规划 1–3 个器官巡检站 + 导师领取/汇报；完成后世界状态回升 |
| **问导师** | 左下角打开聊天面板，Hy3 **流式**回答防癌科普；已记录今日生活时会结合习惯个性化回复 |
| **世界状态** | 根据生活记录与巡检进度，动态调整场景粒子、雾效、流速等视觉反馈 |

### 端到端 Demo 流程（满足 issue ≥2 条）

| # | 流程 | 用户操作 | Hy3 承担的角色 |
|---|------|----------|----------------|
| 1 | **今日生活分析** | 右下角芽芽 → 填写并提交 | 调用 `/api/daily-report`，生成摘要、建议、巡检站点 id |
| 2 | **问导师** | 左下角「问导师」自由提问 | 调用 `/api/chat`（SSE 流式），结合今日习惯与器官场景科普 |
| 3 | **芽芽闲聊**（加分项） | 芽芽对话页发送消息 | 调用 `/api/spirit-chat`，结合今日记录温暖回复 |

> **演示视频**：（提交时在此附上 ≤2 分钟录屏或 GIF 链接）

> **免责声明**：本应用仅供癌症预防科普参考，不诊断、不开药、不替代正规医疗。如有不适请咨询医生。

---

## 活动要求对照

| 要求 | 本项目 |
|------|--------|
| 全程 API 调用 Hy3，不训练/微调/本地推理 | ✅ 所有智能经 `server/index.js` 转发至 TokenHub；失败时仅为关键词规则回退，非本地大模型 |
| 至少 1 个可交互前端 | ✅ Vue3 + Three.js 3D Web 客户端 |
| ≥2 个端到端 demo + ≤2min 视频 | ✅ 流程 1、2 为主；视频链接见上方 |
| 开源 + README 说明 Hy3 角色 | ✅ 见下文「Hy3 在系统中的角色」 |
| 记录 CodeBuddy 协作代码 | ✅ 见下文「由 CodeBuddy 协作完成」 |

---

## Hy3 在系统中的角色

Hy3 是应用的**唯一运行时智能来源**，全程通过 OpenAI 兼容 API 调用，不涉及训练、微调或本地部署：

| API | 用途 | 前端入口 |
|-----|------|----------|
| `POST /api/daily-report` | 分析今日生活，输出 JSON（摘要 / 建议 / 巡检站） | `SpiritCompanion.vue` → `submitDaily.ts` |
| `POST /api/spirit-chat` | 芽芽对话，注入今日生活上下文 | `SpiritCompanion.vue` → `spiritChat.ts` |
| `POST /api/chat` | 巨噬细胞导师流式问答（SSE），按场景与习惯注入人设 | `MentorChat.vue` → `mentorChat.ts` |
| `GET /api/health` | 检查 Hy3 是否已配置 | 芽芽 / 导师面板状态栏 |

**设计要点：**

1. **人设分层**：芽芽（可爱向导）与巨噬细胞导师（权威科普）使用不同 system prompt。
2. **场景注入**：导师问答根据当前器官区域（immune / vessel / gut / lung / clock）注入防癌知识侧重。
3. **习惯个性化**：`todayLog` 传入后端，写入 system prompt，使回复贴合玩家当日饮食、运动、睡眠。
4. **安全护栏**：不诊断、不开药、不确定则明说、结尾劝就医。
5. **推理模式**：`REASONING_EFFORT=no_think`（科普默认直接回答）。
6. **优雅降级**：Hy3 未配置或请求失败时，前端回退本地规则，保证可演示。

API Key 仅存于 `server/.env`，**永不暴露给前端**。

---

## 技术架构

```
浏览器 (Vue3 + Vite + Three.js · 3D 游戏客户端, :5173)
   │  /api/* 代理
   ▼
轻后端 (Node + Express, :3000)
   │  POST /api/spirit-chat      芽芽对话
   │  POST /api/daily-report     今日生活分析
   │  POST /api/chat             导师流式问答 (SSE)
   │  GET  /api/health           Hy3 连接状态
   ▼
腾讯混元 Hy3 API (OpenAI 兼容 /chat/completions)
```

| 层级 | 路径 | 说明 |
|------|------|------|
| 3D 前端（主入口） | `client/src/` | Vue3 + Three.js，Vite 构建 |
| 后端代理 | `server/index.js` | Express，持有 Hy3 Key，拼装人设与场景知识点 |
| 配置 | `server/.env` | `HY3_BASE_URL` / `HY3_API_KEY` / `HY3_MODEL` |
| 遗留 2D 版（参考） | `client/legacy/index.html` | 早期原型，非默认入口 |

**技术栈**：Vue 3 · TypeScript · Three.js · Vite · Express · Hy3 (TokenHub)

---

## 快速开始

### 环境要求

- Node.js 18+
- 犀牛鸟活动提供的 Hy3 API 地址与密钥

### 安装

```bash
git clone https://github.com/你的用户名/body-journey-hy3.git
cd body-journey-hy3
npm run install:all
```

### 配置 Hy3

```bash
cp server/.env.example server/.env
# 编辑 server/.env，填入 HY3_BASE_URL 与 HY3_API_KEY
```

### 开发模式（推荐）

需要**两个终端**：

```bash
# 终端 1：后端（3000）
npm start

# 终端 2：前端（5173，/api 代理到 3000）
npm run dev
```

浏览器打开 **http://localhost:5173**

验证 Hy3：访问 http://localhost:3000/api/health ，应返回 `"configured": true`。芽芽面板应显示「Hy3 已连接」。

> 修改 `server/.env` 后必须重启后端。

### 生产构建

```bash
npm run build:client
npm start
# 打开 http://localhost:3000
```

### 常见问题

| 现象 | 处理 |
|------|------|
| 显示「Hy3 未配置」或本地回复 | 检查 `server/.env`，重启 `npm start` |
| 401 API Key 错误 | 确认 Key 正确；修改 `.env` 后必须重启后端 |
| 前端能开但接口失败 | 确认后端 3000 端口已启动 |
| `npm run dev` 只有前端 | 需同时运行 `npm start` |

---

## 操作说明

| 按键 | 功能 |
|------|------|
| `W A S D` | 水平移动 |
| `空格` / `Ctrl` / 滚轮 | 调节飞行高度 |
| 鼠标 | 环顾（点击画面锁定指针） |
| `E` | 传送门 / NPC 对话 |
| `ESC` | 释放鼠标 |

- **右下角芽芽** — 今日生活 + 聊天
- **左下角问导师** — 巨噬细胞导师流式问答
- **左上角** — 巡检路线 + 世界状态

---

## 演示录屏建议（≤2 分钟）

1. 进入 3D 体内世界，展示五座器官传送门（约 15s）
2. 芽芽填写今日生活并提交 → 展示 Hy3 分析与巡检路线（约 40s）
3. 问导师提问 → 展示流式回答（约 40s）
4. （可选）完成一站巡检打卡（约 20s）

详细分镜与口播稿见仓库内 [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md)。

---

## 项目结构

```
body-journey-hy3/
├── client/src/
│   ├── components/          # GameCanvas, SpiritCompanion, MentorChat…
│   └── game/
│       ├── zones/           # 六区域 3D 场景
│       ├── spirit/          # 芽芽 + Hy3 客户端
│       ├── mentor/          # 导师聊天 + 习惯摘要
│       ├── route/           # 巡检路线
│       └── worldState/      # 世界状态视觉
├── server/index.js          # Hy3 代理（全部 API）
├── docs/DEMO_SCRIPT.md      # 演示录屏分镜与口播稿
└── README.md
```

---

## 由 CodeBuddy / WorkBuddy 协作完成（vibe coding）

本项目使用 [CodeBuddy（WorkBuddy）](https://www.codebuddy.cn) 进行 vibe coding，以下模块由人机协作生成或迭代，**评审可重点查看**：

| 模块 | 路径 | 协作内容 |
|------|------|----------|
| Hy3 后端代理 | `server/index.js` | 四个 API 端点、人设 prompt、SSE 流式转发、今日生活上下文注入 |
| 芽芽 UI 与 Hy3 对接 | `client/src/components/SpiritCompanion.vue` | 聊天 UI、今日生活表单、Hy3 分析展示 |
| 芽芽 API 客户端 | `client/src/game/spirit/*` | `spiritChat.ts`、`submitDaily.ts`、`spiritApi.ts`、本地回退 |
| 问导师 UI | `client/src/components/MentorChat.vue` | 流式聊天面板、习惯状态展示 |
| 导师 API 客户端 | `client/src/game/mentor/*` | SSE 流式消费、习惯摘要、本地回退 |
| 巡检与世界状态 | `client/src/game/route/*`、`worldState/*` | 路线生成、Hy3 站点映射、视觉回升 |
| 3D 主场景 | `client/src/components/GameCanvas.vue` | 游戏循环、NPC 交互、面板集成 |
| 项目文档 | `README.md`、`docs/DEMO_SCRIPT.md` | 说明、部署、演示脚本 |

原创设定与世界观来自《体内归途》游戏设计方案；3D 场景与 Hy3 集成在 CodeBuddy 中迭代完成。

---

## 与原创方案的对应

- 世界观、角色（巨噬细胞导师 / T 细胞 / 芽芽等）来自原《体内归途》游戏方案。
- 原方案「AI 动态叙事」由 Hy3 实现为：今日生活分析、巡检规划、导师问答。
- 继承「三不」原则：不贩卖恐惧、不卖保健品、不引导挂号/带货。

---

## 许可证

[Apache License 2.0](LICENSE)
