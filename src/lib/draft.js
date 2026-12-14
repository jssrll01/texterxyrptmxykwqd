import { read, write } from './storage'

export const MAX_CHARS = 300000
export const loadDraft = () => read('draft', { text: '' }, (v) => !!v && typeof v.text === 'string').text.slice(0, MAX_CHARS)
export const saveDraft = (text) => write('draft', { text: text.slice(0, MAX_CHARS) })
export const countWords = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0)
export const estimate = (words, speed) => words / (160 * (speed || 1))

export function fmtTime(min) {
  if (min < 1) return 'under 1 min'
  const m = Math.round(min)
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'
}
