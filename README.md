# PlateDelta

[Open the free checker](https://safeeullahk.github.io/platedelta/)

A wedding coordinator can have exactly the right number of fish and pasta dinners and still send them to the wrong tables. Compare the list already sent to the kitchen with a revision. Try **Compare lists** on the sample. Table 1 needs one fewer fish and one more pasta. Table 2 needs the reverse.

1. Clear the sample. Paste spreadsheet cells with headers or open two UTF-8 CSV or TSV files.
2. Include Guest, Table and Meal. Add an ID column to both lists for repeated names or name corrections. Keep the same unique ID across revisions.
3. Compare. Check every affected table and guest. Download **Kitchen CSV** for counts without guest names, or print the detailed report. Event rows are separate totals and must not be added to table rows.

Names match without regard to case unless using IDs. IDs, table and meal labels are case-sensitive. Whitespace is normalized. Other fields are ignored. Each list needs 1–2,000 guests, up to 1 MB. This does not check dietary safety, seat numbers or availability. Confirm restrictions separately with the venue.

The app processes data in the browser, without analytics or remote libraries. Protect printed reports and downloads. Clear the lists on shared devices.

## Run offline and test

Download the repository and open docs/index.html alongside its two scripts. No build step. Use Node 22+ and run `node --test tests/core.test.cjs`. The included GitHub Actions workflow installs Playwright 1.57.0, installs Chromium, creates a views directory and runs `node tests/browser.cjs` using fictional guests.
