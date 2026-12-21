# Layouts

Each file here is one layout. The page draws all of them in the same design.

**Adding one:** trace the site map image into `trace.json` (points in image pixels), then run
`node tools/add-layout.mjs trace.json "Google Maps link"`.

| Field | Meaning |
|---|---|
| `id, en, ta, regEn, regTa, stEn, stTa, sno` | Names, region, state, survey number |
| `rules` | `tn` (DTCP) or `ka` (BMRDA) |
| `rate` | Price per sq ft, only if plots have no `price` of their own |
| `sample` | `false` once the survey number is the real one |
| `near` | 3 places: `["Name","பெயர்",lat,lng]` |
| `scale` | A known length on the image: `{"px":600,"ft":300}` |
| `rot` | Degrees to turn the drawing so north is up |
| `boundary` | Corner points |
| `plots` | `{n, pts, w, d, road, status, price, area, face, corner}`; status `av`, `bk`, `sd` |
| `roads` | `{line:[centre line points], width:ft}` |
| `opens` | `{k, pts}`; `osr`, `park`, `pp`, `ca`, `util`, `buf` |
| `entrance` | `{at, dir, width}`; `dir` 0 faces down the page, 90 left, 180 up, 270 right |

**Real prices for a layout already here:** add `list:{"4":{status:"bk",price:1500000}}` to its file.
