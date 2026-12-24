export type Track = {
  id: string
  y: number | null
  s: 'taraweeh' | 'prayers' | 'quran' | 'miscellanies'
  c: string
  b: string
  t: string
  d: number
  a: string
  p: string
  sn: number[]
  z?: number
}

export const SEC_LABEL: Record<string, string> = {
  taraweeh: 'تراويح',
  prayers: 'فروض',
  quran: 'مصحف',
  miscellanies: 'منوّعة',
}
