<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import * as THREE from 'three'
import { ZoneManager } from '../game/ZoneManager'
import { PlayerController } from '../game/PlayerController'
import { findInteractTarget, findInteriorZone } from '../game/interact'
import type { InteractTarget, LandmarkDef, NpcDef, PortalDef, ZoneId } from '../game/types'
import { generateRouteFromLog } from '../game/route/routeGenerator'
import { getMentorDialogue } from '../game/route/mentorDialogue'
import {
  getCurrentStop,
  loadPatrolRoute,
  setTodayRoute,
  tryCompleteCurrentStop
} from '../game/route/routeStore'
import { getTodayLog, hasReportedToday, loadSpiritProfile } from '../game/spirit/spiritStore'
import { refreshWorldStateFromSpirit, onPatrolStopCompleted } from '../game/worldState/worldStateStore'
import PatrolRoutePanel from './PatrolRoutePanel.vue'
import SpiritCompanion from './SpiritCompanion.vue'
import MentorChat from './MentorChat.vue'
import WorldStateBadge from './WorldStateBadge.vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)
const locked = ref(false)
const showStart = ref(true)
const zoneLabel = ref('骨髓广场')
const zoneSub = ref('细胞城市枢纽')
const hint = ref('')
const dialogue = ref<{ name: string; text: string; line: number } | null>(null)
const fade = ref(0)
const insideBuilding = ref('')
const viewHeight = ref('行走视角')
const travelText = ref('')
const transitioning = ref(false)
const spiritOpen = ref(false)
const mentorOpen = ref(false)
const mentorChatRef = ref<InstanceType<typeof MentorChat> | null>(null)
const currentZoneId = ref<ZoneId>('hub')
const routeToast = ref('')

let renderer: THREE.WebGLRenderer | null = null
let player: PlayerController | null = null
let zoneManager: ZoneManager | null = null
let interactTarget: InteractTarget | null = null
let activeNpc: NpcDef | null = null
let activeLandmark: LandmarkDef | null = null
let activeDialogueLines: string[] | null = null
let raf = 0
let clock: THREE.Clock | null = null
let onResize: (() => void) | null = null

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fadeTo(opacity: number, ms: number) {
  const start = fade.value
  const t0 = performance.now()
  return new Promise<void>((resolve) => {
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms)
      fade.value = start + (opacity - start) * t
      if (t < 1) requestAnimationFrame(step)
      else resolve()
    }
    requestAnimationFrame(step)
  })
}

async function travelTo(target: ZoneId, portal: PortalDef) {
  if (!player || !zoneManager || transitioning.value) return
  transitioning.value = true
  dialogue.value = null
  player.setMovementEnabled(false)
  player.unlock()

  travelText.value = `正在穿越至 ${portal.label}…`
  await fadeTo(1, 450)
  await sleep(120)

  const zone = zoneManager.load(target)
  player.setWorld(zone.colliders, zone.boundaryRadius, zone.spawn.clone())
  zoneLabel.value = zone.label
  zoneSub.value = zone.sub
  currentZoneId.value = zone.id

  await sleep(180)
  travelText.value = ''
  await fadeTo(0, 500)

  transitioning.value = false
  player.setMovementEnabled(true)
  requestPointer()
}

function openNpcDialogue(npc: NpcDef) {
  activeNpc = npc
  activeLandmark = null

  if (npc.id === 'mentor') {
    const route = loadPatrolRoute()
    const stop = getCurrentStop(route)
    if (!stop || stop.npcId !== 'mentor') {
      mentorChatRef.value?.openPanel()
      player?.unlock()
      return
    }
  }

  let greet = npc.greet
  let lines = npc.lines
  if (npc.id === 'mentor') {
    const mentor = getMentorDialogue()
    if (mentor) {
      greet = mentor.greet
      lines = mentor.lines
    }
  }
  activeDialogueLines = lines
  dialogue.value = { name: npc.name, text: greet, line: 0 }
  const zoneId = zoneManager?.zone.id
  if (zoneId) {
    const done = tryCompleteCurrentStop(zoneId, npc.id)
    if (done) {
      onPatrolStopCompleted()
      zoneManager?.refreshWorldState()
      const updated = loadPatrolRoute()
      const msg = updated.completed
        ? '今日巡检全部完成！体内秩序显著回升'
        : `巡检完成：${done.title} · 体内景象小幅回升`
      routeToast.value = msg
      window.setTimeout(() => {
        if (routeToast.value === msg) routeToast.value = ''
      }, 3200)
    }
  }
  player?.unlock()
}

