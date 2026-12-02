import { createClient } from '@supabase/supabase-js'

const url = 'https://mbobihvlelcdrbxeuvvq.supabase.co'
const key = 'sb_publishable_71WBDppRPk5zTf6q_E0m0g_QUSv-cVe'

export const supabase = createClient(url, key)

export function dishImageUrl(path) {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return supabase.storage.from('dish-images').getPublicUrl(path).data.publicUrl
}

export function formatPrice(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return ''
  const text = Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')
  return `₺${text}`
}
