<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { SPIRIT } from '../game/spirit/spiritMeta'
import { submitDailyLife } from '../game/spirit/submitDaily'
import {
  getTodayLog,
  hasReportedToday,
  loadSpiritProfile,
  markGreetedToday,
  saveSpiritProfile,
  upsertTodayLog
} from '../game/spirit/spiritStore'
import { setTodayRoute } from '../game/route/routeStore'
import { generateRouteFromLog } from '../game/route/routeGenerator'
import { fetchHy3Health } from '../game/spirit/hy3Health'
import { sendSpiritMessage, type ChatHistoryItem } from '../game/spirit/spiritChat'
import { refreshWorldStateFromSpirit } from '../game/worldState/worldStateStore'
import { DIET_TAG_OPTIONS, type DietTag, type SpiritReply } from '../game/spirit/spiritTypes'

type ChatRole = 'spirit' | 'user' | 'system'

interface ChatMessage {
  id: number
  role: ChatRole
  text: string
  kind?: 'text' | 'hint' | 'status'
}

const emit = defineEmits<{
  open: []
  close: []
  worldUpdated: []
}>()

const panelOpen = ref(false)
const tab = ref<'chat' | 'log'>('chat')
const bubbleVisible = ref(false)
const chatScrollRef = ref<HTMLElement | null>(null)

const dietNotes = ref('')
const dietTags = ref<DietTag[]>([])
const exerciseMinutes = ref(20)
const sedentaryHours = ref(4)
const sleepHours = ref(7.5)
const freeText = ref('')

const profile = ref(loadSpiritProfile())
const lastReply = ref<SpiritReply | null>(null)
const chatMessages = ref<ChatMessage[]>([])
const chatInput = ref('')
const submitting = ref(false)
const replying = ref(false)
const analysisSource = ref<'hy3' | 'local' | null>(null)
const hy3Configured = ref<boolean | null>(null)
let chatId = 0

const reportedToday = computed(() => hasReportedToday(profile.value))
const todayLog = computed(() => getTodayLog(profile.value))
const isBusy = computed(() => submitting.value || replying.value)
const hy3StatusText = computed(() => {
  if (hy3Configured.value === null) return '检查连接…'
  if (hy3Configured.value === false) return 'Hy3 未配置'
  return 'Hy3 已连接'
})

function scrollChatToBottom() {
  nextTick(() => {
    const el = chatScrollRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function pushSpirit(text: string, kind: ChatMessage['kind'] = 'text') {
  chatMessages.value = [...chatMessages.value, { id: ++chatId, role: 'spirit', text, kind }]
  scrollChatToBottom()
}

function pushUser(text: string) {
  chatMessages.value = [...chatMessages.value, { id: ++chatId, role: 'user', text }]
  scrollChatToBottom()
}

function pushSystem(text: string) {
  chatMessages.value = [...chatMessages.value, { id: ++chatId, role: 'system', text, kind: 'status' }]
  scrollChatToBottom()
}

function getChatHistory(): ChatHistoryItem[] {
  return chatMessages.value
    .filter((m) => m.role === 'user' || m.role === 'spirit')
    .slice(-10)
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.text
    }))
}

async function refreshHy3Status() {
  const health = await fetchHy3Health()
  hy3Configured.value = health?.configured ?? false
}

async function sendChatMessage() {
  const text = chatInput.value.trim()
  if (!text || isBusy.value) return
  chatInput.value = ''
  pushUser(text)
  replying.value = true
  try {
    const { reply, source, fallbackReason } = await sendSpiritMessage(
      text,
      getChatHistory().slice(0, -1),
      todayLog.value
    )
    pushSpirit(reply)
    if (source === 'hy3') {
      analysisSource.value = 'hy3'
    } else if (fallbackReason) {
      analysisSource.value = 'local'
      pushSystem(`Hy3 不可用，已用本地回复（${fallbackReason}）`)
    }
  } finally {
    replying.value = false
  }
}

function onChatKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    sendChatMessage()
  }
}

function openPanel() {
  panelOpen.value = true
  bubbleVisible.value = false
  emit('open')
  refreshHy3Status()
  if (chatMessages.value.length === 0) {
    pushSpirit(reportedToday.value ? SPIRIT.greetReturn : SPIRIT.greetMorning)
    pushSpirit(SPIRIT.intro)
  }
  if (todayLog.value) {
    loadFormFromLog(todayLog.value)
  }
  scrollChatToBottom()
}

function closePanel() {
  panelOpen.value = false
  emit('close')
}

function toggleTag(tag: DietTag) {
  const i = dietTags.value.indexOf(tag)
  if (i >= 0) dietTags.value = dietTags.value.filter((t) => t !== tag)
  else dietTags.value = [...dietTags.value, tag]
}

