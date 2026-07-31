<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { worldStateVersion } from '../game/worldState/worldStateBus'
import { getWorldModifiers, refreshWorldStateFromSpirit } from '../game/worldState/worldStateStore'

const mods = ref(getWorldModifiers())

const tone = computed(() => {
  if (!mods.value.hasReport) return 'neutral'
  if (mods.value.overall >= 0.8) return 'good'
  if (mods.value.overall >= 0.55) return 'ok'
  return 'warn'
})

function refresh() {
  mods.value = getWorldModifiers()
}

watch(() => worldStateVersion.value, refresh, { immediate: true })

defineExpose({ refresh })
</script>

<template>
  <div class="world-badge" :class="tone">
    <span class="pulse" />
    <div class="text">
      <strong>{{ mods.hasReport ? mods.statusLabel : '体内景象' }}</strong>
      <span v-if="mods.hasReport && mods.patrolStopsDone > 0" class="recovery">
        巡检恢复 {{ Math.round(mods.patrolRecovery * 100) }}%
      </span>
      <span v-if="mods.hasReport" class="sub">{{ mods.summary }}</span>
      <span v-else class="sub">记录生活后，各区域会随习惯变化</span>
    </div>
  </div>
</template>

<style scoped>
.world-badge {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  max-width: min(280px, calc(100vw - 200px));
  padding: 8px 12px;
  border-radius: 12px;
  background: var(--panel);
  border: 1px solid var(--border);
  backdrop-filter: blur(10px);
  pointer-events: auto;
}

.pulse {
  flex-shrink: 0;
  width: 10px;
  height: 10px;
  margin-top: 4px;
  border-radius: 50%;
  background: var(--muted);
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.2);
}

.world-badge.good .pulse {
  background: #5eead4;
  box-shadow: 0 0 10px rgba(94, 234, 212, 0.6);
}

.world-badge.ok .pulse {
  background: #ffd166;
  box-shadow: 0 0 10px rgba(255, 209, 102, 0.5);
}

.world-badge.warn .pulse {
  background: #ff6b9d;
  box-shadow: 0 0 10px rgba(255, 107, 157, 0.55);
}

.text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.text strong {
  font-size: 12px;
  font-weight: 800;
}

.sub {
  font-size: 10px;
  line-height: 1.45;
  color: var(--muted);
}

.recovery {
  font-size: 10px;
  font-weight: 700;
  color: var(--accent2);
}
</style>