function openLandmarkDialogue(lm: LandmarkDef) {
  activeLandmark = lm
  activeNpc = null
  activeDialogueLines = lm.lines
  dialogue.value = { name: `${lm.name} · ${lm.scientificName}`, text: lm.greet, line: 0 }
  player?.unlock()
}

function advanceDialogue() {
  const speaker = activeNpc || activeLandmark
  if (!dialogue.value || !speaker) return
  const next = dialogue.value.line + 1
  const lines =
    activeDialogueLines ?? (activeNpc ? activeNpc.lines : activeLandmark!.lines)
  if (next > lines.length) {
    dialogue.value = null
    activeNpc = null
    activeLandmark = null
    activeDialogueLines = null
    return
  }
  dialogue.value = {
    name: activeNpc ? activeNpc.name : `${activeLandmark!.name} · ${activeLandmark!.scientificName}`,
    text: lines[next - 1],
    line: next
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.code !== 'KeyE' || transitioning.value || showStart.value) return
  if (!player?.isLocked && !dialogue.value) return

  if (dialogue.value) return

  if (interactTarget?.kind === 'portal' && interactTarget.portal) {
    travelTo(interactTarget.portal.target, interactTarget.portal)
    return
  }
  if (interactTarget?.kind === 'npc' && interactTarget.npc) {
    openNpcDialogue(interactTarget.npc)
    return
  }
  if (interactTarget?.kind === 'landmark' && interactTarget.landmark) {
    openLandmarkDialogue(interactTarget.landmark)
  }
}

function onSpiritOpen() {
  spiritOpen.value = true
  player?.unlock()
}

function onSpiritClose() {
  spiritOpen.value = false
}

function onMentorOpen() {
  mentorOpen.value = true
  player?.unlock()
}

function onMentorClose() {
  mentorOpen.value = false
}

function onWorldUpdated() {
  zoneManager?.refreshWorldState()
}

function startGame() {
  showStart.value = false
  requestPointer()
}

function requestPointer() {
  if (!transitioning.value) player?.requestLock()
}

function onCanvasClick() {
  if (spiritOpen.value || mentorOpen.value) return
  if (!locked.value && !showStart.value && !transitioning.value && !dialogue.value) {
    requestPointer()
  }
}

function updateHint() {
  if (transitioning.value) return
  if (dialogue.value) return

  const route = loadPatrolRoute()
  const stop = getCurrentStop(route)

  if (insideBuilding.value) {
    hint.value = `📍 已进入「${insideBuilding.value}」内部 · 靠近展板按 E 了解科普`
    return
  }

  if (stop && !route.completed) {
    if (currentZoneId.value === stop.zoneId) {
      if (interactTarget?.kind === 'npc' && interactTarget.npc?.id === stop.npcId) {
        hint.value = `🧭 巡检第 ${route.currentStopIndex + 1} 站 · 按 E 与 ${stop.npcName} 对话`
        return
      }
      hint.value = `🧭 巡检进行中：在本区找到 ${stop.npcName}`
      return
    }
    hint.value = `🧭 巡检第 ${route.currentStopIndex + 1} 站：前往「${stop.zoneLabel}」（找传送门）`
    return
  }

  if (!interactTarget) {
    hint.value = '走向发光传送门，按 E 穿越到器官区域'
    return
  }
  if (interactTarget.kind === 'portal' && interactTarget.portal) {
    hint.value = `按 E 进入「${interactTarget.portal.label}」`
    return
  }
  if (interactTarget.kind === 'npc' && interactTarget.npc) {
    if (interactTarget.npc.id === 'mentor') {
      hint.value = '按 E 与导师对话 · 或点左下角「问导师」自由提问'
      return
    }
    hint.value = `按 E 与 ${interactTarget.npc.name} 对话`
    return
  }
  if (interactTarget.kind === 'landmark' && interactTarget.landmark) {
    hint.value = `按 E 了解「${interactTarget.landmark.name}」`
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15

  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 300)
  const scene = new THREE.Scene()

  zoneManager = new ZoneManager(scene)
  const hub = zoneManager.zone

  player = new PlayerController(camera, canvas, hub.colliders, hub.boundaryRadius, hub.spawn.clone())
  player.controls.addEventListener('lock', () => {
    locked.value = true
  })
  player.controls.addEventListener('unlock', () => {
    locked.value = false
  })
  scene.add(player.controls.getObject())

  clock = new THREE.Clock()

  const tick = () => {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(clock!.getDelta(), 0.05)
    const elapsed = clock!.getElapsedTime()

    player!.update(dt)
    viewHeight.value = player!.heightLabel
    zoneManager!.animate(elapsed, camera)

    const zone = zoneManager!.zone
    currentZoneId.value = zone.id
    const pos = player!.getPosition()
    insideBuilding.value = findInteriorZone(pos, zone.interiorZones)?.label ?? ''
    interactTarget = findInteractTarget(
      pos,
      zone.npcs,
      zone.portals,
      zone.landmarks,
      zone.interiorZones
    )
    updateHint()

    renderer!.render(scene, camera)
  }
  tick()

  onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    renderer!.setSize(window.innerWidth, window.innerHeight)
  }
  window.addEventListener('resize', onResize)
  window.addEventListener('keydown', onKeyDown)

  refreshWorldStateFromSpirit()
  zoneManager.refreshWorldState()

  const profile = loadSpiritProfile()
  if (hasReportedToday(profile) && loadPatrolRoute().stops.length === 0) {
    const log = getTodayLog(profile)
    if (log) setTodayRoute(generateRouteFromLog(log))
  }
})

