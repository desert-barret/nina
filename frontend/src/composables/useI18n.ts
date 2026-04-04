import { ref, readonly } from 'vue'
import es from '../locales/es.json'
import en from '../locales/en.json'

type Locale = 'es' | 'en'

const locales: Record<Locale, Record<string, any>> = { es, en }

const locale = ref<Locale>(
  (localStorage.getItem('locale') as Locale) || 'es',
)

function t(key: string, params?: Record<string, string | number>): string {
  const keys = key.split('.')
  let value: any = locales[locale.value]
  for (const k of keys) {
    value = value?.[k]
  }
  // Fallback to Spanish
  if (value === undefined) {
    let fallback: any = locales['es']
    for (const k of keys) fallback = fallback?.[k]
    value = fallback ?? key
  }
  if (typeof value !== 'string') return key
  if (!params) return value
  return value.replace(/\{(\w+)\}/g, (_, p) => String(params[p] ?? `{${p}}`))
}

function setLocale(newLocale: Locale) {
  locale.value = newLocale
  localStorage.setItem('locale', newLocale)
}

export function useI18n() {
  return { t, locale: readonly(locale), setLocale }
}
