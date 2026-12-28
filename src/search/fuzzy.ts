// Optimal string alignment distance. An adjacent letter swap costs one edit.
// Return limit + 1 for candidates outside the allowed distance.
export function distance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  let older: number[] = []
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        previous[j] + 1,
        row[j - 1] + 1,
        previous[j - 1] + Number(a[i - 1] !== b[j - 1]),
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], older[j - 2] + 1)
    }
    if (Math.min(...row) > limit) return limit + 1
    older = previous
    previous = row
  }
  return Math.min(previous[b.length], limit + 1)
}

export function editLimit(word: string, anchored: boolean) {
  if (word.length < 4 || (word.length === 4 && !anchored)) return 0
  return word.length >= 8 ? 2 : 1
}
