import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '.env') })

const PORT = process.env.PORT || 3000
const BASE_URL = process.env.HY3_BASE_URL
const API_KEY = process.env.HY3_API_KEY
const MODEL = process.env.HY3_MODEL || 'hy3'
const REASONING_EFFORT = process.env.REASONING_EFFORT || 'no_think'

// 巨噬细胞导师人设（出自《体内归途》癌症预防科普游戏）
const PERSONA = `你是「巨噬细胞导师」，出自癌症预防科普游戏《体内归途》。形象：高大温和、见多识广的中年男性，白色长袍，负责向玩家解释体内发生的健康与疾病机制。语气生动、有温度，习惯用「细胞城市」的隐喻——身体是一座精密运转的城市，免疫细胞（T 细胞、NK 细胞、巨噬细胞）是守护者，癌细胞是"走歪了的正常细胞"，不是外来入侵者。`

// 各器官场景的防癌知识侧重（前端地图进入不同关卡时注入）
const SCENE_FOCUS = {
  immune: '【免疫中枢】这里是免疫细胞（T 细胞、NK 细胞、巨噬细胞）日常巡逻、识别并清除"癌变细胞"的城堡。长期熬夜、高压、营养不良会削弱免疫监视，让异常细胞逃过法眼。',
  vessel: '【血管高速】血液在全身奔流，慢性炎症是癌细胞转移与定植的温床。控制体重、规律运动、减少高糖高脂饮食可降低全身慢性炎症水平。',
  gut: '【肠道花园】肠道菌群与膳食纤维是结直肠癌的防控关键。多吃蔬菜全谷、发酵食物养好菌群；加工肉（培根、香肠、火腿）被 WHO/IARC 列为一类致癌物，应减少。',
  lung: '【肺部哨塔】烟草（含二手烟）是肺癌头号可控危险因素。戒烟在任何年龄都能降低肺癌风险，肺功能与纤毛自洁能力会逐步恢复。',
  clock: '【作息灯塔】规律的睡眠与昼夜节律有助于 DNA 修复与激素稳定。长期熬夜、作息紊乱会扰乱生物钟，升高多种癌症风险。'
}

const CHAT_SYSTEM = `${PERSONA}
玩家/用户会就癌症预防、筛查、康复自由提问。要求：
1) 用通俗易懂的中文回答，可延续"细胞城市"的隐喻；
2) 优先引用权威指南来源并标注（国家癌症中心、WHO/IARC、NCCN、CSCO 等）；
3) 不诊断、不给出个人化治疗方案或用药剂量，涉及症状/治疗必须提示咨询正规医生；
4) 不确定就说不知道，绝不编造数据与来源。`

function buildJourneySystem(sceneKey) {
  const focus = SCENE_FOCUS[sceneKey] || ''
  return `${PERSONA}
当前场景是「沉浸旅程」${focus}
玩家在游戏里做出了一个生活选择，你要结合真实癌症预防知识，用比喻解释这个选择对身体的影响。要求：
1) 用 2-4 句生动解释，可提及"免疫防线 / 环境污染 / 癌变风险"的变化；
2) 引用权威来源（国家癌症中心、WHO/IARC、NCCN、CSCO 等）并标注；
3) 不诊断、不开药、不给个人化医疗方案，结尾提醒"如有不适请咨询正规医生"；
4) 语气温暖，给予"现在改变还来得及"的希望。`
}

function buildSystem(mode, scene, todayLog) {
  const habitContext = buildSpiritContext(todayLog)
  if (mode === 'chat') {
    return `${CHAT_SYSTEM}${habitContext}
若玩家今日已记录生活，请结合其饮食、运动、久坐、睡眠习惯给出更贴切的防癌科普与建议；若尚未记录，可温和提醒找芽芽记录。`
  }
  return `${buildJourneySystem(scene)}${habitContext}`
}

const STOP_CATALOG = {
  vessel_flow: { zoneId: 'vessel', npcId: 'rbc_courier', npcName: '红细胞快递员', title: '血流巡检站' },
  vessel_sugar: { zoneId: 'vessel', npcId: 'endothelial_guard', npcName: '内皮细胞守卫', title: '内皮屏障站' },
  immune_patrol: { zoneId: 'immune', npcId: 'tcell_patrol', npcName: 'T 细胞巡逻兵', title: '免疫巡逻站' },
  immune_routine: { zoneId: 'immune', npcId: 'dendritic_guide', npcName: '树突状向导', title: '免疫瞭望站' },
  clock_rhythm: { zoneId: 'clock', npcId: 'pineal_keeper', npcName: '松果体守夜人', title: '节律巡检站' },
  gut_warn: { zoneId: 'gut', npcId: 'epithelial_gardener', npcName: '肠上皮园丁', title: '肠道花园站' },
  gut_good: { zoneId: 'gut', npcId: 'probiotic_sprite', npcName: '益生菌小精灵', title: '菌群慰问站' },
  lung_air: { zoneId: 'lung', npcId: 'cilia_captain', npcName: '纤毛清扫队长', title: '气道清洁站' }
}

