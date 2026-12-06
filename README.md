# `open-science-3d-lab` (v2.0)

Unified interactive **3D Open Science Lab** with **6 interactive modules** across **Biology, Chemistry, and Physics** in a single zero-build static web app (`HTML5 + Three.js ESM`, `$0/mo` Cloudflare Pages, `Apache-2.0`).

## 6 Interactive Modules (2 per Discipline)

1. **1A · ADN y Transcripción ARNm:** real gene presets (`GFP`, `Insulina`, `Hemoglobina`), live translated amino-acid chain, zipper transcription (`T → U`), and point-mutation classifier.
2. **1B · Neurona y Potencial de Acción:** 3D neuron with myelin sheaths, Nodes of Ranvier, saltatory conduction (`95 m/s` vs `12 m/s` demyelinated), synaptic vesicles, and live `-70 mV → +40 mV` oscilloscope.
3. **2A · Geometría VSEPR y Polaridad:** `H₂O`, `CO₂`, `CH₄`, `NH₃`, `C₆H₆` with hybridization (`sp`/`sp²`/`sp³`), dipole moment (`D`), molar mass, and Temperature (`K`) thermal vibration slider.
4. **2B · Cinética y Catálisis:** 3D molecular collision chamber + live Activation Energy (`Ea`) curve with catalyst/enzyme toggle (`85 → 42 kJ/mol`).
5. **3A · Interferencia de Ondas 3D:** 2 coherent sources with frequency, amplitude, phase (`0°–180°`), separation, and live wavelength `λ = v / f`.
6. **3B · Gravitación y Órbitas de Kepler 3D:** central mass + satellite with 3D orbital trail, `GM` and `v₀` sliders for circular, elliptical, and escape trajectories.

Includes live SI telemetry + formulas, 1 interactive verification mini-challenge per module, and **Modo Reel 9:16**.

## Run & Deploy ($0/mo)

```sh
python -m http.server 8080
npm test
npx wrangler pages deploy . --project-name=open-science-3d-lab
```

## License

Apache License 2.0. See [LICENSE](LICENSE).
