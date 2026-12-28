import { expect, it } from 'vitest'
import csv from './companies.csv?raw'
import { loadCompanies } from './loadCompanies'

const [header, first] = csv.trim().split(/\r?\n/)
it('loads 600 distinct CINs, 424 names and 510 blank former names as null', () => {
  const rows = loadCompanies(csv)
  expect(rows).toHaveLength(600)
  expect(new Set(rows.map((c) => c.company_number)).size).toBe(600)
  expect(new Set(rows.map((c) => c.name)).size).toBe(424)
  expect(rows.filter((c) => c.old_name === null)).toHaveLength(510)
  expect(rows[0].paid_up_capital_inr).toBe(14200000)
})

it.each([
  ['missing column', csv.replace('old_name,', ''), /parse error|headers/],
  ['renamed column', csv.replace('status', 'other'), /headers/],
  ['empty file body', header, /No company/],
  ['extra cell', `${header}\n${first},extra`, /parse error/],
  ['duplicate CIN', [header, first, first].join('\n'), /Duplicate CIN/],
  ['invalid CIN', csv.replace('U63241', 'X'), /Invalid CIN/],
  ['blank name', csv.replace(first.split(',')[1], ''), /Missing name/],
  ['impossible date', csv.replace('2023-07-22', '2023-02-30'), /date/],
  ['invalid capital', csv.replace('14200000', '-1'), /capital/],
] as const)('rejects %s', (_, input, reason) => {
  expect(() => loadCompanies(input)).toThrow(reason)
})

it.each(['company_number', 'state', 'incorporated', 'status', 'paid_up_capital_inr'])(
  'rejects whitespace-only %s',
  (key) => {
    const cells = first.split(',')
    cells[header.split(',').indexOf(key)] = '   '
    expect(() => loadCompanies(`${header}\n${cells.join(',')}`)).toThrow(`Missing ${key}`)
  },
)
it('keeps quoted names intact and treats whitespace-only old names as absent', () => {
  const cells = first.split(',')
  cells[1] = '"Example, India"'
  cells[2] = '   '
  expect(loadCompanies(`${header}\n${cells.join(',')}`)[0]).toMatchObject({
    name: 'Example, India',
    old_name: null,
  })
})
