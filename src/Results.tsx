import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Hit } from './search/search'
import Icon from './Icon'

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})
const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function highlight(text: string, query: string) {
  const start = text.toLowerCase().indexOf(query.trim().toLowerCase())
  const end = start + query.trim().length
  if (start < 0 || start === end) return text
  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  )
}

function Copy({ cin }: { cin: string }) {
  const [message, notify] = useState('')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(cin)
      notify('Copied')
    } catch {
      const previous = document.activeElement
      const area = document.createElement('textarea')
      area.value = cin
      area.style.position = 'fixed'
      document.body.appendChild(area)
      area.select()
      try {
        notify(document.execCommand('copy') ? 'Copied' : 'Select CIN to copy')
      } catch {
        notify('Select CIN to copy')
      }
      area.remove()
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => notify(''), 2000)
  }
  return (
    <button
      type="button"
      className="copy"
      aria-label={`Copy CIN ${cin}`}
      title="Copy CIN"
      onClick={copy}
    >
      <Icon name={message === 'Copied' ? 'check' : 'copy'} size={15} />
      <span role="status">{message}</span>
    </button>
  )
}

export default function Results({
  hits,
  query,
  open,
  setOpen,
}: {
  hits: Hit[]
  query: string
  open: string
  setOpen: (id: string) => void
}) {
  const details = useRef<HTMLTableRowElement>(null)
  useLayoutEffect(() => {
    if (open) details.current?.scrollIntoView({ block: 'nearest' })
  }, [open])

  return (
    <table aria-label="Company search results">
      <thead>
        <tr>
          <th>Company name</th>
          <th>State</th>
          <th>Status</th>
          <th>Incorporated</th>
          <th>
            <span className="sr-only">Details</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {hits.map(({ company: c, kind, field }) => {
          const id = c.company_number
          const expanded = open === id
          const former = field === 'old_name'
          const toggle = () => setOpen(expanded ? '' : id)
          return (
            <Fragment key={id}>
              <tr
                className={`record${expanded ? ' selected' : ''}`}
                onClick={(e) => {
                  if (
                    !(e.target as Element).closest('button,.cin') &&
                    !window.getSelection()?.toString()
                  )
                    toggle()
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOpen('')
                }}
              >
                <td>
                  <div className="company">
                    <span className="tile">
                      <Icon name="building" size={21} />
                    </span>
                    <div>
                      <button
                        type="button"
                        className="name"
                        aria-label={`${c.name}, CIN ${id}`}
                        aria-controls={expanded ? 'company-details' : undefined}
                        aria-expanded={expanded}
                        onClick={toggle}
                      >
                        {highlight(c.name, query)}
                      </button>
                      <div className="cin">
                        <code>{highlight(id, query)}</code>
                        <Copy cin={id} />
                      </div>
                      {former && c.old_name && (
                        <div className="reason">
                          Matched {kind === 'fuzzy' ? 'similar ' : ''}previous name ·{' '}
                          {highlight(c.old_name, query)}
                        </div>
                      )}
                      {!former && kind === 'fuzzy' && (
                        <div className="reason">Similar company name</div>
                      )}
                    </div>
                  </div>
                </td>
                <td>{c.state}</td>
                <td>
                  <span className="badge" data-status={c.status}>
                    {c.status}
                  </span>
                </td>
                <td>
                  <span className="mobile">Incorporated </span>
                  {date.format(new Date(c.incorporated))}
                </td>
                <td>
                  <button
                    type="button"
                    className="expand"
                    aria-label={`${expanded ? 'Hide' : 'View'} details for ${id}`}
                    aria-controls={expanded ? 'company-details' : undefined}
                    aria-expanded={expanded}
                    onClick={toggle}
                  >
                    <Icon name="next" size={16} />
                  </button>
                </td>
              </tr>
              {expanded && (
                <tr id="company-details" className="details" ref={details}>
                  <td colSpan={5}>
                    <dl>
                      <div>
                        <dt>Paid-up capital</dt>
                        <dd>{money.format(c.paid_up_capital_inr)}</dd>
                      </div>
                      <div>
                        <dt>Previous name</dt>
                        <dd>{c.old_name || 'None listed'}</dd>
                      </div>
                    </dl>
                  </td>
                </tr>
              )}
            </Fragment>
          )
        })}
      </tbody>
    </table>
  )
}