function loadFormFromLog(log: NonNullable<typeof todayLog.value>) {
  dietNotes.value = log.dietNotes
  dietTags.value = [...log.dietTags] as DietTag[]
  exerciseMinutes.value = log.exerciseMinutes
  sedentaryHours.value = log.sedentaryHours
  sleepHours.value = log.sleepHours
  freeText.value = log.freeText
}

async function submitLog() {
  if (submitting.value) return
  submitting.value = true

  profile.value = upsertTodayLog(profile.value, {
    dietNotes: dietNotes.value.trim(),
    dietTags: [...dietTags.value],
    exerciseMinutes: exerciseMinutes.value,
    sedentaryHours: sedentaryHours.value,
    sleepHours: sleepHours.value,
    freeText: freeText.value.trim()
  })
  saveSpiritProfile(profile.value)

  const log = getTodayLog(profile.value)!
  tab.value = 'chat'
  pushUser(
    `今日记录：运动 ${log.exerciseMinutes} 分钟 · 久坐 ${log.sedentaryHours} 小时 · 睡眠 ${log.sleepHours} 小时`
  )
  if (log.dietNotes.trim()) pushUser(`饮食：${log.dietNotes.trim()}`)
  if (log.freeText) pushUser(log.freeText)
  pushSystem('芽芽正在分析今日生活…')

  try {
    const { report, route } = await submitDailyLife(log)
    setTodayRoute(route)
    analysisSource.value = report.source
    lastReply.value = { summary: report.summary, hints: report.hints }
    pushSpirit(report.summary)
    report.hints.forEach((h) => pushSpirit(h, 'hint'))
    refreshWorldStateFromSpirit()
    emit('worldUpdated')
    const tag = report.source === 'hy3' ? 'Hy3 分析' : '本地规则'
    pushSpirit(`今日巡检路线已规划（${route.stops.length} 站）· ${tag}`)
    if (report.fallbackReason) {
      pushSystem(`Hy3 不可用，已用本地分析（${report.fallbackReason}）`)
    }
    pushSpirit(SPIRIT.afterReport)
  } catch (e) {
    const reason = e instanceof Error ? e.message : '提交失败'
    pushSystem(`分析失败：${reason}`)
    const log = getTodayLog(profile.value)
    if (log) {
      setTodayRoute(generateRouteFromLog(log))
      pushSpirit('芽芽先用本地规则帮你规划了巡检路线，可以查看左上角。')
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  profile.value = loadSpiritProfile()
  if (!reportedToday.value) {
    bubbleVisible.value = true
    profile.value = markGreetedToday(profile.value)
    saveSpiritProfile(profile.value)
  }
})
</script>

<template>
  <div v-if="!panelOpen" class="spirit-float">
    <button
      v-if="bubbleVisible"
      type="button"
      class="spirit-bubble"
      @click="openPanel"
    >
      {{ reportedToday ? '芽芽：要更新今日记录吗？' : '芽芽：来聊聊今天的生活吧～' }}
    </button>
    <button type="button" class="spirit-avatar" :title="`${SPIRIT.name} · ${SPIRIT.title}`" @click="openPanel">
      <span class="emoji">{{ SPIRIT.emoji }}</span>
      <span v-if="!reportedToday" class="dot" />
    </button>
  </div>

  <div v-else class="spirit-panel">
    <header class="spirit-header">
      <div class="spirit-id">
        <span class="emoji-lg">{{ SPIRIT.emoji }}</span>
        <div>
          <strong>{{ SPIRIT.name }}</strong>
          <span class="sub">{{ SPIRIT.title }} · {{ hy3StatusText }}</span>
        </div>
      </div>
      <button type="button" class="close-btn" @click="closePanel">✕</button>
    </header>

    <nav class="tabs">
      <button type="button" :class="{ active: tab === 'chat' }" @click="tab = 'chat'; scrollChatToBottom()">对话</button>
      <button type="button" :class="{ active: tab === 'log' }" @click="tab = 'log'">
        今日生活{{ reportedToday ? ' ✓' : '' }}
      </button>
    </nav>

    <div v-if="tab === 'chat'" class="chat-area">
      <div ref="chatScrollRef" class="chat-scroll">
        <div
          v-for="msg in chatMessages"
          :key="msg.id"
          class="msg-row"
          :class="msg.role"
        >
          <div v-if="msg.role === 'system'" class="msg-system">{{ msg.text }}</div>
          <template v-else>
            <span v-if="msg.role === 'spirit'" class="msg-avatar spirit" aria-hidden="true">
              {{ SPIRIT.emoji }}
            </span>
            <div class="msg-bubble" :class="[msg.role, msg.kind || 'text']">
              <p>{{ msg.text }}</p>
            </div>
            <span v-if="msg.role === 'user'" class="msg-avatar user" aria-hidden="true">我</span>
          </template>
        </div>
        <div v-if="isBusy" class="msg-row spirit typing">
          <span class="msg-avatar spirit">{{ SPIRIT.emoji }}</span>
          <div class="msg-bubble spirit typing-bubble">
            <span class="dot-anim" /><span class="dot-anim" /><span class="dot-anim" />
          </div>
        </div>
      </div>
      <div class="chat-input-bar">
        <button
          type="button"
          class="icon-btn"
          title="填写今日生活记录"
          @click="tab = 'log'"
        >
          📋
        </button>
        <textarea
          v-model="chatInput"
          class="chat-input"
          rows="1"
          placeholder="发消息给芽芽…"
          :disabled="isBusy"
          @keydown="onChatKeydown"
        />
        <button
          type="button"
          class="send-btn"
          :disabled="!chatInput.trim() || isBusy"
          @click="sendChatMessage"
        >
          发送
        </button>
      </div>
    </div>

    <form v-else class="log-form" @submit.prevent="submitLog">
      <div class="log-form-scroll">
        <label>
          <span>今天吃了什么？</span>
          <textarea v-model="dietNotes" rows="2" placeholder="例如：午饭外卖、晚上吃了蔬菜沙拉…" />
        </label>

        <div class="tag-group">
          <span class="label">饮食标签（可多选）</span>
          <div class="tags">
            <button
              v-for="tag in DIET_TAG_OPTIONS"
              :key="tag"
              type="button"
              class="tag"
              :class="{ on: dietTags.includes(tag) }"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
        </div>

        <label>
          <span>运动时长 · {{ exerciseMinutes }} 分钟</span>
          <input v-model.number="exerciseMinutes" type="range" min="0" max="120" step="5" />
        </label>

        <label>
          <span>久坐/久站 · {{ sedentaryHours }} 小时</span>
          <input v-model.number="sedentaryHours" type="range" min="0" max="14" step="0.5" />
        </label>

        <label>
          <span>昨晚睡眠 · {{ sleepHours }} 小时</span>
          <input v-model.number="sleepHours" type="range" min="4" max="12" step="0.5" />
        </label>

        <label>
          <span>还想跟芽芽说什么？</span>
          <textarea
            v-model="freeText"
            rows="2"
            placeholder="例如：今天加班很累、喝了两杯奶茶…"
          />
        </label>
      </div>

      <div class="log-form-footer">
        <button type="submit" class="submit-btn" :disabled="submitting">
          {{ submitting ? '芽芽分析中…' : '告诉芽芽' }}
        </button>
        <p class="proto-note">
          {{
            analysisSource === 'hy3'
              ? '本次分析由 Hy3 生成'
              : analysisSource === 'local'
                ? hy3Configured
                  ? 'Hy3 请求失败，已使用本地规则'
                  : '请在 server/.env 配置 Hy3 并重启后端（npm start）'
                : hy3Configured
                  ? '提交后由 Hy3 分析'
                  : '需启动后端 npm start，并在 server/.env 配置密钥'
          }}
        </p>
      </div>
    </form>
  </div>
</template>

<style scoped>
.spirit-float {
  position: absolute;
  right: 20px;
  bottom: 88px;
  z-index: 25;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
  pointer-events: auto;
}

.spirit-bubble {
  max-width: 220px;
  padding: 10px 14px;
  border-radius: 16px 16px 4px 16px;
  background: var(--panel);
  border: 1px solid var(--border);
  font-size: 13px;
  line-height: 1.5;
  text-align: left;
  color: var(--ink);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  animation: pop 0.35s ease;
}

.spirit-avatar {
  position: relative;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: linear-gradient(145deg, #ff6b9d, #ffd166);
  border: 2px solid rgba(255, 255, 255, 0.35);
  box-shadow: 0 6px 20px rgba(255, 107, 157, 0.45);
  display: grid;
  place-items: center;
  transition: transform 0.15s;
}

.spirit-avatar:hover {
  transform: scale(1.06);
}

.emoji {
  font-size: 28px;
}

.dot {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #5eead4;
  border: 2px solid #1a0a2e;
}

.spirit-panel {
  position: absolute;
  right: 20px;
  bottom: 24px;
  z-index: 26;
  width: min(380px, calc(100vw - 40px));
  max-height: min(72vh, 560px);
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-radius: 20px;
  background: var(--panel);
  border: 1px solid var(--border);
  backdrop-filter: blur(14px);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.5);
  pointer-events: auto;
  animation: slideUp 0.28s ease;
}

.spirit-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 10px;
  border-bottom: 1px solid var(--border);
}

