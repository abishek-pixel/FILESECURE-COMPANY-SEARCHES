# FileSure company search

The responsive React directory supports live search, combined filters, expandable records, copyable CINs and pagination. Press Ctrl or Command + K to focus the search box. Use Node 22.12+ or Node 24. Run `npm ci`, then `npm test -- --reporter=verbose`, `npm run build` and `npm run dev` as needed.

## How a query works

1. The app fetches the original CSV from a Vite asset URL. Papa Parse reads quoted fields. The loader rejects malformed rows, missing required values, invalid dates, negative or nonintegral capital and duplicate CINs. Blank former names become null.
2. Build the index once. Each company keeps its display fields and separate lowercase, normalized, compact and tokenized versions of each name.
3. Call `search(index, query, { state, status })`. Both filters are optional and combine with AND. The response has ranked results, separate CIN suggestions and an optional input issue. The matched text is available as `hit.company[hit.field]`.
4. Exact current and former names lead. Normalized and compact equality precede prefixes, ordered words, reordered words and fragments. Each row contributes only its best match. Ties use name and CIN.
5. Only use fuzzy hits if no stronger name result remains. A single word may have a typo. Four letters require another exact distinctive word, five to seven allow one edit, and eight or more allow two. Adjacent swaps count once. Legal suffixes cannot anchor corrections. Internal fragments require four letters.
6. Any digit selects CIN lookup because this dataset has no digits in names. Literal fragments require at least four characters. Only 20 or 21 characters with no literal match can yield one-edit suggestions. An exact CIN excluded by filters never triggers a correction.

## Boundaries

Queries over 100 characters are rejected before processing. Blank input browses all filtered records. The search assumes English names and the supplied CIN format. Revisit digit routing and Unicode normalization before using other datasets. The browser receives all records. No server, credentials or deployment are required.

The CSV and engine tests use the full dataset. Invalid CSV tests deliberately mutate copies in memory. Test names describe expected behavior. The search modules have no React or DOM dependencies.

## Recovery checks

Vite serves the CSV as a same-origin asset. Run the production build through a web server (e.g. `npx vite preview`). The separate offline HTML preview embeds this asset. Loading times out after 10 seconds. A failed download or invalid row stops the whole import and offers a retry.

- Search Everline Foods with Delhi selected. Clearing filters from the recovery message should retain the query and reveal Quillon Agro.
- Search zzzzzz with Delhi selected. The message should offer spelling advice, without claiming a hidden company.
- Select Active and Telangana. Removing Telangana preserves Active. Clearing the search then shows 339 records.
- Block the CSV request or supply an invalid date in a test response. Expect an alert and no table. Restore the original response and retry.

## Pre-deployment checks

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Publish the contents of `dist/` as a unit, including the CSV and fonts. Vite uses relative URLs so the site can be served at the domain root or under a repository path ending in a slash. Use HTTP for the built site.

The React view memoizes name matching by query. State and status changes reuse those matches. A second pass using bounded edit distance runs only if no strong matches exist anywhere in the directory. This trades a second scan on misses for less work on routine searches.

## GitHub Pages

Select GitHub Actions in Settings → Pages. Push to main or run the Pages workflow manually. CI installs locked packages, lints, runs tests, type-checks and builds. The build command overrides the local relative base with the repository path. Only dist is uploaded to Pages. No personal access token is required by the workflow.
