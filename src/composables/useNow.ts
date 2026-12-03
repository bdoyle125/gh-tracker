import { ref } from 'vue'

const TICK_MS = 60 * 1000

// A shared clock that ticks once a minute so "3m ago" labels stay current.
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | null = null

export function useNow() {
  if (timer === null) {
    timer = setInterval(() => {
      now.value = Date.now()
    }, TICK_MS)
  }
  return now
}