.spirit-id {
  display: flex;
  align-items: center;
  gap: 10px;
}

.emoji-lg {
  font-size: 32px;
}

.spirit-id strong {
  display: block;
  font-size: 17px;
}

.spirit-id .sub {
  font-size: 11px;
  color: var(--muted);
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--muted);
  font-size: 14px;
}

.tabs {
  flex-shrink: 0;
  display: flex;
  gap: 6px;
  padding: 8px 12px;
}

.tabs button {
  flex: 1;
  padding: 8px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
  background: transparent;
}

.tabs button.active {
  color: var(--ink);
  background: rgba(255, 107, 157, 0.18);
}

.chat-area,
.log-form {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.chat-area {
  background: rgba(8, 4, 16, 0.55);
}

.chat-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.chat-input-bar {
  flex-shrink: 0;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 8px 10px 10px;
  border-top: 1px solid var(--border);
  background: rgba(10, 5, 20, 0.65);
}

.icon-btn {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid var(--border);
  font-size: 16px;
  line-height: 1;
}

.chat-input {
  flex: 1;
  min-height: 36px;
  max-height: 88px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: rgba(0, 0, 0, 0.3);
  color: var(--ink);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.45;
  resize: none;
  overflow-y: auto;
}

.chat-input:disabled {
  opacity: 0.6;
}

.send-btn {
  flex-shrink: 0;
  height: 36px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #ff6b9d, #c084fc);
}

.send-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.msg-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  max-width: 100%;
}