onUnmounted(() => {
  cancelAnimationFrame(raf)
  if (onResize) window.removeEventListener('resize', onResize)
  window.removeEventListener('keydown', onKeyDown)
  player?.dispose()
  renderer?.dispose()
})
</script>

<template>
  <div class="game-root">
    <canvas ref="canvasRef" class="game-canvas" @click="onCanvasClick" />

    <div v-if="showStart" class="overlay start">
      <div class="card">
        <p class="tag">Hy3 驱动 · 芽芽 + 导师</p>
        <h1>体内归途</h1>
        <p class="sub">工作细胞风 · 器官可逛 · 细胞拟人</p>
        <p class="desc">
          在广场中找到五座器官传送门，按 E 键即可穿越。右下角「芽芽」记录每日生活；左下角「问导师」可向巨噬细胞导师提问，回答会结合你的今日习惯。
        </p>
        <ul class="tips">
          <li><kbd>W A S D</kbd> 水平移动</li>
          <li><kbd>空格</kbd> 升高 · <kbd>Ctrl</kbd> 降低 · <kbd>滚轮</kbd> 调节高度</li>
          <li><kbd>鼠标</kbd> 环顾四周</li>
          <li><kbd>E</kbd> 进入传送门 / 与 NPC 对话</li>
          <li>左下角 <strong>问导师</strong> · 右下角 <strong>芽芽</strong></li>
        </ul>
        <button class="start-btn" @click="startGame">点击进入体内 →</button>
      </div>
    </div>

    <div v-if="!showStart && !locked && !transitioning && !dialogue && !spiritOpen && !mentorOpen" class="overlay pause" @click="requestPointer">
      <p>点击画面继续探索</p>
    </div>

    <div v-if="locked && !transitioning" class="hud">
      <div class="hud-top">
        <div class="hud-top-left">
          <div>
            <span class="zone">{{ zoneLabel }}</span>
            <span class="zone-sub">{{ zoneSub }}</span>
          </div>
          <WorldStateBadge />
        </div>
        <span class="badge">原型模式</span>
      </div>
      <div class="hud-bottom">
        <p class="hint">{{ hint }}</p>
        <p class="coords">{{ viewHeight }} · WASD 移动 · 空格/Ctrl/滚轮 调高度 · ESC 释放鼠标</p>
      </div>
    </div>

    <PatrolRoutePanel
      v-if="!showStart"
      :current-zone-id="currentZoneId"
    />

    <SpiritCompanion
      v-if="!showStart"
      @open="onSpiritOpen"
      @close="onSpiritClose"
      @world-updated="onWorldUpdated"
    />

    <MentorChat
      v-if="!showStart"
      ref="mentorChatRef"
      :zone-id="currentZoneId"
      @open="onMentorOpen"
      @close="onMentorClose"
    />

    <div v-if="routeToast" class="route-toast">{{ routeToast }}</div>

    <div v-if="dialogue" class="dialogue" @click="advanceDialogue">
      <div class="dialogue-inner">
        <span class="who">{{ dialogue.name }}</span>
        <p>{{ dialogue.text }}</p>
        <span class="next">点击继续 ▶</span>
      </div>
    </div>

    <div class="fade" :style="{ opacity: fade }">
      <p v-if="travelText">{{ travelText }}</p>
    </div>
  </div>
