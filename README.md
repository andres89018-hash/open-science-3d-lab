# `open-science-3d-lab` (v3.0.0)

Unified interactive **3D Open Science Lab** with **7 interactive modules** across **Biology, Chemistry, and Physics** plus a **zero-dependency wet-lab & bioimage CLI (`scilab`)** in a single static web app (`HTML5 + Three.js ESM`, `$0/mo` Cloudflare Pages, `Apache-2.0`).

## 7 Interactive 3D Modules

1. **1A · ADN y Transcripción ARNm:** real gene presets (`GFP`, `Insulina`, `Hemoglobina`), live translated amino-acid chain, zipper transcription (`T → U`), point-mutation classifier, plus quantitative Hardy-Weinberg & CRISPR-Cas9 guide metrics (`src/science/genetics.mjs`).
2. **1B · Neurona y Potencial de Acción:** 3D neuron with myelin sheaths, Nodes of Ranvier, saltatory conduction (`95 m/s` vs `12 m/s` demyelinated), synaptic vesicles, live `-70 mV → +40 mV` oscilloscope, plus Nernst, Goldman-Hodgkin-Katz & TTX/TEA ion-channel blocker models (`src/science/neuron.mjs`).
3. **1C · Microscopía Digital y Bioimagen Real:** 3D optical microscope stage with selectable objective turret (`10x`, `40x`, `60x-water`, `100x-oil`), fluorophore/brightfield condenser cone (`GFP`, `DAPI`, `mCherry`, `Campo Claro`), Z-focus knob, deterministic synthetic slide generator, real uploaded microscopy image/PGM/CSV segmentation (exact Otsu thresholding + 8-connected morphometry), live calibrated `µm` scale bar, and Abbe diffraction limit (`d = 0.61·λ / NA`) telemetry (`src/science/microscopy.mjs`).
4. **2A · Geometría VSEPR y Polaridad:** `H₂O`, `CO₂`, `CH₄`, `NH₃`, `C₆H₆` with hybridization (`sp`/`sp²`/`sp³`), dipole moment (`D`), molar mass, and Temperature (`K`) thermal vibration slider.
5. **2B · Cinética y Catálisis:** 3D molecular collision chamber + live Activation Energy (`Ea`) curve with catalyst/enzyme toggle (`85 → 42 kJ/mol`), plus Arrhenius, Hill-Langmuir drug-receptor binding & Michaelis-Menten inhibition models (`src/science/chemistry.mjs`).
6. **3A · Interferencia de Ondas 3D:** 2 coherent sources with frequency, amplitude, phase (`0°–180°`), separation, and live wavelength `λ = v / f`.
7. **3B · Gravitación y Órbitas de Kepler 3D:** central mass + satellite with 3D orbital trail, `GM` and `v₀` sliders for circular, elliptical, and escape trajectories, plus Velocity Verlet & 3D conic orbital elements (`src/science/physics.mjs`).

## Zero-Dependency Wet-Lab CLI (`scilab`)

Installed via `package.json` (`"bin": { "scilab": "./bin/scilab.mjs" }`) or executed directly with Node `>=20`:

```sh
node ./bin/scilab.mjs optics --mag 100 --na 1.4 --wavelength-nm 509 --n 1.515 --json
node ./bin/scilab.mjs count-cells --demo --cells 18 --um-per-px 0.325 --json
node ./bin/scilab.mjs count-cells --input sample.pgm --um-per-px 0.1625 --json
node ./bin/scilab.mjs hemocytometer --live 120 --dead 8 --squares 4 --dilution 2 --json
node ./bin/scilab.mjs assay-curve --standards "0:0.05,100:0.25,200:0.45,400:0.85" --unknowns "0.35,0.65" --json
node ./bin/scilab.mjs purity --a260 1.24 --a280 0.67 --a230 0.58 --json
node ./bin/scilab.mjs qpcr --target-ctrl 24.1,24.3 --ref-ctrl 18.0,18.1 --target-treat 21.1,21.2 --ref-treat 18.0,18.1 --json
node ./bin/scilab.mjs primer ATGCGTACGTTAGCTAGCCG --na-mm 50 --json
```

## Capabilities

- **SI Telemetry Export (CSV & JSON):** rolling live SI telemetry buffer per module with 1-click **CSV** (RFC-4180) and **JSON** export via `src/export/telemetry.mjs`.
- **Reproducible URL Deep-Links:** automatic URL query synchronization (`?module=<id>&...`) with backward-compatible `#mod=...` hash fallback and 1-click **Link** copy button.
- **Modo Reel 9:16:** vertical 9:16 viewport framing for short-form scientific demonstrations.
- **Deterministic Verification:** `npm test` runs 42+ `node:test` unit tests covering all 7 scientific modules, wet-lab assays (`src/science/assays.mjs`), microscopy segmentation, telemetry/URL serialization, and the `scilab` CLI.

## Run & Deploy ($0/mo)

```sh
python -m http.server 8080
npm test
npx wrangler pages deploy . --project-name=open-science-3d-lab
```

## License

Apache License 2.0. See [LICENSE](LICENSE).
