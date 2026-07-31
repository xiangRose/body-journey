import { ref } from 'vue'

export const spiritVersion = ref(0)

export function bumpSpirit() {
  spiritVersion.value += 1
}
