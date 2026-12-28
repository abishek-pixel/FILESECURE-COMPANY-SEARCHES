export interface Company {
  company_number: string
  name: string
  old_name: string | null
  state: string
  incorporated: string
  status: string
  paid_up_capital_inr: number
}

export type Filters = Partial<Pick<Company, 'state' | 'status'>>
