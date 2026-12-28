import { describe, expect, it } from 'vitest'
import csv from '../data/companies.csv?raw'
import { loadCompanies } from '../data/loadCompanies'
import { buildIndex, search, searchDirectory } from './search'

const rows = loadCompanies(csv)
const index = buildIndex(rows)
const find = (query: string) => search(index, query).results
const names = (query: string) => find(query).map((hit) => hit.company.name)
const bluepeak = [
  'Bluepeak Infra India Limited',
  'Bluepeak Infra India Private Limited',
  'Bluepeak Infra Private Limited',
]
const cin = 'U26441RJ1988PLC100137'
const manthan = 'Manthan Logistics Private Limited'

describe('registered names', () => {
  it('retrieves every registration by its unchanged current name as exact', () => {
    for (const c of rows)
      expect(
        find(c.name).some((h) => h.kind === 'exact' && h.field === 'name' && h.company === c),
        c.name,
      ).toBe(true)
  }, 15000)
  it('ranks the exact registered name above longer variants', () => {
    expect(names(bluepeak[0])).toEqual(bluepeak.slice(0, 2))
  })
  it('keeps five exact Manthan registrations first with five distinct CINs', () => {
    const hits = find(manthan)
    expect(hits.filter((h) => h.kind === 'exact')).toHaveLength(5)
    expect(new Set(hits.slice(0, 5).map((h) => h.company.company_number)).size).toBe(5)
    expect(hits.slice(0, 5).every((h) => h.company.name === manthan)).toBe(true)
  })
  it('ranks literal punctuation first while preserving both display names', () => {
    expect(names('Jaldhara Infra India Private Limited')).toEqual([
      'Jaldhara Infra India Private Limited',
      'Jaldhara Infra (India) Private Limited',
    ])
  })
  it('expands Pvt. Ltd. and returns all five normalized matches', () => {
    expect(find('Manthan Logistics Pvt. Ltd.').filter((h) => h.kind === 'normalized')).toHaveLength(
      5,
    )
  })
  it('ranks compact full names as compact matches', () => {
    expect(find('BluepeakInfraIndiaLimited')[0].kind).toBe('compact')
  })
  it.each([
    'Bluepeak Infra',
    '  BLUEPEAK   infra ',
    'Blue Peak Infra',
    'BluepeakInfra',
    'Infra Bluepeak',
    'Bluepeak-Infra',
    'Bluepeak Inf',
    'Bluepaek Infra',
    'Bluepek Infra',
    'Bluepeeak Infra',
    'Bluepeck Infra',
  ])('%s returns only the three Bluepeak Infra companies', (query) => {
    expect(names(query)).toEqual(bluepeak)
  })
  it('matches an internal word prefix without fuzzy expansion', () => {
    const hits = find('Logis')
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.every((h) => h.company[h.field]?.includes('Logistics'))).toBe(true)
  })
  it('uses each CIN once even for broad searches', () => {
    const results = find('Healthcare')
    expect(new Set(results.map((h) => h.company.company_number)).size).toBe(results.length)
  })
})

describe('former names', () => {
  it('retrieves all 90 historical registrations via exact former names', () => {
    const history = rows.filter((c) => c.old_name)
    expect(history).toHaveLength(90)
    for (const c of history)
      expect(
        find(c.old_name ?? '').some(
          (h) => h.company === c && h.field === 'old_name' && h.kind === 'exact',
        ),
      ).toBe(true)
  })
  it.each([
    ['Everline Foods', 'prefix'],
    ['Everline Fods', 'fuzzy'],
    ['Everline Foods Pvt Ltd', 'exact'],
    ['Everline Foods Private Limited', 'normalized'],
  ])('%s finds only Quillon Agro via a %s former-name match', (query, kind) => {
    const hits = find(query)
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({
      kind,
      field: 'old_name',
      company: {
        name: 'Quillon Agro India Private Limited',
        old_name: 'Everline Foods Pvt Ltd',
      },
    })
  })
  it('ranks two current exact, two former exact, then the India variant', () => {
    const hits = find('Indrayani Healthcare Private Limited')
    expect(hits.map((h) => h.field)).toEqual(['name', 'name', 'old_name', 'old_name', 'name'])
    expect(hits.map((h) => h.kind)).toEqual(['exact', 'exact', 'exact', 'exact', 'tokens'])
  })
})

