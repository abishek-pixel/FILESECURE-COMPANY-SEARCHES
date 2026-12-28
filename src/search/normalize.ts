export function prepareName(value: string) {
  const raw = value.trim().toLowerCase().replace(/\s+/g, ' ')
  const text = raw
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\b(?:pvt|private)(?:ltd|limited)\b/g, 'private limited')
    .replace(/\bpvt\b/g, 'private')
    .replace(/\bltd\b/g, 'limited')
  return { raw, text, compact: text.replaceAll(' ', ''), words: text.split(' ') }
}

export type PreparedName = ReturnType<typeof prepareName>

export function isSuffix(word: string) {
  return word === 'private' || word === 'limited'
}
