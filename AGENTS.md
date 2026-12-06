# AGENTS.md — `open-science-3d-lab`

## Spec
| Key | Value |
|---|---|
| Stack | Static HTML5 + CSS + Three.js ESM (`unpkg` importmap), $0 Cloudflare Pages |
| License | `Apache-2.0` (`Andrés Valero`, `2026`) |
| Labs | `Biología` (ADN→ARNm), `Química` (VSEPR 3D), `Física` (Interferencia 3D) |

## Files
| Path | Role |
|---|---|
| `index.html`, `styles.css` | Unified 3-lab switcher, editorial dark UI (`Space Grotesk` + `JetBrains Mono`), `Modo Reel 9:16` |
| `src/science/genetics.mjs` | A-T/C-G pairing, mRNA transcription (T→U), codon translation, point mutation classifier |
| `src/science/chemistry.mjs` | VSEPR 3D coordinates, bond angles, polarity & molar mass (`H2O`, `CO2`, `CH4`, `C6H6`) |
| `src/science/physics.mjs` | 2-source 3D circular wave superposition & constructive/destructive classifier |
| `src/app.mjs` | Three.js unified scene switcher, 3-point lighting, smooth camera transitions |
| `tests/science.test.mjs` | `node --test` suite across all 3 science modules |

## Checks & Deploy
```sh
npm test
npx wrangler pages deploy . --project-name=open-science-3d-lab
```
