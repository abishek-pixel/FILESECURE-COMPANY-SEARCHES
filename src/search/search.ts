import type { Company, Filters } from '../types'
import { prepareName, isSuffix, type PreparedName } from './normalize'
import { distance, editLimit } from './fuzzy'

export function buildIndex(companies: Company[]) {
  return companies.map((company) => ({
    company,
    current: prepareName(company.name),
    former: company.old_name ? prepareName(company.old_name) : null,
  }))
}

type Index = ReturnType<typeof buildIndex>
type Match =
  | 'browse'
  | 'cin'
  | 'cin-prefix'
  | 'cin-fragment'
  | 'exact'
  | 'normalized'
  | 'compact'
  | 'prefix'
  | 'tokens'
  | 'reordered'
  | 'partial'
  | 'fuzzy'

export interface Hit {
  company: Company
  field: 'name' | 'old_name' | 'company_number'
  kind: Match
  score: number
}

export interface SearchResponse {
  results: Hit[]
  suggestions: Company[]
  issue?: 'too-long' | 'too-short' | 'invalid' | 'generic'
}

function compare(a: Company, b: Company) {
  return a.name.localeCompare(b.name, 'en') || a.company_number.localeCompare(b.company_number)
}

function matchName(query: PreparedName, name: PreparedName, former: boolean, allowFuzzy: boolean) {
  const hit = (kind: Match, score: number) => ({ kind, score })
  if (query.raw === name.raw) return hit('exact', former ? 925 : 950)
  if (query.text === name.text) return hit('normalized', former ? 875 : 900)
  if (query.compact === name.compact) return hit('compact', former ? 845 : 850)
  if (name.compact.startsWith(query.compact)) return hit('prefix', former ? 775 : 800)
  if (query.compact.length <= 2 || query.words.length > name.words.length) return

  // Reserve exact words first so partial tokens can't consume the same word twice.
  const remaining = [...name.words]
  const unmatched: string[] = []
  let anchored = false
  for (const word of query.words) {
    const index = remaining.indexOf(word)
    if (index < 0) unmatched.push(word)
    else {
      remaining.splice(index, 1)
      if (!isSuffix(word) && word.length >= 3) anchored = true
    }
  }
  const penalty = former ? 5 : 0
  if (!unmatched.length) {
    const ordered = name.words.filter((word) => query.words.includes(word)).join(' ') === query.text
    return ordered ? hit('tokens', 750 - penalty) : hit('reordered', 725 - penalty)
  }

  let edits = 0
  for (const word of unmatched) {
    if (isSuffix(word) || word.length < 3) return
    const prefix = remaining.findIndex(
      (candidate) => !isSuffix(candidate) && candidate.startsWith(word),
    )
    // Require at least four letters for matches inside a word.
    const partial =
      prefix >= 0
        ? prefix
        : remaining.findIndex(
            (candidate) => word.length >= 4 && !isSuffix(candidate) && candidate.includes(word),
          )
    if (partial >= 0) {
      remaining.splice(partial, 1)
      continue
    }
    // Allow one misspelled word per query, never a legal suffix.
    if (!allowFuzzy) return
    const limit = editLimit(word, anchored)
    if (!limit || edits) return
    let best = limit + 1
    let position = -1
    remaining.forEach((candidate, i) => {
      if (isSuffix(candidate)) return
      const cost = distance(word, candidate, limit)
      if (cost < best) {
        best = cost
        position = i
      }
    })
    if (position === -1) return
    edits = best
    remaining.splice(position, 1)
  }
  return edits ? hit('fuzzy', 670 - 20 * edits - penalty) : hit('partial', 700 - penalty)
}

function searchNumber(rows: Index, raw: string): SearchResponse {
  const response: SearchResponse = { results: [], suggestions: [] }
  const cin = raw.toUpperCase().replace(/[\s-]/g, '')
  if (!/^[A-Z0-9]{1,21}$/.test(cin)) return { ...response, issue: 'invalid' }
  if (cin.length < 4) return { ...response, issue: 'too-short' }
  for (const { company } of rows) {
    const number = company.company_number
    if (!number.includes(cin)) continue
    const kind = number === cin ? 'cin' : number.startsWith(cin) ? 'cin-prefix' : 'cin-fragment'
    response.results.push({
      company,
      field: 'company_number',
      kind,
      score: kind === 'cin' ? 1000 : kind === 'cin-prefix' ? 850 : 800,
    })
  }
  if (!response.results.length && cin.length >= 20) {
    response.suggestions = rows
      .map((row) => row.company)
      .filter((company) => distance(cin, company.company_number, 1) === 1)
      .sort(compare)
  }
  return response
}

export function matchDirectory(index: Index, input: string): SearchResponse {
  if (!input.trim()) input = ''
  const empty: SearchResponse = { results: [], suggestions: [] }
  if (input.length > 100) return { ...empty, issue: 'too-long' }
  const query = prepareName(input)
  const sortHits = (a: Hit, b: Hit) => b.score - a.score || compare(a.company, b.company)
  if (!query.raw) {
    const results = index.map<Hit>(({ company }) => ({
      company,
      field: 'name',
      kind: 'browse',
      score: 0,
    }))
    return { ...empty, results: results.sort(sortHits) }
  }
  // This dataset has no digits in names. Never guess a name for a numeric query.
  if (/\d/.test(input)) {
    const response = searchNumber(index, input)
    response.results.sort(sortHits)
    return response
  }
  if (!query.text) return { ...empty, issue: 'invalid' }
  if (query.compact.length < 2) return { ...empty, issue: 'too-short' }
  if (query.words.every(isSuffix)) return { ...empty, issue: 'generic' }

  // Calculate edit distances only if no registration has a strong match.
  for (const allowFuzzy of [false, true]) {
    const results: Hit[] = []
    for (const row of index) {
      const current = matchName(query, row.current, false, allowFuzzy)
      const former = row.former && matchName(query, row.former, true, allowFuzzy)
      if (former && (!current || former.score > current.score))
        results.push({ company: row.company, field: 'old_name', ...former })
      else if (current) results.push({ company: row.company, field: 'name', ...current })
    }
    if (results.length) return { ...empty, results: results.sort(sortHits) }
  }
  return empty
}

// Establish relevance across the whole directory before restricting visibility.
// A filtered-out exact match must never activate weaker fuzzy alternatives.
export function filterMatches(all: SearchResponse, filters: Filters) {
  const allowed = (company: Company) =>
    (!filters.state || company.state === filters.state) &&
    (!filters.status || company.status === filters.status)
  const results = all.results.filter((hit) => allowed(hit.company))
  const suggestions = all.suggestions.filter(allowed)
  return {
    response: { ...all, results, suggestions },
    hidden: all.results.length - results.length,
    hiddenSuggestions: all.suggestions.length - suggestions.length,
  }
}

export function searchDirectory(index: Index, input: string, filters: Filters = {}) {
  return filterMatches(matchDirectory(index, input), filters)
}

export function search(index: Index, input: string, filters: Filters = {}): SearchResponse {
  return searchDirectory(index, input, filters).response
}
