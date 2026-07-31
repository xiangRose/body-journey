<script setup lang="ts">
import { ref, watch } from 'vue'
import { routeVersion } from '../game/route/routeBus'
import { generateRouteFromLog } from '../game/route/routeGenerator'
import {
  countDoneStops,
  getRouteStopViews,
  loadPatrolRoute,
  setTodayRoute
} from '../game/route/routeStore'
import type { RouteStopView } from '../game/route/routeTypes'
import { spiritVersion } from '../game/spirit/spiritBus'
import { getTodayLog, hasReportedToday, loadSpiritProfile } from '../game/spirit/spiritStore'
import type { ZoneId } from '../game/types'

const props = defineProps<{
  currentZoneId: ZoneId
}>()

const expanded = ref(true)
const route = ref(loadPatrolRoute())
const stops = ref<RouteStopView[]>([])
const hasLog = ref(hasReportedToday(loadSpiritProfile()))
const doneCount = ref(countDoneStops(route.value))
const totalCount = ref(route.value.stops.length)
const currentStop = ref<RouteStopView | null>(
  stops.value.find((s) => s.status === 'current') ?? null
)

function refresh() {
  route.value = loadPatrolRoute()
  stops.value = getRouteStopViews(route.value)
  hasLog.value = hasReportedToday(loadSpiritProfile())
  doneCount.value = countDoneStops(route.value)
  totalCount.value = route.value.stops.length
  currentStop.value = stops.value.find((s) => s.status === 'current') ?? null
}

function toggleExpand() {
  expanded.value = !expanded.value
}

function ensureRoute() {
  if (!hasLog.value) return
  if (route.value.stops.length > 0) return
  const log = getTodayLog(loadSpiritProfile())
  if (log) setTodayRoute(generateRouteFromLog(log))
  refresh()
}

watch([() => routeVersion.value, () => spiritVersion.value], refresh, { immediate: true })
watch(() => props.currentZoneId, ensureRoute, { immediate: true })
</script>

<template>
  <div class="route-panel" :class="{ collapsed: !expanded }">
    <button type="button" class="route-head" @click="toggleExpand">
      <span class="title">🧭 今日巡检路线</span>
      <span v-if="totalCount" class="badge">{{ doneCount }}/{{ totalCount }}</span>
      <span class="chevron">{{ expanded ? '▾' : '▸' }}</span>
    </button>

    <div v-if="expanded" class="route-body">
      <template v-if="route.stops.length">
        <p class="summary">{{ route.summary }}</p>
        <ol class="timeline">
          <li
            v-for="stop in stops"
            :key="stop.id + stop.order"
            class="stop"
            :class="{
              done: stop.status === 'done',
              current: stop.status === 'current',
              here: stop.status === 'current' && stop.zoneId === currentZoneId
            }"
          >
            <span class="dot">{{ stop.status === 'done' ? '✓' : stop.order }}</span>
            <div class="stop-info">
              <strong>{{ stop.title }}</strong>
              <span class="meta">{{ stop.zoneLabel }} · {{ stop.npcName }}</span>
              <span v-if="stop.status === 'current'" class="brief">{{ stop.brief }}</span>
            </div>
          </li>
        </ol>
        <p v-if="route.completed" class="all-done">今日体内巡检已全部完成 🎉</p>
        <p v-else-if="currentStop && currentStop.zoneId !== currentZoneId" class="next-hint">
          下一站：{{ currentStop.zoneLabel }}
        </p>
      </template>
      <p v-else-if="!hasLog" class="empty">
        先找右下角 <strong>芽芽</strong> 记录今日生活，即可规划巡检路线。
      </p>
      <p v-else class="empty">路线规划中…请稍后再看。</p>
    </div>
  </div>
</template>

<style scoped>
.route-panel {
  position: absolute;
  top: 130px;
  left: 22px;
  z-index: 12;
  width: min(310px, calc(100vw - 180px));
  pointer-events: auto;
}

.route-panel.collapsed .route-body {
  display: none;
}

.route-head {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 14px;
  border-radius: 14px;
  background: var(--panel);
  border: 1px solid var(--border);
  backdrop-filter: blur(10px);
  font-size: 14px;
  font-weight: 800;
  color: var(--ink);
  text-align: left;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
}

.title {
  flex: 1;
}

.badge {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(94, 234, 212, 0.2);
  color: var(--accent2);
  border: 1px solid rgba(94, 234, 212, 0.35);
}

.chevron {
  color: var(--muted);
  font-size: 12px;
}

.route-body {
  margin-top: 8px;
  padding: 12px;
  border-radius: 14px;
  background: var(--panel);
  border: 1px solid var(--border);
  backdrop-filter: blur(10px);
  max-height: 46vh;
  overflow-y: auto;
}

.empty,
.summary {
  font-size: 12px;
  line-height: 1.6;
  color: var(--muted);
}

.summary {
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border);
  color: var(--ink);
  opacity: 0.9;
}

.timeline {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0;
}

.stop {
  display: flex;
  gap: 10px;
  padding: 8px 0 8px 4px;
  position: relative;
}

.stop:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 13px;
  top: 30px;
  bottom: -2px;
  width: 2px;
  background: rgba(255, 255, 255, 0.1);
}

.stop.done:not(:last-child)::after {
  background: rgba(94, 234, 212, 0.35);
}

.dot {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 800;
  background: rgba(255, 255, 255, 0.08);
  border: 2px solid rgba(255, 255, 255, 0.15);
  color: var(--muted);
  z-index: 1;
}

.stop.current .dot {
  background: rgba(255, 209, 102, 0.25);
  border-color: var(--gold);
  color: var(--gold);
}

.stop.done .dot {
  background: rgba(94, 234, 212, 0.2);
  border-color: var(--accent2);
  color: var(--accent2);
}

.stop.here .dot {
  box-shadow: 0 0 12px rgba(255, 209, 102, 0.5);
}

.stop-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding-bottom: 4px;
}

.stop-info strong {
  font-size: 13px;
}

.meta {
  font-size: 11px;
  color: var(--muted);
}

.brief {
  font-size: 11px;
  line-height: 1.5;
  color: var(--ink);
  opacity: 0.85;
  margin-top: 2px;
}

.stop.done {
  opacity: 0.55;
}

.next-hint {
  margin-top: 10px;
  font-size: 12px;
  font-weight: 700;
  color: var(--gold);
  text-align: center;
}

.all-done {
  margin-top: 10px;
  font-size: 12px;
  text-align: center;
  color: var(--accent2);
}
</style>
