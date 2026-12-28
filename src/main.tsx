import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './styles.css'
import csvUrl from './data/companies.csv?url'
import { loadCompanies } from './data/loadCompanies'
import { buildIndex } from './search/search'
import App from './App'

const container = document.getElementById('root')
if (!container) throw new Error('Missing app container')
const root = createRoot(container)

async function start() {
  root.render(
    <p className="empty" role="status">
      Loading company directory…
    </p>,
  )
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)
  let downloaded = false
  try {
    const response = await fetch(csvUrl, { signal: controller.signal, cache: 'no-cache' })
    if (!response.ok) throw new Error('Directory unavailable')
    const csv = await response.text()
    downloaded = true
    const index = buildIndex(loadCompanies(csv))
    root.render(<App index={index} />)
  } catch (error) {
    const reason =
      downloaded && error instanceof Error
        ? `The company file failed validation. ${error.message}. Ask the directory owner to correct the file.`
        : 'Check your connection and try again. If the issue continues, contact the directory owner.'
    root.render(
      <main className="wrap directory-error">
        <div className="empty" role="alert">
          <h1>Company directory unavailable</h1>
          <p>{reason}</p>
          <button type="button" onClick={start}>
            Retry loading directory
          </button>
        </div>
      </main>,
    )
  } finally {
    clearTimeout(timeout)
  }
}
void start()
