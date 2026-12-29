# Submission review

[Live search](https://abishek-pixel.github.io/FILESECURE-COMPANY-SEARCHES/) · [Project guide](../README.md) · [Successful deployment](https://github.com/abishek-pixel/FILESECURE-COMPANY-SEARCHES/actions/runs/52345119390)

## Requirements and evidence

The checklist covers the product requirements recovered from the assignment. The table distinguishes repeatable automated tests from browser checks performed during development.

| Requirement | Implementation | Verification |
| --- | --- | --- |
| Use the supplied data | Load and validate all seven columns. Keep duplicate names separate by CIN. | Compared the deployed CSV with the original byte for byte. Found 600 unique CINs and 424 current names. |
| Search current names | Rank exact names, prefixes and partial words. | Automated tests retrieve every registration by its current name. In the live browser, `Manthan Logistics` returned seven. |
| Search former names | Display the current company with its matched previous name. | Automated coverage of all 90 former names. `Everline Foods` returned Quillon Agro India Private Limited in the live browser. |
| Search company numbers | Support full and partial CINs. Separate possible corrections. | Tested all 600 full CINs. Fragment `100137` found Bluepeak Infra India Limited. Changing the final digit of Quillon’s CIN to 2 gave no exact result. |
| Handle spelling mistakes | Use word-level edit limits and require meaningful word coverage. | `Manthan Logistcs` returned seven relevant registrations. `Everline Fods` returned one former-name match. |
| Distinguish similar companies | Show CIN, state, status and incorporation date. Expand a row for capital and former name. | Five exact Manthan registrations precede the India variant. [Desktop comparison](desktop.png). |
| Filter by state and status | Apply both constraints to the ranked set. | With Telangana and Active selected, Manthan Logistics returned two CINs ending in 100685 and 157129. |
| Explain no matches | Distinguish an unknown query from a filtered-out match. Offer a recovery action. | In Chromium, Delhi hid the Everline match. Clearing filters restored it and preserved the query. Random text gave spelling guidance. |
| Handle empty, wrong and very long input | Browse on whitespace, reject invalid input and cap substantive searches at 100 characters. | Checked all 600 browse results across pages. A 5,000-character query showed guidance. Automated coverage includes 10,000 characters. |
| Support first-time, phone and laptop use | Search placeholder, clickable examples, desktop table, stacked mobile results and keyboard controls. | Chromium checks covered 1440×900, 1366×768, 768×1024, 390×844, 360×800 and 320×568. Rechecked 320px and 390px after the mobile change. [Mobile example](mobile.png). |
| Publish on a free host | GitHub Pages deploys verified pushes to main. | The live page opened and refreshed in Chrome, loaded all 600 companies and supported the searches above. |

**Verification scope.** The local suite passed 74 of 74 tests across two files. Browser scenarios are separate manual or scripted checks, not CI tests. Mobile checks used Chromium emulation. The 320px production check used cached published assets. Physical phones, Safari, Firefox and assistive technology remain unverified.

## How I used AI

I asked ChatGPT to inspect the CSV before writing code. The five identical Manthan names changed what I wanted to show in the results. Two were active in Telangana, so even both filters could not identify one company. I kept the CIN and incorporation date visible and requested separate rows for every registration.

I chose React, Vite and TypeScript and asked for a comparison with a backend and database. For 600 public records, browser search kept deployment simple. I also compared Fuse.js with custom matching. I chose explicit ranking rules because I wanted a former name to explain an unexpected result and a mistyped CIN to stay clearly separate from a confirmed match.

I used AI to implement the modules, generate tests and run browser checks. I supplied 16 search scenarios and asked for expected results derived independently from the CSV. That review confirmed the ranking. Other checks exposed failures: an internal fragment was missed, joined `PvtLtd` returned nothing, and long filter labels were clipped. The fixes added a four-letter minimum for internal fragments, normalized joined suffixes and widened the controls. I flagged mobile CIN and status alignment myself and asked for a desktop comparison after the change.

## Self-assessment

These are the assessment weights, not predicted scores.

| Category | Weight | Evidence and remaining risk |
| --- | ---: | --- |
| AI steering | 35 | Dataset-first prompts, explicit trade-offs, independent expected results and a user-directed mobile correction. The development conversation is stronger evidence than a summary alone. |
| System architecture | 20 | Search is independent of React. Filtering reuses ranked results. Full client-side delivery is suitable only for public data. |
| Functionality | 20 | Full-dataset retrieval tests and live checks cover identifiers, history, spelling, filters and recovery. More than one misspelled word can still fail. |
| Presentation | 15 | The README gives a short reproducible demo, screenshots, commands and verification evidence. A reviewer can follow the same examples on the live site. |
| Design | 10 | Visible identifiers, restrained status badges and separate mobile lines address ambiguity. Browser emulation cannot establish physical-device or screen-reader usability. |