describe('company numbers', () => {
  it('each of 600 CINs retrieves its single original record and no suggestion', () => {
    for (const c of rows) {
      const response = search(index, c.company_number)
      expect(response.results.map((h) => h.company)).toEqual([c])
      expect(response.suggestions).toEqual([])
    }
  })
  it.each([
    [cin.toLowerCase(), 'cin'],
    ['U26441 RJ1988-PLC100137', 'cin'],
    ['U26441RJ', 'cin-prefix'],
    ['1988PLC100137', 'cin-fragment'],
    ['100137', 'cin-fragment'],
  ])('%s retrieves only the Rajasthan registration as %s', (query, kind) => {
    const hits = find(query)
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ kind, company: { company_number: cin } })
  })
  it('one wrong digit gives a suggestion only', () => {
    const response = search(index, 'U26441RJ1988PLC100138')
    expect(response.results).toEqual([])
    expect(response.suggestions.map((c) => c.company_number)).toEqual([cin])
  })
  it('never corrects a mistyped numeric fragment', () => {
    expect(search(index, '100138')).toEqual({ results: [], suggestions: [] })
  })
  it('never suggests alternatives when filters exclude an exact CIN', () => {
    expect(search(index, cin, { state: 'Delhi' })).toEqual({ results: [], suggestions: [] })
  })
})

describe('filters and safe input', () => {
  it('combines both filters and preserves two active Telangana records', () => {
    const hits = search(index, 'Manthan Logistics', {
      state: 'Telangana',
      status: 'Active',
    }).results
    expect(hits.map((h) => h.company.company_number)).toEqual([
      'U16488TG1997PTC100685',
      'U98736TG2000PTC157129',
    ])
  })
  it('empty or whitespace browses 600 records, respecting filters', () => {
    expect(find('')).toHaveLength(600)
    expect(find('   ')).toHaveLength(600)
    expect(search(index, '', { status: 'Active' }).results).toHaveLength(339)
  })
  it('two letters allow only literal name prefixes', () => {
    const hits = find('bl')
    expect(hits).toHaveLength(25)
    expect(hits.every((h) => h.kind === 'prefix')).toBe(true)
  })
  it.each([
    ['a', 'too-short'],
    ['100', 'too-short'],
    ['!!!', 'invalid'],
    ['Pvt Ltd', 'generic'],
    ['private limited', 'generic'],
  ])('%s yields no results and reports %s', (query, issue) => {
    expect(search(index, query)).toEqual({ issue, results: [], suggestions: [] })
  })
  it('rejects 10,000 characters without truncating to a real query', () => {
    expect(search(index, 'x'.repeat(10000))).toEqual({
      issue: 'too-long',
      results: [],
      suggestions: [],
    })
  })
  it.each(['xyzabcunknown', 'aaaaaaaaaaaa', 'Bluepeak xyzabc', 'Quillon Everline', 'Fods', 'blx'])(
    '%s returns no weak or cross-field matches',
    (query) => expect(find(query)).toEqual([]),
  )
})

describe('boundary cases', () => {
  it('matches a distinctive internal fragment without matching generic suffixes', () => {
    expect(names('uepeak Infra')).toEqual(bluepeak)
    expect(find('ivate')).toEqual([])
  })
  it('allows two edits on an eight-letter word with an exact second word', () => {
    expect(names('Bluxpeax Infra')).toEqual(bluepeak)
  })
  it('rejects a third edit and more than one misspelled word', () => {
    expect(find('Bluxpaxx Infra')).toEqual([])
    expect(find('Bluepaek Infro')).toEqual([])
  })
  it('a four-letter typo requires a distinctive anchor, not a legal suffix', () => {
    expect(find('Fods Ltd')).toEqual([])
  })
  it('accepts 100 input characters, rejects 101', () => {
    expect(names('Bluepeak Infra'.padEnd(100))).toEqual(bluepeak)
    expect(search(index, 'Bluepeak Infra'.padEnd(101)).issue).toBe('too-long')
  })
})

describe('recovery guidance', () => {
  it('distinguishes a hidden former name from a miss across the directory', () => {
    const filters = { state: 'Delhi' }
    expect(searchDirectory(index, 'Everline Foods', filters).hidden).toBe(1)
    expect(searchDirectory(index, 'zzzzzz', filters).hidden).toBe(0)
  })
  it('counts an excluded exact CIN separately from a hidden correction', () => {
    const filters = { state: 'Delhi' }
    expect(searchDirectory(index, cin, filters)).toMatchObject({ hidden: 1, hiddenSuggestions: 0 })
    expect(searchDirectory(index, 'U26441RJ1988PLC100138', filters)).toMatchObject({
      hidden: 0,
      hiddenSuggestions: 1,
    })
  })
  it('treats whitespace of any length as browsing and keeps the status', () => {
    expect(search(index, ' '.repeat(1000), { status: 'Active' }).results).toHaveLength(339)
  })
})

it('joined legal abbreviations rank the same five registrations first', () => {
  expect(find('Manthan Logistics PvtLtd')).toEqual(find('Manthan Logistics Pvt Ltd'))
  expect(
    find('Manthan Logistics PvtLtd')
      .slice(0, 5)
      .every((hit) => hit.kind === 'normalized'),
  ).toBe(true)
})
