# 体内归途 · 细胞守护战（Build a vibe-coded application powered by Hy3）

> 犀牛鸟实战 issue：「Build a vibe-coded application powered by Hy3」
>
> 基于原创游戏设计方案《体内归途》（癌症预防科普游戏），用 [WorkBuddy](https://www.codebuddy.cn) 协作开发（vibe coding），运行时智能由 **腾讯混元 Hy3** API 驱动。
>
> 一款**可探索的 3D 细胞城市** + **AI 生活记录与巡检** + **导师自由问答** 的防癌科普互动体验。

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

### 三个端到端 Demo 流程

| 流程 | 用户操作 | Hy3 做什么 |
|------|----------|-----------|
| **今日生活分析** | 右下角芽芽 → 填写并提交 | 生成 summary、hints，并选出今日巡检重点站点 |
| **体内巡检** | 按左上角路线前往器官 → 与指定 NPC 对话打卡 | 路线规划由 Hy3 的 `middleStopIds` 驱动（失败时本地规则回退） |
| **问导师** | 左下角「问导师」或找导师按 E | 流式科普问答，注入今日生活上下文 |

> **免责声明**：本应用仅供癌症预防科普参考，不诊断、不开药、不替代正规医疗。如有不适请咨询医生。

---

## Hy3 在系统中的角色

Hy3 是应用的**运行时智能来源**，全程通过 API 调用，不涉及训练、微调或本地部署：

1. **芽芽对话**（`POST /api/spirit-chat`）：温暖可爱的体内向导，结合今日生活记录闲聊与科普。
2. **今日生活分析**（`POST /api/daily-report`）：输出 JSON 摘要、建议与巡检站点 id。
3. **问导师**（`POST /api/chat`，SSE 流式）：巨噬细胞导师人设，按器官场景与今日习惯注入系统提示词。
4. **安全护栏**：系统提示词强制「不诊断、不开药、不确定就明说、结尾劝就医」。
5. **推理模式**：`REASONING_EFFORT=no_think`（科普场景直接回答，可改为 `high` 深度思考）。
6. **优雅降级**：Hy3 未配置或请求失败时，前端自动回退本地规则，游戏仍可演示。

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
| 遗留 2D 版（参考） | `client/legacy/index.html` | 早期原型，含 2D 地图与沉浸旅程，非默认入口 |

---

## 快速开始

### 环境要求

- Node.js 18+
- 犀牛鸟活动提供的 Hy3 API 地址与密钥（填入 `server/.env`）

### 安装

```bash
# 克隆仓库后，在项目根目录执行
npm run install:all
```

### 配置 Hy3

```bash
cp server/.env.example server/.env
# 编辑 server/.env，填入 HY3_BASE_URL 与 HY3_API_KEY
```

`server/.env.example` 示例：

```env
HY3_BASE_URL=https://tokenhub.tencentmaas.com/v1
HY3_API_KEY=your_api_key_here
HY3_MODEL=hy3
REASONING_EFFORT=no_think
PORT=3000
```

### 开发模式（推荐）

需要**两个终端**：

```bash
# 终端 1：后端（3000）
npm start

# 终端 2：前端开发服务器（5173，/api 代理到 3000）
npm run dev
```

浏览器打开 **http://localhost:5173**

验证 Hy3 是否连通：访问 http://localhost:3000/api/health ，应返回 `"configured": true`。

> 修改 `server/.env` 后必须重启后端（`npm start`）。

### 生产构建

```bash
npm run build:client   # 输出到 client/dist
npm start              # 后端自动托管 client/dist（若存在）
```

浏览器打开 **http://localhost:3000**

---

## 操作说明

| 按键 | 功能 |
|------|------|
| `W A S D` | 水平移动 |
| `空格` / `Ctrl` / 滚轮 | 调节飞行高度 |
| 鼠标 | 环顾（需点击画面锁定指针） |
| `E` | 进入传送门 / 与 NPC 对话 |
| `ESC` | 释放鼠标 |

- **右下角芽芽**：记录今日生活、与芽芽聊天
- **左下角问导师**：向巨噬细胞导师流式提问
- **左上角**：今日体内巡检路线与世界状态

---

## 端到端 Demo 流程（录屏用，≤2 分钟）

1. **进入体内**：点击「点击进入体内」→ 在骨髓广场看到五座器官传送门。
2. **芽芽 · 今日生活**：右下角芽芽 → 填写（如：睡眠不足 + 加工肉）→ 提交 → 展示 **Hy3 分析 + 巡检路线**。
3. **巡检打卡**：按左上角路线前往器官区域 → 找到目标 NPC 按 `E` 对话 → 世界景象小幅回升。
4. **问导师**：左下角「问导师」→ 提问「加工肉为什么是一类致癌物？」→ 观看 **Hy3 流式回答**（结合今日习惯）。

---

## 项目结构

```
body-journey-hy3/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── GameCanvas.vue       # 3D 主场景
│   │   │   ├── SpiritCompanion.vue  # 芽芽面板
│   │   │   ├── MentorChat.vue       # 问导师面板
│   │   │   ├── PatrolRoutePanel.vue # 巡检路线
│   │   │   └── WorldStateBadge.vue  # 世界状态
│   │   └── game/
│   │       ├── zones/               # 六区域场景定义
│   │       ├── route/               # 巡检路线生成与存储
│   │       ├── spirit/              # 芽芽 + Hy3 API 客户端
│   │       ├── mentor/              # 导师聊天 + 习惯摘要
│   │       └── worldState/          # 世界状态引擎
│   └── legacy/                      # 早期 2D 原型（非默认）
├── server/
│   ├── index.js                     # Hy3 代理与 API
│   ├── .env.example
│   └── package.json
└── package.json
```

---

## 与原创方案的对应

- 世界观、角色（巨噬细胞导师 / T 细胞 / 芽芽等）来自原《体内归途》游戏方案。
- 原方案「后续迭代方向」中的 **AI 动态叙事**，由 Hy3 实现为：今日生活分析、巡检规划、导师问答。
- 继承原方案「三不」公益原则：不贩卖恐惧、不卖保健品、不引导挂号/带货。

---

## 由 WorkBuddy 协作完成（vibe coding）

本项目在 WorkBuddy 中迭代开发，主要协作产出：

- `server/index.js` — Hy3 代理（芽芽 / 日报 / 导师 SSE）、人设与安全护栏
- `client/src/` — 3D 游戏客户端、芽芽与导师 UI、巡检与世界状态系统
- `README.md` — 项目说明与部署文档

---

## 许可证

Apache License 2.0
