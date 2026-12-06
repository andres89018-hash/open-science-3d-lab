# `open-science-3d-lab`

Unified interactive **3D Open Science Library** combining **Biology, Molecular Chemistry, and Wave Physics** in a single zero-build static web app (`HTML5 + Three.js ESM`, `$0/mo` Cloudflare Pages, `Apache-2.0`), with built-in **9:16 Reel Mode**.

## 3 Interactive Laboratories

1. **Biología (ADN → ARNm):** 3D double helix with curved `TubeGeometry` backbones, molecular zipper transcription to mRNA (`T → U`), and point-mutation impact classifier (*silenciosa*, *cambio de sentido*, *STOP prematuro*).
2. **Química Molecular (VSEPR 3D):** interactive 3D viewer for `H₂O` (`104.5°`), `CO₂` (`180°`), `CH₄` (`109.5°`), and `C₆H₆` Benzene (`120°`) with polarity, molar mass, and thermal vibration mode.
3. **Física (Interferencia de Ondas 3D):** live 64×64 dynamic wave mesh driven by two coherent sources with real-time Frequency, Amplitude, and Phase controls (`0°` constructive → `180°` destructive).

## Run Locally

```sh
python -m http.server 8080
```

## Deploy to Cloudflare Pages ($0/mo)

```sh
npx wrangler pages deploy . --project-name=open-science-3d-lab
```

## Run Tests

```sh
npm test
```

## License

Apache License 2.0. See [LICENSE](LICENSE).
