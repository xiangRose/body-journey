import { ref } from 'vue'

export const routeVersion = ref(0)

export function bumpRoute() {
  routeVersion.value += 1
}