const ZONE_LABELS = {
  hub: '骨髓广场',
  immune: '免疫中枢',
  vessel: '血管高速',
  gut: '肠道花园',
  lung: '肺部哨塔',
  clock: '作息灯塔'
}

const DAILY_REPORT_SYSTEM = `你是引导小精灵「芽芽」的分析模块，为癌症预防科普游戏《体内归途》生成今日生活分析报告。
玩家记录了饮食、运动、久坐、睡眠等信息。你要：
1) 用温暖可爱的中文写 summary（2-3 句，第一人称「芽芽」口吻）；
2) 给出 1-3 条 hints（可执行的健康建议，每条不超过 30 字）；
3) 给出 routeSummary（一句话说明今日巡检重点）；
4) 从下列 middleStops 目录中选 1-3 个最相关的站点 id（按优先级排序，不要重复 zoneId）。

middleStops 可选 id：vessel_flow, vessel_sugar, immune_patrol, immune_routine, clock_rhythm, gut_warn, gut_good, lung_air

必须只输出 JSON，不要 markdown，格式：
{"summary":"...","hints":["..."],"routeSummary":"...","middleStopIds":["vessel_flow"]}

要求：不诊断、不开药；可提及国家癌症中心、WHO/IARC 等来源；语气积极，强调「现在改变还来得及」。`

function parseJsonContent(text) {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const raw = fenced ? fenced[1].trim() : trimmed
  return JSON.parse(raw)
}

async function callHy3Completion(messages) {
  const upstream = await fetch(`${BASE_URL.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.6,
      top_p: 1.0,
      stream: false,
      chat_template_kwargs: { reasoning_effort: REASONING_EFFORT }
    })
  })
  if (!upstream.ok) {
    const text = await upstream.text()
    throw new Error(`Hy3 上游返回 ${upstream.status}：${text}`)
  }
  const json = await upstream.json()
  const content = json.choices?.[0]?.message?.content
  if (!content) throw new Error('Hy3 返回内容为空')
  return content
}

function buildLogUserMessage(log) {
  return `今日生活记录：
- 饮食：${log.dietNotes || '未填写'}
- 饮食标签：${(log.dietTags || []).join('、') || '无'}
- 运动：${log.exerciseMinutes} 分钟
- 久坐/久站：${log.sedentaryHours} 小时
- 睡眠：${log.sleepHours} 小时
- 补充：${log.freeText || '无'}`
}

function normalizeMiddleStops(ids) {
  if (!Array.isArray(ids)) return []
  const seenZones = new Set()
  const stops = []
  for (const id of ids) {
    const def = STOP_CATALOG[id]
    if (!def || seenZones.has(def.zoneId)) continue
    seenZones.add(def.zoneId)
    stops.push({
      id,
      zoneId: def.zoneId,
      zoneLabel: ZONE_LABELS[def.zoneId],
      npcId: def.npcId,
      npcName: def.npcName,
      title: def.title,
      brief: `前往${ZONE_LABELS[def.zoneId]}，与${def.npcName}对话完成巡检。`
    })
    if (stops.length >= 3) break
  }
  return stops
}

const SPIRIT_PERSONA = `你是引导小精灵「芽芽」，造血干细胞萌化形象，癌症预防科普游戏《体内归途》的体内向导。
语气：温暖、可爱、像贴心小伙伴，偶尔用「细胞城市」比喻身体。
可以闲聊、安慰玩家，也可以解答健康生活与癌症预防相关问题。
要求：
1) 每次回复 2-5 句中文，不要太长；
2) 不诊断、不开药、不给个人化治疗方案，涉及症状提醒咨询正规医生；
3) 若玩家想系统记录今日饮食运动睡眠，引导 ta 点击面板上的「今日生活」标签填写；
4) 语气积极，给予希望。`

function buildSpiritContext(todayLog) {
  if (!todayLog || typeof todayLog.exerciseMinutes !== 'number') return ''
  return `\n\n玩家今日已记录的生活摘要：\n${buildLogUserMessage(todayLog)}`
}

function buildSpiritMessages(message, history, todayLog) {
  const system = SPIRIT_PERSONA + buildSpiritContext(todayLog)
  const recent = Array.isArray(history) ? history.slice(-10) : []
  return [
    { role: 'system', content: system },
    ...recent.map((h) => ({
      role: h.role === 'assistant' ? 'assistant' : 'user',
      content: String(h.content || '')
    })),
    { role: 'user', content: message }
  ]
}

function buildMentorMessages(message, history, todayLog, scene) {
  const system = buildSystem('chat', scene, todayLog)
  const recent = Array.isArray(history) ? history.slice(-8) : []
  return [
    { role: 'system', content: system },
    ...recent.map((h) => ({
      role: h.role === 'assistant' ? 'assistant' : 'user',
      content: String(h.content || '')
    })),
    { role: 'user', content: message }
  ]
}

const app = express()
app.use(cors())
app.use(express.json())

// 托管前端（Vite 构建产物 client/dist，开发时用 npm run dev:client）
const clientDist = path.join(__dirname, '../client/dist')
const clientLegacy = path.join(__dirname, '../client/legacy')
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist))
} else if (fs.existsSync(clientLegacy)) {
  app.use(express.static(clientLegacy))
}

app.post('/api/chat', async (req, res) => {
  const { mode = 'chat', message, history = [], scene, todayLog } = req.body

  if (!BASE_URL || !API_KEY) {
    res.status(503).json({ error: 'Hy3 未配置', configured: false })
    return
  }
  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'message 不能为空' })
    return
  }

  const system = buildSystem(mode, scene, todayLog)
  const messages = [{ role: 'system', content: system }, ...history, { role: 'user', content: message }]

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders?.()

  try {
    const upstream = await fetch(`${BASE_URL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.7,
        top_p: 1.0,
        stream: true,
        // Hy3 扩展参数：no_think=直接回答（科普场景推荐）
        chat_template_kwargs: { reasoning_effort: REASONING_EFFORT }
      })
    })

    if (!upstream.ok) {
      const text = await upstream.text()
      res.write(`data: ${JSON.stringify({ error: 'Hy3 上游返回 ' + upstream.status + '：' + text })}\n\n`)
      res.end()
      return
    }

    const reader = upstream.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''
      for (const line of lines) {
        const s = line.trim()
        if (!s.startsWith('data:')) continue
        const data = s.slice(5).trim()
        if (data === '[DONE]') continue
        try {
          const json = JSON.parse(data)
          const delta = json.choices?.[0]?.delta?.content || ''
          if (delta) res.write(`data: ${JSON.stringify({ delta })}\n\n`)
        } catch {
          // 忽略不完整分片
        }
      }
    }
    res.write('data: [DONE]\n\n')
    res.end()
  } catch (e) {
    res.write(`data: ${JSON.stringify({ error: String(e && e.message ? e.message : e) })}\n\n`)
    res.end()
  }
})

