import { ref } from 'vue'

export const worldStateVersion = ref(0)

export function bumpWorldState() {
  worldStateVersion.value += 1
}
