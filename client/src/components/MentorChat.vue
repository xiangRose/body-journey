<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { MENTOR } from '../game/mentor/mentorMeta'
import {
  streamLocalMentorReply,
  streamMentorChat,
  type ChatHistoryItem
} from '../game/mentor/mentorChat'
import { fetchHy3Health } from '../game/spirit/hy3Health'
import { getTodayLog, hasReportedToday, loadSpiritProfile } from '../game/spirit/spiritStore'
import type { ZoneId } from '../game/types'

type ChatRole = 'mentor' | 'user' | 'system'

interface ChatMessage {
  id: number
  role: ChatRole
  text: string
  kind?: 'text' | 'status'
}

const props = defineProps<{
  zoneId: ZoneId
}>()

const emit = defineEmits<{
  open: []
  close: []
}>()

const panelOpen = ref(false)
const chatScrollRef = ref<HTMLElement | null>(null)
const chatMessages = ref<ChatMessage[]>([])
const chatInput = ref('')
const replying = ref(false)
const hy3Configured = ref<boolean | null>(null)
const chatSource = ref<'hy3' | 'local' | null>(null)
let chatId = 0

const profile = computed(() => loadSpiritProfile())
const todayLog = computed(() => getTodayLog(profile.value))
const reportedToday = computed(() => hasReportedToday(profile.value))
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

function pushMentor(text: string) {
  chatMessages.value = [...chatMessages.value, { id: ++chatId, role: 'mentor', text }]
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
    .filter((m) => m.role === 'user' || m.role === 'mentor')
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

function ensureGreeting() {
  if (chatMessages.value.length > 0) return
  pushMentor(reportedToday.value ? MENTOR.greetReturn : MENTOR.greetMorning)
  pushMentor(MENTOR.intro)
  if (todayLog.value) {
    pushSystem('已读取今日生活记录，导师会结合你的习惯回答。')
  }
}

function openPanel() {
  panelOpen.value = true
  emit('open')
  refreshHy3Status()
  ensureGreeting()
  scrollChatToBottom()
}

function closePanel() {
  panelOpen.value = false
  emit('close')
}

async function sendChatMessage() {
  const text = chatInput.value.trim()
  if (!text || replying.value) return
  chatInput.value = ''
  pushUser(text)
  replying.value = true

  const msgId = ++chatId
  chatMessages.value = [...chatMessages.value, { id: msgId, role: 'mentor', text: '' }]
  const history = getChatHistory().slice(0, -1)

  try {
    const stream = streamMentorChat(text, history, todayLog.value, props.zoneId)
    let result = await stream.next()
    while (!result.done) {
      const idx = chatMessages.value.findIndex((m) => m.id === msgId)
      if (idx >= 0) {
        const updated = [...chatMessages.value]
        updated[idx] = { ...updated[idx], text: updated[idx].text + result.value }
        chatMessages.value = updated
      }
      scrollChatToBottom()
      result = await stream.next()
    }
    chatSource.value = 'hy3'
  } catch (e) {
    const reason = e instanceof Error ? e.message : '连接失败'
    const idx = chatMessages.value.findIndex((m) => m.id === msgId)
    if (idx >= 0) {
      chatMessages.value = chatMessages.value.filter((m) => m.id !== msgId)
    }
    const localStream = streamLocalMentorReply(text, todayLog.value)
    chatMessages.value = [...chatMessages.value, { id: msgId, role: 'mentor', text: '' }]
    let localResult = await localStream.next()
    while (!localResult.done) {
      const i = chatMessages.value.findIndex((m) => m.id === msgId)
      if (i >= 0) {
        const updated = [...chatMessages.value]
        updated[i] = { ...updated[i], text: updated[i].text + localResult.value }
        chatMessages.value = updated
      }
      scrollChatToBottom()
      localResult = await localStream.next()
    }
    chatSource.value = 'local'
    pushSystem(`Hy3 不可用，已用本地回复（${reason}）`)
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

onMounted(() => {
  refreshHy3Status()
})

defineExpose({ openPanel, closePanel, panelOpen })
</script>

<template>
  <div v-if="!panelOpen" class="mentor-float">
    <button type="button" class="mentor-btn" title="问导师" @click="openPanel">
      <span class="emoji">{{ MENTOR.emoji }}</span>
      <span class="label">问导师</span>
    </button>
  </div>

  <div v-else class="mentor-panel">
    <header class="mentor-header">
      <div class="mentor-id">
        <span class="emoji-lg">{{ MENTOR.emoji }}</span>
        <div>
          <strong>{{ MENTOR.name }}</strong>
          <span class="sub">{{ hy3StatusText }}{{ reportedToday ? ' · 已读今日习惯' : '' }}</span>
        </div>
      </div>
      <button type="button" class="close-btn" @click="closePanel">✕</button>
    </header>

    <div class="chat-area">
      <div ref="chatScrollRef" class="chat-scroll">
        <div
          v-for="msg in chatMessages"
          :key="msg.id"
          class="msg-row"
          :class="msg.role"
        >
          <div v-if="msg.role === 'system'" class="msg-system">{{ msg.text }}</div>
          <template v-else>
            <span v-if="msg.role === 'mentor'" class="msg-avatar mentor" aria-hidden="true">
              {{ MENTOR.emoji }}
            </span>
            <div class="msg-bubble" :class="msg.role">
              <p>{{ msg.text }}</p>
            </div>
            <span v-if="msg.role === 'user'" class="msg-avatar user" aria-hidden="true">我</span>
          </template>
        </div>
        <div v-if="replying" class="msg-row mentor typing">
          <span class="msg-avatar mentor">{{ MENTOR.emoji }}</span>
          <div class="msg-bubble mentor typing-bubble">
            <span class="dot-anim" /><span class="dot-anim" /><span class="dot-anim" />
          </div>
        </div>
      </div>
      <div class="chat-input-bar">
        <textarea
          v-model="chatInput"
          class="chat-input"
          rows="1"
          placeholder="向导师提问，例如：加工肉为什么是一类致癌物？"
          :disabled="replying"
          @keydown="onChatKeydown"
        />
        <button
          type="button"
          class="send-btn"
          :disabled="!chatInput.trim() || replying"
          @click="sendChatMessage"
        >
          发送
        </button>
      </div>
      <p v-if="chatSource" class="source-note">
        {{ chatSource === 'hy3' ? '流式回复由 Hy3 生成' : '当前为本地规则回复' }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.mentor-float {
  position: absolute;
  left: 20px;
  bottom: 88px;
  z-index: 25;
  pointer-events: auto;
}

.mentor-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 999px;
  background: var(--panel);
  border: 1px solid rgba(192, 132, 252, 0.45);
  color: var(--ink);
  font-size: 14px;
  font-weight: 700;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
}

.mentor-btn .emoji {
  font-size: 20px;
}

.mentor-panel {
  position: absolute;
  left: 16px;
  bottom: 16px;
  z-index: 26;
  width: min(380px, calc(100vw - 32px));
  max-height: min(520px, calc(100vh - 120px));
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  background: var(--panel);
  border: 1px solid var(--border);
  backdrop-filter: blur(12px);
  pointer-events: auto;
  overflow: hidden;
}

.mentor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
}

.mentor-id {
  display: flex;
  align-items: center;
  gap: 10px;
}

.emoji-lg {
  font-size: 28px;
}

.sub {
  display: block;
  font-size: 11px;
  color: var(--muted);
  margin-top: 2px;
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.06);
  color: var(--muted);
  font-size: 14px;
}

.chat-area {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
}

.chat-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 12px 14px;
  max-height: 340px;
}

