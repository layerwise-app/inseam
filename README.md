<a href="https://layerwise.app"><img src="https://layerwise.app/powered-by.png" alt="Powered by Layerwise" width="174" height="28" /></a>

# Inseam

A resume maker and personal page in 1. You write your working life once, cut it to fit each job, and get a clean PDF and a small website from the same words.

- **The tape** measures the page. Pull it shorter and lines leave in the order you decided. Push it back and they return. Type never gets smaller.
- **Cut for this job** marks the words a job ad shares with your lines, and lists the ones you never use. It uses rules, not AI.
- **1 change, everywhere.** Fix a line once, and each version that uses it shows a stitch. A copy you sent stays as you sent it.
- **Try it on.** 6 styles, with your own words in place.

Everything works without an account, in the browser. An account saves it, publishes a page at `/your-name`, and makes private links.

## Start

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

| Command | What it does |
| --- | --- |
| `pnpm test` | Runs the tests |
| `pnpm check-types`, `pnpm lint`, `pnpm build` | Checks and builds |
| `pnpm samples` | Makes small photos and link previews for the sample people |
| `pnpm fonts` | Cuts the fonts down and measures their letters |
| `pnpm db:generate --name <what_changed>` | Writes a migration after you edit `src/db/schema.ts` |

## Change the name, colors, fonts, limits, and parts

They are all in `src/inseam.config.ts`. `parts` turns the letter, personal page, private links, job ad, writing help, or Word export on or off. `reservedNames` lists the addresses nobody can take. The colors reach the CSS through `src/styles/design-system.css`, which also holds the type, radii, and spacing of the interface.

## Replace a sample person

Each person is 1 plain file in `src/samples/`, such as `renata-boykin.ts`. `types.ts` explains every field. The 1st person in `index.ts` is on the landing page.

1. Copy a person's file and give it a new name, such as `rosa-diaz.ts`. Change the name of its export, its `id`, and the words. The `id` is also the address of the person's page.
2. Put the photos in `public/samples/` as WebP, up to 1600 px wide, and list them under `photos` with their size, a description, and a caption. A portrait is 4 by 5. Other pictures are 3 by 2.
3. In `src/samples/index.ts`, import the new person and swap it into `samplePeople`.
4. Run `pnpm samples`, then `pnpm test`. The tests set the new person in every style and both paper sizes, and read every PDF back.
5. Delete the old person's file and photos.

A version is cut for its job ad by the same rules people use in the maker, so you don't choose lines by hand. `summary` picks which summary line a version uses, and `leaveOut` names entries that it skips.

## Add a style

1. Copy a file in `src/resume-styles/`, such as `fell.ts`. Give it a new `id`, `name`, and `note`, and change the numbers. Sizes are in points. `src/engine/types.ts` explains each field.
2. `page` names the personal page layout that goes with it: `broadside`, `column`, or `window`.
3. Add it to the list in `src/resume-styles/index.ts`.
4. For a new font, put the file in `fonts/`, add it to `fonts.faces` in `src/inseam.config.ts`, and run `pnpm fonts <face>`.
5. Run `pnpm test`. A style fails if its type is under 9 points, if a page breaks badly, or if its PDF doesn't read in order.

The style then shows up in the maker, the letter, the personal page, and every export.

## How it works

- `src/engine/` sets the type. `layout.ts` gives every word an exact place, the screen draws those places as SVG, and `pdf.ts` writes the same places as real text with embedded fonts.
- `src/model/` holds the records and the rules: the tape (`fit.ts`), the job ad (`match.ts`), and the writing help (`help.ts`).
- `src/io/` reads pasted text, PDF, and Word files in the browser, and writes text, Word, and backup files.
- `src/client/store.ts` saves to the browser first, then to the account. Edits are saved 1 field at a time. When 2 tabs change the same line, both texts are kept.
- `src/lib/inseam.functions.ts` is every server function. Each one checks who is asking, except the 4 public ones at the end.
- `src/server/page-view.ts` builds a personal page from only the parts its owner turned on, so hidden fields never reach the page source.

Address confirmations and password resets are the only emails, and at most 40 go out each day in total (`emailsPerDay`). Sample pages and private links tell search engines to stay away. People's pages aren't listed in `sitemap.xml`, because that list would be a directory of everybody here.

## Fonts

All fonts are under the SIL Open Font License 1.1. The files are in `fonts/`, and their licenses are in `fonts/licenses/`.

| Font | Used for |
| --- | --- |
| Archivo | The interface |
| EB Garamond | Selvage |
| Barlow, Barlow Condensed | Overlock |
| Vollkorn | Placket |
| DM Mono | Basting |
| Bodoni Moda, Instrument Sans | Bias |
| Hanken Grotesk | Flat-fell |
| Noto Sans | Letters that another font doesn't have |

## Photos

The sample people are made up. The people in the photos have nothing to do with them. Photos were cropped, resized, and made slightly less colorful.

| File in `public/samples/` | Source | Author | License |
| --- | --- | --- | --- |
| `renata-portrait` | [Burst](https://www.shopify.com/stock-photos/photos/close-up-portrait-of-woman-looking-out) | Matthew Henry | [Burst](https://www.shopify.com/stock-photos/licenses/shopify-some-rights-reserved) |
| `renata-croissant` | [Burst](https://www.shopify.com/stock-photos/photos/stacked-croissant-sliced-in-half-showing-fluffy-pastry) | Sona Ghevondyan | Burst |
| `renata-plates` | [Burst](https://www.shopify.com/stock-photos/photos/plates-being-prepared-for-service-in-a-restaurant-kitchen) | Veronica Logue | Burst |
| `renata-dough` | [Burst](https://www.shopify.com/stock-photos/photos/raw-cookie-dough-in-a-silver-baking-tray) | Therese Reyes | Burst |
| `desmond-portrait` | [Burst](https://www.shopify.com/stock-photos/photos/close-up-portrait-of-young-man) | Matthew Henry | Burst |
| `desmond-truss` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:A_light_technician_setting_up_at_Niger_Delta_Sport_Festival.jpg) | NK IMAGERY | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and so is this crop |
| `desmond-panel` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Installing_Solar_Panels_(7336033672).jpg) | U.S. Department of Energy | Public domain |
| `lena-portrait` | [Burst](https://www.shopify.com/stock-photos/photos/dramatic-portrait-young-woman) | Matthew Henry | Burst |
| `lena-wheelchair` | [Burst](https://www.shopify.com/stock-photos/photos/nurse-pushing-wheelchair) | Shopify Partners | Burst |
| `lena-forceps` | [Burst](https://www.shopify.com/stock-photos/photos/medical-professional-in-scrubs-unwraps-sterile-forceps) | Shopify Partners | Burst |
