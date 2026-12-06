# AGENTS.md — `open-science-3d-lab` (v2.0)

## Spec
| Key | Value |
|---|---|
| Stack | Static HTML5 + CSS + Three.js ESM (`unpkg` importmap), $0 Cloudflare Pages |
| License | `Apache-2.0` (`Andrés Valero`, `2026`) |
| Modules | 6 labs (2-level nav): `1A ADN/ARNm`, `1B Neurona`, `2A VSEPR`, `2B Cinética`, `3A Ondas`, `3B Kepler` |

## Files
| Path | Role |
|---|---|
| `index.html`, `styles.css` | 2-level nav, SI telemetry + formula, mini-challenge quiz, live 2D plot, `Modo Reel 9:16` |
| `src/science/genetics.mjs` | Real genes (`GFP`, `INSULINA`, `HEMOGLOBINA`), mRNA `U`, AA chain, point mutations |
| `src/science/neuron.mjs` | Membrane potential (`-70 -> -55 -> +40 -> -80 mV`), phases, myelinated vs demyelinated speed |
| `src/science/chemistry.mjs` | VSEPR (`H2O`, `CO2`, `CH4`, `NH3`, `C6H6`, hybridization, dipole D) + Arrhenius/catalysis `Ea` |
| `src/science/physics.mjs` | 2-source 3D wave interference (`λ = v/f`) + Keplerian orbital mechanics (`v_c`, `v_esc`, symplectic step) |
| `src/app.mjs` | Unified 6-module Three.js app with smooth camera transitions |
| `tests/science.test.mjs` | `node --test` suite (10 tests covering all 6 modules) |

## Checks & Deploy
```sh
npm test
npx wrangler pages deploy . --project-name=open-science-3d-lab
```