.msg-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin-bottom: 10px;
}

.msg-row.user {
  justify-content: flex-end;
}

.msg-system {
  width: 100%;
  text-align: center;
  font-size: 11px;
  color: var(--muted);
  padding: 4px 8px;
}

.msg-avatar {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
}

.msg-avatar.mentor {
  background: rgba(192, 132, 252, 0.2);
}

.msg-avatar.user {
  background: rgba(94, 234, 212, 0.2);
  color: var(--accent2);
}

.msg-bubble {
  max-width: 78%;
  padding: 10px 12px;
  border-radius: 14px;
  font-size: 14px;
  line-height: 1.55;
}

.msg-bubble.mentor {
  background: rgba(192, 132, 252, 0.12);
  border: 1px solid rgba(192, 132, 252, 0.25);
  border-bottom-left-radius: 4px;
}

.msg-bubble.user {
  background: rgba(94, 234, 212, 0.12);
  border: 1px solid rgba(94, 234, 212, 0.25);
  border-bottom-right-radius: 4px;
}

.msg-bubble p {
  margin: 0;
  white-space: pre-wrap;
}

.chat-input-bar {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid var(--border);
  align-items: flex-end;
}

.chat-input {
  flex: 1;
  resize: none;
  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: rgba(0, 0, 0, 0.2);
  color: var(--ink);
  font-family: inherit;
  font-size: 13px;
  min-height: 36px;
}

.send-btn {
  padding: 8px 14px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #c084fc, #7c3aed);
}

.send-btn:disabled {
  opacity: 0.5;
}

.source-note {
  padding: 0 14px 10px;
  font-size: 11px;
  color: var(--muted);
}

.typing-bubble {
  display: flex;
  gap: 4px;
  padding: 12px 16px;
}

.dot-anim {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--muted);
  animation: bounce 1.2s infinite;
}

.dot-anim:nth-child(2) {
  animation-delay: 0.15s;
}

.dot-anim:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes bounce {
  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.4;
  }
  40% {
    transform: translateY(-4px);
    opacity: 1;
  }
}
</style>
