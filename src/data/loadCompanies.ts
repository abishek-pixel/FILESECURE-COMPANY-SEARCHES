import Papa from 'papaparse'
import type { Company } from '../types'

const fields = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const

function validDate(value: string) {
  const time = Date.parse(value)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
}

export function loadCompanies(csv: string): Company[] {
  const { data, errors, meta } = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
  })
  if (errors.length) throw new Error(`CSV parse error: ${errors[0].message}`)
  const headers = meta.fields ?? []
  if (headers.length !== fields.length || fields.some((key) => !headers.includes(key)))
    throw new Error('Unexpected CSV headers')
  if (!data.length) throw new Error('No company records')

  const seen = new Set<string>()
  return data.map((row, i) => {
    const invalid = (reason: string) => new Error(`Record ${i + 1}: ${reason}`)
    for (const key of fields) {
      if (key !== 'old_name' && !row[key].trim()) throw invalid(`Missing ${key}`)
    }
    const { company_number, name, old_name, state, incorporated, status } = row
    if (!/^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(company_number)) throw invalid('Invalid CIN')
    if (seen.has(company_number)) throw invalid('Duplicate CIN')
    seen.add(company_number)
    if (!validDate(incorporated)) throw invalid('Invalid incorporation date')
    const capital = Number(row.paid_up_capital_inr)
    if (!/^\d+$/.test(row.paid_up_capital_inr) || !Number.isSafeInteger(capital))
      throw invalid('Invalid capital')

    return {
      company_number,
      name,
      old_name: old_name.trim() ? old_name : null,
      state,
      incorporated,
      status,
      paid_up_capital_inr: capital,
    }
  })
}
