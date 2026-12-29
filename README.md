# FileSure company search

[Open the live application](https://abishek-pixel.github.io/FILESECURE-COMPANY-SEARCHES/) · [Requirements and verification](docs/review.md) · [How I used AI](docs/review.md#how-i-used-ai)

A lawyer looking up an old contract may know only a former company name. A chartered accountant may know the exact name and still find five registrations. This directory helps users find candidates and verify the right registration using its Corporate Identification Number (CIN).

The [assignment CSV](src/data/companies.csv) contains **600 fictional registrations**, 424 distinct current names and 90 records with former names. The directory is a demonstration, not a live government registry.

## Try it in a minute

1. Search for `Manthan Logistics Private Limited`. The five exact registrations appear before the related India variant.
2. Select **Telangana** and **Active**. Two companies remain. Compare their CINs and incorporation dates, then expand either row for paid-up capital and its previous name.
3. Clear the filters and enter `Everline Fods`. The result explains how the former name **Everline Foods Pvt Ltd** leads to **Quillon Agro India Private Limited**.
4. Change the search to `U91543WB1991PTC100412`. The final digit is wrong. The correct CIN ending in `411` appears separately as a suggestion.

![Two active Telangana registrations with the same name, distinct CINs and different incorporation dates](docs/desktop.png)

<details>
<summary>Mobile view · typo in a former name</summary>

<img src="docs/mobile.png" width="320" alt="Everline Fods finds Quillon Agro through Everline Foods Pvt Ltd, with the company details expanded">

</details>

## AI conversations

[Development conversation (original Markdown)](ai-chats/company-search-development.md) · [Shared ChatGPT conversation](https://chatgpt.com/share/6b335a32-bc90-83ee-949e-19851c36f463)

The export covers dataset analysis, search design, implementation, testing and deployment. Some embedded screenshot links may expire. The [desktop](docs/desktop.png) and [mobile](docs/mobile.png) screenshots are also available in this repository.

## Run locally

Use Node.js 24 and npm. No API keys, database or environment file are required.

```sh
git clone https://github.com/abishek-pixel/FILESECURE-COMPANY-SEARCHES.git
cd FILESECURE-COMPANY-SEARCHES
npm ci
npm run dev
```

Open the local URL printed by Vite. Use Ctrl+K or Cmd+K to focus the search box. Tab moves through controls. Enter or Space activates a focused row button. Escape collapses details when focus is in the row, or clears the query when focus is in the search box.

## Architecture

With a 61 KB CSV, the browser can fetch the data once and search locally. Queries and filters require no server round trips. Every visitor can download the full dataset, which is appropriate for this fictional directory.

| Choice | Why it fits |
| --- | --- |
| React and TypeScript | Keep query, filters, pagination and expanded details in sync. Typed results carry the match reason into the UI. |
| Vite and GitHub Pages | Build static assets and serve the application under the repository path. |
| Papa Parse | Parse quoted CSV fields and report structural errors. |
| Plain CSS and locally bundled Inter | Control the desktop table, phone layout and typography without a UI framework. |
| Vitest and Biome | Test search independently of React and lint source files before publishing. |

### Code map

| Path | Responsibility |
| --- | --- |
| [src/main.tsx](src/main.tsx) · [src/data](src/data) | Fetch the CSV, handle retries, validate records and build the index. |
| [src/types.ts](src/types.ts) · [src/search](src/search) | Company types, name normalization, edit distance, ranking and filters. |
| [src/App.tsx](src/App.tsx) · [src/Results.tsx](src/Results.tsx) | Search controls, result count, recovery messages, pagination, CIN copying and details. |
| [src/styles.css](src/styles.css) · [src/Icon.tsx](src/Icon.tsx) · [src/Skyline.tsx](src/Skyline.tsx) | Responsive layout, icons and header illustration. |
| [vite.config.ts](vite.config.ts) · [Pages workflow](.github/workflows/pages.yml) | Asset paths, build checks and deployment. |

## How search works

**Identity and validation.** Each row is keyed by CIN. The loader rejects duplicate CINs, invalid dates or capital, missing required values and unexpected headers. A blank former name becomes `null`. The original spelling stays visible. A separate index stores lowercase, punctuation-normalized and space-free forms of current and former names.

**Name ranking.** Each name is evaluated separately, so words from two different names cannot combine into a match. Each CIN contributes only its strongest hit. Ties sort by registered name and then CIN.

| Priority | Evidence |
| --- | --- |
| 1 | Exact current name, then exact former name, ignoring case and repeated whitespace |
| 2 | Equivalent spelling after punctuation and legal suffix normalization, then compact equality |
| 3 | Prefix of a current or former name |
| 4 | Complete words in order, reordered words, then partial words |
| 5 | Bounded spelling correction when no stronger result exists across the directory |

**Typo tolerance.** A single word may contain an insertion, deletion, substitution or adjacent swap. A four-letter word needs another matching distinctive word. Five to seven letters allow one edit, and eight or more allow two. Shorter words and legal suffixes receive no fuzzy corrections. This lets `Everline Fods` match while `Fods` alone does not.

**Company numbers.** Queries containing digits take the CIN path. Matching ignores case, spaces and hyphens. Full equality ranks above prefixes and other literal fragments of at least four characters. A 20- or 21-character query with no literal match can produce a separate one-edit suggestion. The app never silently substitutes a CIN.

**Filters.** State and status both have to match. Filtering reuses the ranked results. If filters hide a match, the user can clear them without losing the query. Clearing the query preserves the filters. Blank input browses 20 records per page.

## Test and preview

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx vite preview
```

Serve the build over HTTP so the CSV can load. For individual test names, run `npm test -- --reporter=verbose`.

**Verified on 29 December 2026** using the supplied CSV. All 74 tests in [loader tests](src/data/loadCompanies.test.ts) and [search tests](src/search/search.test.ts) passed. Lint, TypeScript and the production build passed. The suite checks every CIN, every current registration and all 90 former-name records. Browser checks are documented separately in the [verification checklist](docs/review.md).

## Deploy to GitHub Pages

1. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the source.
2. Push to `main` or run **Deploy company search to Pages** manually on `main`.
3. The workflow installs locked dependencies, lints, tests and runs the type-checked Vite build with the repository name as the base path. It uploads only `dist/` and deploys it to Pages.
4. Open the deployment URL, refresh it, and confirm 600 records load. Try the former-name example above. [View workflow runs](https://github.com/abishek-pixel/FILESECURE-COMPANY-SEARCHES/actions/workflows/pages.yml).

## Limitations and next steps

- The dataset uses English names without digits. Supporting names such as “Studio 24” would require a stricter CIN detector and broader text normalization.
- Conservative corrections can miss multi-word mistakes. Extend the test set with real failed searches before relaxing thresholds.
- A malformed record blocks the whole import to avoid silently showing an incomplete directory. A larger ingestion pipeline could validate files before publication and report all bad rows together.
- Matching scans the in-memory directory. Benchmark larger files before adding indexes or a worker. Restricted records would require server-side access controls.
