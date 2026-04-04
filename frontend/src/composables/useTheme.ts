import { ref, readonly, watchEffect } from 'vue'

type Theme = 'light' | 'dark'

const theme = ref<Theme>(
  (localStorage.getItem('theme') as Theme) || 'light',
)

watchEffect(() => {
  document.documentElement.setAttribute('data-theme', theme.value)
  localStorage.setItem('theme', theme.value)
})

function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}

function setTheme(t: Theme) {
  theme.value = t
}

export function useTheme() {
  return { theme: readonly(theme), toggleTheme, setTheme }
}
