# `open-science-3d-lab` (v2.1.0)

Unified interactive **3D Open Science Lab** with **6 interactive modules** across **Biology, Chemistry, and Physics** in a single zero-build static web app (`HTML5 + Three.js ESM`, `$0/mo` Cloudflare Pages, `Apache-2.0`).

## 6 Interactive Modules (2 per Discipline)

1. **1A · ADN y Transcripción ARNm:** real gene presets (`GFP`, `Insulina`, `Hemoglobina`), live translated amino-acid chain, zipper transcription (`T → U`), point-mutation classifier, plus quantitative Hardy-Weinberg & CRISPR-Cas9 guide metrics (`genetics.mjs`).
2. **1B · Neurona y Potencial de Acción:** 3D neuron with myelin sheaths, Nodes of Ranvier, saltatory conduction (`95 m/s` vs `12 m/s` demyelinated), synaptic vesicles, live `-70 mV → +40 mV` oscilloscope, plus Nernst, Goldman-Hodgkin-Katz & TTX/TEA ion-channel blocker models (`neuron.mjs`).
3. **2A · Geometría VSEPR y Polaridad:** `H₂O`, `CO₂`, `CH₄`, `NH₃`, `C₆H₆` with hybridization (`sp`/`sp²`/`sp³`), dipole moment (`D`), molar mass, and Temperature (`K`) thermal vibration slider.
4. **2B · Cinética y Catálisis:** 3D molecular collision chamber + live Activation Energy (`Ea`) curve with catalyst/enzyme toggle (`85 → 42 kJ/mol`), plus Arrhenius, Hill-Langmuir drug-receptor binding & Michaelis-Menten inhibition models (`chemistry.mjs`).
5. **3A · Interferencia de Ondas 3D:** 2 coherent sources with frequency, amplitude, phase (`0°–180°`), separation, and live wavelength `λ = v / f`.
6. **3B · Gravitación y Órbitas de Kepler 3D:** central mass + satellite with 3D orbital trail, `GM` and `v₀` sliders for circular, elliptical, and escape trajectories, plus Velocity Verlet & 3D conic orbital elements (`physics.mjs`).

## v2.1.0 Capabilities

- **SI Telemetry Export (CSV & JSON):** rolling live SI telemetry buffer per module with 1-click **CSV** (RFC-4180) and **JSON** (`schemaVersion: "2.1.0"`) export via `src/export/telemetry.mjs`.
- **Reproducible URL Deep-Links:** automatic URL query synchronization (`?module=<id>&...`) with backward-compatible `#mod=...` hash fallback and 1-click **Link** copy button.
- **Modo Reel 9:16:** vertical 9:16 viewport framing for short-form scientific demonstrations.
- **Deterministic Verification:** `npm test` runs 26+ `node:test` unit tests covering all 6 scientific modules and telemetry/URL serialization.

## Run & Deploy ($0/mo)

```sh
python -m http.server 8080
npm test
npx wrangler pages deploy . --project-name=open-science-3d-lab
```

## License

Apache License 2.0. See [LICENSE](LICENSE).