</template>

<style scoped>
.game-root {
  position: relative;
  width: 100%;
  height: 100%;
}

.game-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 50% 40%, rgba(80, 30, 120, 0.55), rgba(10, 5, 20, 0.92));
  z-index: 10;
}

.pause {
  background: rgba(10, 5, 20, 0.45);
  cursor: pointer;
}

.pause p {
  padding: 12px 24px;
  border-radius: 999px;
  background: var(--panel);
  border: 1px solid var(--border);
}

.card {
  max-width: 480px;
  padding: 36px 32px;
  border-radius: 24px;
  background: var(--panel);
  border: 1px solid var(--border);
  backdrop-filter: blur(12px);
  text-align: center;
}

.tag {
  display: inline-block;
  font-size: 12px;
  font-weight: 700;
  color: var(--accent2);
  background: rgba(94, 234, 212, 0.12);
  padding: 4px 12px;
  border-radius: 999px;
  margin-bottom: 14px;
}

.card h1 {
  font-size: 42px;
  font-weight: 900;
  background: linear-gradient(90deg, #ff6b9d, #ffd166, #5eead4);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.sub {
  color: var(--muted);
  margin: 8px 0 16px;
  font-size: 15px;
}

.desc {
  color: var(--ink);
  opacity: 0.85;
  font-size: 14px;
  line-height: 1.7;
  text-align: left;
  margin-bottom: 18px;
}

.tips {
  list-style: none;
  text-align: left;
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 24px;
}

.tips li {
  margin: 6px 0;
}

kbd {
  display: inline-block;
  min-width: 28px;
  text-align: center;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid var(--border);
  color: var(--ink);
  font-family: inherit;
  margin-right: 6px;
}

.start-btn {
  width: 100%;
  padding: 14px;
  border-radius: 999px;
  font-size: 16px;
  font-weight: 800;
  color: #fff;
  background: linear-gradient(135deg, #ff6b9d, #c084fc);
  box-shadow: 0 8px 24px rgba(255, 107, 157, 0.35);
  transition: transform 0.12s;
}

.start-btn:hover {
  transform: translateY(-2px);
}

.hud {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 5;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px 22px;
}

.hud-top-left {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.hud-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.zone {
  display: block;
  font-size: 18px;
  font-weight: 800;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
}

.zone-sub {
  display: block;
  font-size: 12px;
  color: var(--muted);
  margin-top: 2px;
}

.badge {
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(94, 234, 212, 0.2);
  color: var(--accent2);
  border: 1px solid rgba(94, 234, 212, 0.35);
}

.hud-bottom {
  text-align: center;
}

.hint {
  display: inline-block;
  padding: 10px 20px;
  border-radius: 999px;
  background: var(--panel);
  border: 1px solid var(--border);
  font-size: 14px;
  font-weight: 600;
}

.coords {
  margin-top: 8px;
  font-size: 12px;
  color: var(--muted);
}

.dialogue {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  padding: 24px;
  cursor: pointer;
  background: linear-gradient(transparent, rgba(10, 5, 20, 0.85));
}

.dialogue-inner {
  max-width: 640px;
  margin: 0 auto;
  padding: 18px 22px;
  border-radius: 18px;
  background: var(--panel);
  border: 1px solid var(--border);
}

.who {
  font-size: 13px;
  font-weight: 800;
  color: var(--accent2);
}

.dialogue-inner p {
  margin: 10px 0;
  font-size: 15px;
  line-height: 1.65;
}

.next {
  font-size: 12px;
  color: var(--muted);
}

.route-toast {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 15;
  padding: 12px 22px;
  border-radius: 999px;
  background: rgba(94, 234, 212, 0.15);
  border: 1px solid rgba(94, 234, 212, 0.45);
  color: var(--accent2);
  font-size: 14px;
  font-weight: 700;
  pointer-events: none;
  animation: toastIn 0.3s ease;
}

@keyframes toastIn {
  from {
    opacity: 0;
    transform: translate(-50%, -40%);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%);
  }
}

.fade {
  position: absolute;
  inset: 0;
  z-index: 30;
  pointer-events: none;
  display: grid;
  place-items: center;
  background: #0a0514;
  color: var(--ink);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 1px;
  transition: opacity 0.05s linear;
}
</style>
