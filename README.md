# Vexillographer

A free web tool for making flags. It says which real flags a design resembles, describes the design in plain
words and in blazon, and shows it waving, hanging limp and as a measured drawing. There is no server: a flag
lives in its own link.

"Vexillographer" is a placeholder name.

## Run it

Needs Node.js 22.

```sh
npm install
npm run dev        # the editor, with live reload
```

| Command | What it does |
| --- | --- |
| `npm test` | Unit and component tests |
| `npm run typecheck` | Type checks |
| `npm run build` | Type checks, then builds the site into `apps/web/dist` |
| `npm run e2e` | Checks the built site in Chromium, with its security headers. Run `npm run build` first. |

`npm run e2e` uses a copy of Playwright and Chromium installed for the whole machine
(`npm install -g playwright && playwright install chromium`). To run some of the checks, give part of a name:
`npm run e2e -- accessibility`.

## Where things are

| Path | Contents |
| --- | --- |
| [`packages/flag-core`](packages/flag-core/README.md) | The flag model: schema, drawing, layouts, blazon, similarity, share links, safety. No DOM. |
| [`apps/web`](apps/web/README.md) | The editor, in React |
| `docs/SPEC.md` | The product specification |
| `docs/mockup.dc.html` | The design mockup |

## Before launch

- Choose a name and a feedback address, both in `apps/web/src/config.ts`. The address there cannot receive mail.
- The site is served by GitHub Pages at https://benjamintravis.com/vexillographer/, deployed by `.github/workflows/pages.yml` on every push to main. GitHub Pages sends no custom headers, so the content security policy is a tag in each built page; `frame-ancestors` cannot be set that way. `public/_headers` keeps the full policy for a host that reads it, and the end-to-end check serves the build with it.
- Decide on analytics. There are none. The privacy page promises to count visits only, without cookies.

## Not verified

- **The reference flags.** All 847 were drawn from memory, some of those of Central European regions and
  cities also from search summaries. Colors, proportions and shapes have not been checked against official sources, and many coats of arms are left out.
- **The heraldry and history texts**, in the About tab, the glossary and the learning cards. Nobody has checked
  them against sources.
- **The blocklist** of designs and names, which needs a human review.
- **Browsers other than Chromium**, real phones and real screen readers. The accessibility checks are automatic.
