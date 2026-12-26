# atbh: Apply to Be Handsome

A static, client-side application portal for Carter (@friendlyhuman). No backend. Runs on GitHub Pages.

## Use it

- Apply: fill in name or handle, why you qualify, a 0 to 10 self-rating, and optionally a photo link and a signature move. Submit.
- Move data: Export downloads a JSON file of submissions. Import merges a file into this browser without duplicating entries.
- Reviewer cockpit: enter the access code, then accept or deny each applicant on the page. Filter by status. Lock and leave when done.

## Where things live

- index.html: markup and labels
- styles.css: high-contrast styles, solid focus rings, reduced-motion support
- app.js: CONFIG.ACCESS_CODE holds the reviewer access code. Submissions are stored in localStorage under CONFIG.STORAGE_KEY.

## Security note

The access code is checked in the browser, so it is a light gate and not real security. Anyone who reads the source can see it. Submissions are per browser, so use export and import to move them between devices.

## Deploy

Settings, Pages, deploy from the main branch at the root. The site is plain HTML, CSS, and JS.