.msg-row.spirit {
  justify-content: flex-start;
}

.msg-row.user {
  justify-content: flex-end;
}

.msg-row.system {
  justify-content: center;
}

.msg-avatar {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  font-size: 18px;
}

.msg-avatar.spirit {
  background: linear-gradient(145deg, #ff6b9d, #ffd166);
}

.msg-avatar.user {
  background: linear-gradient(145deg, #5eead4, #38bdf8);
  font-size: 12px;
  font-weight: 800;
  color: #0a1628;
}

.msg-bubble {
  max-width: calc(100% - 88px);
  padding: 9px 12px;
  font-size: 13px;
  line-height: 1.55;
  word-break: break-word;
  position: relative;
}

.msg-bubble p {
  margin: 0;
}

.msg-bubble.spirit {
  background: rgba(255, 255, 255, 0.1);
  color: var(--ink);
  border-radius: 4px 12px 12px 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.msg-bubble.spirit.hint {
  background: rgba(94, 234, 212, 0.12);
  border-color: rgba(94, 234, 212, 0.25);
}

.msg-bubble.spirit.hint p::before {
  content: '💡 ';
}

.msg-bubble.user {
  background: linear-gradient(135deg, #5eead4, #4ade80);
  color: #0a1f1a;
  border-radius: 12px 4px 12px 12px;
  box-shadow: 0 2px 8px rgba(94, 234, 212, 0.2);
}

.msg-system {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 11px;
  color: var(--muted);
  background: rgba(255, 255, 255, 0.06);
  max-width: 90%;
  text-align: center;
  line-height: 1.5;
}

.typing-bubble {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 12px 14px;
  min-width: 48px;
}

.dot-anim {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--muted);
  animation: blink 1.2s infinite ease-in-out;
}

.dot-anim:nth-child(2) {
  animation-delay: 0.15s;
}

.dot-anim:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes blink {
  0%,
  80%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

.log-form-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 14px 8px;
}

.log-form-footer {
  flex-shrink: 0;
  padding: 10px 14px 14px;
  border-top: 1px solid var(--border);
  background: rgba(10, 5, 20, 0.35);
}

.log-form label,
.tag-group {
  display: block;
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--muted);
}

.log-form label span,
.tag-group .label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
}

.log-form textarea,
.log-form input[type='range'] {
  width: 100%;
}

.log-form textarea {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: rgba(0, 0, 0, 0.25);
  color: var(--ink);
  font-family: inherit;
  font-size: 13px;
  resize: none;
  min-height: 52px;
  max-height: 96px;
  overflow-y: auto;
  line-height: 1.5;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag {
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 11px;
  color: var(--muted);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--border);
}

.tag.on {
  color: #1a1030;
  background: linear-gradient(135deg, #ffd166, #5eead4);
  border-color: transparent;
}

.submit-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.submit-btn {
  width: 100%;
  padding: 12px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 800;
  color: #fff;
  background: linear-gradient(135deg, #ff6b9d, #c084fc);
}

.proto-note {
  margin-top: 8px;
  margin-bottom: 0;
  font-size: 11px;
  color: var(--muted);
  text-align: center;
}

@keyframes pop {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
</style>
