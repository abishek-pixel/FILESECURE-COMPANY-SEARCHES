import { useEffect, useMemo, useRef, useState } from 'react'
import { type buildIndex, matchDirectory, filterMatches } from './search/search'
import Icon from './Icon'
import Results from './Results'
import Skyline from './Skyline'

const guidance = {
  'too-long': 'Use 100 characters or fewer.',
  'too-short': 'Enter at least two letters or four characters of a CIN.',
  invalid: 'Enter a company name or a valid company number.',
  generic: 'Add a distinctive word from the company name.',
}
const size = 20

export default function App({ index }: { index: ReturnType<typeof buildIndex> }) {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({ state: '', status: '' })
  const [open, setOpen] = useState('')
  const [page, setPage] = useState(1)
  const input = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const filtered = Boolean(filters.state || filters.status)
  const options = useMemo(() => {
    const values = (key: 'state' | 'status') =>
      [...new Set(index.map((row) => row.company[key]))].sort()
    return { state: values('state'), status: values('status') }
  }, [index])
  const matches = useMemo(() => matchDirectory(index, query), [index, query])
  const { response, hidden, hiddenSuggestions } = useMemo(
    () => filterMatches(matches, filters),
    [matches, filters],
  )
  const { results, issue, suggestions } = response
  const hasQuery = Boolean(query.trim())
  const total = results.length
  const pages = Math.ceil(total / size)
  const start = (page - 1) * size
  const examples = useMemo(() => {
    const sample = index[1] ?? index[0]
    return [
      ...new Set([
        sample.company.name.split(' ').slice(0, 2).join(' '),
        index
          .find((row) => row.former)
          ?.company.old_name?.split(' ')
          .slice(0, 2)
          .join(' '),
        sample.company.company_number.slice(-6),
      ]),
    ]
  }, [index])
  function change(value: string) {
    setOpen('')
    setPage(1)
    setQuery(value)
  }
  function choose(value: string) {
    change(value)
    input.current?.focus()
  }
  function reset() {
    setFilters({ state: '', status: '' })
    input.current?.focus()
    setOpen('')
    setPage(1)
  }
  function navigate(n: number) {
    setOpen('')
    setPage(n)
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
  }
  useEffect(() => {
    function focus(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        input.current?.focus()
        input.current?.select()
      }
    }
    window.addEventListener('keydown', focus)
    return () => window.removeEventListener('keydown', focus)
  }, [])
  return (
    <>
      <header>
        <div className="wrap bar">
          <div className="brand">
            <svg width="32" height="36" viewBox="0 0 32 36" aria-hidden="true">
              <path fill="#185ce0" d="M1 5Q1 1 5 1H20L31 12V31Q31 35 27 35H5Q1 35 1 31Z" />
              <path fill="#8cbaff" d="M20 1v8q0 3 3 3h8" />
              <path stroke="white" strokeWidth="3" d="M9 11h7M9 18h14M9 25h9" />
            </svg>
            File<span>Sure</span>
          </div>
          <span className="product">Company directory</span>
          <span className="country">
            <svg width="23" height="16" viewBox="0 0 24 16" aria-hidden="true">
              <path fill="#f79436" d="M0 0h24v5.33H0z" />
              <path fill="#138647" d="M0 10.67h24V16H0z" />
              <circle cx="12" cy="8" r="2" stroke="#24388b" fill="none" />
              <circle cx="12" cy="8" r=".75" fill="#24388b" />
            </svg>
            India
          </span>
        </div>
      </header>
      <main>
        <section className="hero">
          <Skyline />
          <div className="wrap">
            <h1>Find a company</h1>
            <search>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  heading.current?.focus()
                }}
              >
                <Icon name="search" size={23} />
                <input
                  ref={input}
                  aria-invalid={!!issue}
                  aria-describedby={total ? undefined : 'guidance'}
                  aria-label="Search by company name, previous name or CIN"
                  placeholder="Company name, previous name or CIN"
                  value={query}
                  onChange={(e) => change(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') change('')
                  }}
                />
                {query && (
                  <button type="button" aria-label="Clear search" onClick={() => choose('')}>
                    <Icon name="close" />
                  </button>
                )}
                <button type="submit" className="primary">
                  Search
                </button>
              </form>
            </search>
            <div className="examples">
              Try{' '}
              {examples.map(
                (value) =>
                  value && (
                    <button type="button" key={value} onClick={() => choose(value)}>
                      {value}
                    </button>
                  ),
              )}
            </div>
          </div>
        </section>
        <section className="wrap directory">
          <div className="toolbar">
            <h2 ref={heading} tabIndex={-1} aria-live="polite">
              {total} {total === 1 ? 'company' : 'companies'}
              {hasQuery || filtered ? ' found' : ''}
            </h2>
            {filtered && (
              <button type="button" className="reset" onClick={reset}>
                Clear filters
              </button>
            )}
            <div className="filters">
              {(['state', 'status'] as const).map((key) => (
                <label key={key}>
                  <Icon name={key === 'state' ? 'pin' : 'status'} />
                  <select
                    aria-label={`Filter by ${key}`}
                    value={filters[key]}
                    onChange={(e) => {
                      setOpen('')
                      setPage(1)
                      setFilters({ ...filters, [key]: e.target.value })
                    }}
                  >
                    <option value="">All {key === 'state' ? 'states' : 'statuses'}</option>
                    {options[key].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                  <Icon name="down" size={16} />
                </label>
              ))}
            </div>
          </div>
          {total > 0 && hasQuery && hidden > 0 && (
            <p className="notice">
              {hidden} more {hidden === 1 ? 'match is' : 'matches are'} hidden by filters.{' '}
              <button type="button" onClick={reset}>
                Show all matches
              </button>
            </p>
          )}
          {total ? (
            <Results
              open={open}
              setOpen={setOpen}
              hits={results.slice(start, start + size)}
              query={hasQuery ? query : ''}
            />
          ) : (
            <div className="empty" id="guidance" role="status">
              <Icon name="search" size={30} />
              {issue ? (
                <>
                  <h3>Check your search</h3>
                  {guidance[issue]}
                </>
              ) : hidden ? (
                <>
                  <h3>
                    {hasQuery ? 'Matches hidden by filters' : 'No companies match these filters'}
                  </h3>
                  {hasQuery && (
                    <p>
                      {hidden} {hidden === 1 ? 'company matches' : 'companies match'} your search
                      outside the selected filters.
                    </p>
                  )}
                  <button type="button" onClick={reset}>
                    {hasQuery ? 'Clear filters and keep search' : 'Clear all filters'}
                  </button>
                </>
              ) : suggestions.length || hiddenSuggestions ? (
                <>
                  <h3>No exact CIN match</h3>
                  {suggestions.length ? (
                    <>
                      Verify the full CIN before choosing a possible match.
                      {suggestions.map((c) => (
                        <button
                          type="button"
                          key={c.company_number}
                          onClick={() => choose(c.company_number)}
                        >
                          {c.name} · {c.company_number}
                        </button>
                      ))}
                    </>
                  ) : (
                    <>
                      A possible CIN correction is hidden by filters.
                      <button type="button" onClick={reset}>
                        Clear filters and keep search
                      </button>
                    </>
                  )}
                </>
              ) : (
                <>
                  <h3>No companies found</h3>
                  {/\d/.test(query)
                    ? 'Check the CIN for mistyped characters or try the company name.'
                    : 'Check the spelling, remove legal suffixes such as Pvt Ltd, or try the company number (CIN).'}
                  <button type="button" onClick={() => choose('')}>
                    Clear search
                  </button>
                </>
              )}
            </div>
          )}
          {pages > 1 && (
            <nav aria-label="Result pages">
              <span>
                {start + 1}–{Math.min(start + size, total)} of {total}
              </span>
              <button type="button" disabled={page === 1} onClick={() => navigate(page - 1)}>
                Previous
              </button>
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
                .map((n, i, list) => (
                  <span className="number" key={n}>
                    {n - list[i - 1] > 1 ? '… ' : ''}
                    <button
                      type="button"
                      aria-current={n === page ? 'page' : undefined}
                      onClick={() => navigate(n)}
                    >
                      {n}
                    </button>
                  </span>
                ))}
              <button type="button" disabled={page === pages} onClick={() => navigate(page + 1)}>
                Next
              </button>
            </nav>
          )}
          <footer>Sample directory · Fictional company records</footer>
        </section>
      </main>
    </>
  )
}