app.post('/api/daily-report', async (req, res) => {
  const log = req.body
  if (!log || typeof log.exerciseMinutes !== 'number') {
    res.status(400).json({ error: '请求体需包含今日生活记录字段' })
    return
  }

  if (!BASE_URL || !API_KEY) {
    res.status(503).json({
      error: 'Hy3 未配置',
      configured: false
    })
    return
  }

  try {
    const content = await callHy3Completion([
      { role: 'system', content: DAILY_REPORT_SYSTEM },
      { role: 'user', content: buildLogUserMessage(log) }
    ])
    const parsed = parseJsonContent(content)
    const middleStops = normalizeMiddleStops(parsed.middleStopIds)

    res.json({
      source: 'hy3',
      configured: true,
      summary: String(parsed.summary || '芽芽记下了你今天的生活～'),
      hints: Array.isArray(parsed.hints) ? parsed.hints.map(String).slice(0, 3) : [],
      routeSummary: String(parsed.routeSummary || '按体内巡检路线完成今日委托。'),
      middleStops
    })
  } catch (e) {
    res.status(502).json({
      error: String(e && e.message ? e.message : e),
      configured: true
    })
  }
})

app.post('/api/mentor-chat', async (req, res) => {
  const { message, history = [], todayLog, scene } = req.body
  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'message 不能为空' })
    return
  }

  if (!BASE_URL || !API_KEY) {
    res.status(503).json({ error: 'Hy3 未配置', configured: false })
    return
  }

  try {
    const content = await callHy3Completion(buildMentorMessages(message, history, todayLog, scene))
    res.json({ reply: content.trim(), source: 'hy3' })
  } catch (e) {
    res.status(502).json({
      error: String(e && e.message ? e.message : e),
      configured: true
    })
  }
})

app.post('/api/spirit-chat', async (req, res) => {
  const { message, history = [], todayLog } = req.body
  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'message 不能为空' })
    return
  }

  if (!BASE_URL || !API_KEY) {
    res.status(503).json({ error: 'Hy3 未配置', configured: false })
    return
  }

  try {
    const content = await callHy3Completion(buildSpiritMessages(message, history, todayLog))
    res.json({ reply: content.trim(), source: 'hy3' })
  } catch (e) {
    res.status(502).json({
      error: String(e && e.message ? e.message : e),
      configured: true
    })
  }
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, configured: Boolean(BASE_URL && API_KEY), model: MODEL })
})

app.listen(PORT, () => {
  const configured = Boolean(BASE_URL && API_KEY)
  console.log(
    `[体内归途] server listening on http://localhost:${PORT} (model=${MODEL}, hy3=${configured ? '已配置' : '未配置'})`
  )
})
