#!/usr/bin/env node
/**
 * scilab - Zero-dependency wet-lab, microscopy & bio-analytical CLI.
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import * as microscopy from '../src/science/microscopy.mjs';
import {
  fitStandardCurve,
  assessNucleicAcidPurity,
  computeQpcrLivak,
  analyzePrimer,
  parseGrayscaleMatrix,
} from '../src/science/assays.mjs';
import {
  CELL_TYPES,
  computeMitosisState,
  getOrganellesForCell,
} from '../src/science/cell_mitosis.mjs';
import { computeTitrationPoint } from '../src/science/acid_base.mjs';
import { computeIdealGasState } from '../src/science/ideal_gas.mjs';
import {
  GRAVITY_WORLDS,
  computeProjectileMetrics,
} from '../src/science/projectiles.mjs';
import { computeSnellRefraction } from '../src/science/optics_snell.mjs';
import { computeOsmosisState } from '../src/science/osmosis.mjs';
import {
  REACTION_PRESETS,
  checkEquationBalance,
  computeLimitingReactant,
} from '../src/science/stoichiometry.mjs';
import { computeCircuitState } from '../src/science/circuits_ohm.mjs';

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        flags[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
      } else {
        const key = arg.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, flags };
}

function numFlag(flags, key, defVal) {
  if (flags[key] === undefined) return defVal;
  const v = Number(flags[key]);
  if (!Number.isFinite(v)) {
    throw new Error(`Invalid numeric value for --${key}: ${flags[key]}`);
  }
  return v;
}

function numListFlag(flags, key) {
  if (flags[key] === undefined) {
    throw new Error(`Missing required flag --${key}`);
  }
  return String(flags[key])
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
}

function printResult(data, asJson) {
  if (asJson) {
    console.log(JSON.stringify(data, null, 2));
  } else {
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v) || (v !== null && typeof v === 'object')) {
        console.log(`${k}: ${JSON.stringify(v)}`);
      } else {
        console.log(`${k}: ${v}`);
      }
    }
  }
}

export async function runScilabCli(argv = process.argv.slice(2)) {
  const { positionals, flags } = parseArgs(argv);
  const cmd = positionals[0];
  const asJson = Boolean(flags.json);

  if (!cmd || cmd === 'help' || flags.help) {
    console.log(
      [
        'Usage: scilab <command> [options]',
        'Commands:',
        '  optics        [--mag 100] [--na 1.4] [--wavelength-nm 509] [--n 1.515] [--pixel-um 6.5] [--json]',
        '  hemocytometer --live <N> [--dead <N>] [--squares 4] [--dilution 1] [--json]',
        '  assay-curve   --standards "0:0.05,100:0.22,..." [--unknowns "0.35,0.70"] [--json]',
        '  purity        --a260 <v> --a280 <v> --a230 <v> [--factor 50] [--dilution 1] [--json]',
        '  qpcr          --target-ctrl <v,...> --ref-ctrl <v,...> --target-treat <v,...> --ref-treat <v,...> [--json]',
        '  primer        <SEQUENCE> [--na-mm 50] [--json]',
        '  count-cells   [--input <file.pgm|file.csv> | --demo --cells 18] [--um-per-px 0.325] [--invert] [--json]',
        '  mitosis       [--progress 0.6] [--cell animal|vegetal] [--json]',
        '  titration     [--acid HCL|CH3COOH] [--acid-ml 25] [--acid-m 0.1] [--base-m 0.1] [--added-ml 25] [--indicator fenolftaleina] [--json]',
        '  gas           [--moles 1] [--temp-k 300] [--vol-l 22.4] [--species N2] [--json]',
        '  projectile    [--v0 20] [--angle 45] [--world TIERRA|LUNA|MARTE] [--target-m 28] [--json]',
        '  snell         [--n1 1.52] [--n2 1.0003] [--angle 45] [--json]',
        '  osmosis       [--cell eritrocito|vegetal] [--solute NaCl|Glucosa|CaCl2] [--conc-m 0.15] [--json]',
        '  stoichiometry [--reaction AGUA|METANO|AMONIACO|NEUTRALIZACION|FOTOSINTESIS] [--moles "1.5,3.0"] [--actual-g 35] [--json]',
        '  circuit       [--v 12] [--r "6,12,12"] [--topology serie|paralelo|mixto] [--fuse-a 8] [--json]',
      ].join('\n')
    );
    return { ok: true, command: 'help' };
  }

  let result;

  switch (cmd) {
    case 'optics': {
      const fn = microscopy.computeOptics || microscopy.calculateOptics;
      if (typeof fn !== 'function') {
        throw new Error('microscopy.mjs does not export computeOptics');
      }
      result = fn({
        magnification: numFlag(flags, 'mag', 100),
        na: numFlag(flags, 'na', 1.4),
        wavelengthNm: numFlag(flags, 'wavelength-nm', 509),
        refractiveIndex: numFlag(flags, 'n', 1.515),
        sensorPixelUm: numFlag(flags, 'pixel-um', 6.5),
      });
      break;
    }

    case 'hemocytometer': {
      const fn = microscopy.computeHemocytometer || microscopy.calculateHemocytometer;
      if (typeof fn !== 'function') {
        throw new Error('microscopy.mjs does not export computeHemocytometer');
      }
      const live = numFlag(flags, 'live');
      if (live === undefined) throw new Error('Missing required flag --live');
      result = fn({
        liveCount: live,
        deadCount: numFlag(flags, 'dead', 0),
        squaresCounted: numFlag(flags, 'squares', 4),
        dilutionFactor: numFlag(flags, 'dilution', 1),
      });
      break;
    }

    case 'assay-curve': {
      if (!flags.standards) throw new Error('Missing required flag --standards');
      const standards = String(flags.standards)
        .split(',')
        .map((pair) => {
          const [conc, abs] = pair.split(':').map(Number);
          return { conc, abs };
        });
      const unknowns = flags.unknowns
        ? String(flags.unknowns)
            .split(',')
            .map((v) => Number(v.trim()))
        : [];
      result = fitStandardCurve(standards, unknowns);
      break;
    }

    case 'purity': {
      const a260 = numFlag(flags, 'a260');
      const a280 = numFlag(flags, 'a280');
      const a230 = numFlag(flags, 'a230');
      if (a260 === undefined || a280 === undefined || a230 === undefined) {
        throw new Error('Missing required flags --a260, --a280, --a230');
      }
      result = assessNucleicAcidPurity({
        a260,
        a280,
        a230,
        factorUgMl: numFlag(flags, 'factor', 50),
        dilution: numFlag(flags, 'dilution', 1),
      });
      break;
    }

    case 'qpcr': {
      result = computeQpcrLivak({
        targetCtrl: numListFlag(flags, 'target-ctrl'),
        refCtrl: numListFlag(flags, 'ref-ctrl'),
        targetTreat: numListFlag(flags, 'target-treat'),
        refTreat: numListFlag(flags, 'ref-treat'),
      });
      break;
    }

    case 'primer': {
      const seq = positionals[1] || flags.seq;
      if (!seq) throw new Error('Missing primer sequence argument');
      result = analyzePrimer(seq, {
        naMm: numFlag(flags, 'na-mm', 50),
      });
      break;
    }

    case 'count-cells': {
      const umPerPx = numFlag(flags, 'um-per-px', 0.325);
      const invert = Boolean(flags.invert);
      let matrix;

      if (flags.demo) {
        if (typeof microscopy.generateSyntheticSlide === 'function') {
          matrix = microscopy.generateSyntheticSlide({
            cellCount: numFlag(flags, 'cells', 18),
            seed: numFlag(flags, 'seed', 42),
          });
        } else {
          const cells = numFlag(flags, 'cells', 18);
          const width = 128;
          const height = 128;
          const gray = new Uint8Array(width * height);
          for (let i = 0; i < cells; i++) {
            const cx = 16 + ((i * 37) % (width - 32));
            const cy = 16 + ((i * 53) % (height - 32));
            for (let dy = -3; dy <= 3; dy++) {
              for (let dx = -3; dx <= 3; dx++) {
                if (dx * dx + dy * dy <= 9) {
                  gray[(cy + dy) * width + (cx + dx)] = 220;
                }
              }
            }
          }
          matrix = { width, height, maxVal: 255, gray };
        }
      } else if (flags.input) {
        const raw = fs.readFileSync(String(flags.input));
        matrix = parseGrayscaleMatrix(raw);
      } else {
        throw new Error('Specify --input <file.pgm|file.csv> or --demo');
      }

      if (typeof microscopy.segmentBioImage === 'function') {
        const seg = microscopy.segmentBioImage({
          data: matrix.gray,
          width: matrix.width,
          height: matrix.height,
          channels: 1,
          invert,
          umPerPixel: umPerPx,
        });
        result = {
          width: seg.width,
          height: seg.height,
          threshold: seg.threshold,
          umPerPixel: seg.umPerPixel,
          count: seg.count,
          totalAreaUm2: seg.totalAreaUm2,
          confluencePct: seg.confluencePct,
          meanAreaUm2: seg.meanAreaUm2,
          meanDiameterUm: seg.meanDiameterUm,
          meanCircularity: seg.meanCircularity,
          cells: seg.cells,
        };
      } else {
        result = {
          width: matrix.width,
          height: matrix.height,
          umPerPx,
          invert,
          note: 'microscopy.mjs cell counter not available',
        };
      }
      break;
    }

    case 'mitosis': {
      const progress = numFlag(flags, 'progress', 0.6);
      const cellRaw = flags.cell !== undefined ? String(flags.cell) : CELL_TYPES.ANIMAL;
      const cellType = cellRaw.trim().toLowerCase();
      const organelles = getOrganellesForCell(cellType);
      const state = computeMitosisState(progress);
      result = {
        cellType,
        ...state,
        organelleCount: organelles.length,
        organelles: organelles.map((o) => ({ id: o.id, nameEs: o.nameEs })),
      };
      break;
    }

    case 'titration': {
      result = computeTitrationPoint({
        acidId: flags.acid !== undefined ? String(flags.acid) : 'HCL',
        acidVolMl: numFlag(flags, 'acid-ml', 25),
        acidConcM: numFlag(flags, 'acid-m', 0.1),
        baseConcM: numFlag(flags, 'base-m', 0.1),
        baseAddedMl: numFlag(flags, 'added-ml', 25),
        indicatorId: flags.indicator !== undefined ? String(flags.indicator) : 'fenolftaleina',
      });
      break;
    }

    case 'gas': {
      result = computeIdealGasState({
        moles: numFlag(flags, 'moles', 1),
        temperatureK: numFlag(flags, 'temp-k', 300),
        volumeL: numFlag(flags, 'vol-l', 22.4),
        gasId: flags.species !== undefined ? String(flags.species) : 'N2',
      });
      break;
    }

    case 'projectile': {
      const worldKey = flags.world !== undefined ? String(flags.world).trim().toUpperCase() : 'TIERRA';
      const world = GRAVITY_WORLDS[worldKey];
      if (!world) {
        throw new Error(`Unknown gravity world: ${flags.world}. Valid: ${Object.keys(GRAVITY_WORLDS).join(', ')}`);
      }
      const v0 = numFlag(flags, 'v0', 20);
      const angleDeg = numFlag(flags, 'angle', 45);
      const targetDistanceM = numFlag(flags, 'target-m', 28);
      const metrics = computeProjectileMetrics({
        v0,
        angleDeg,
        gravity: world.g,
        targetDistanceM,
      });
      result = {
        world: world.id,
        worldNameEs: world.nameEs,
        gravity: world.g,
        v0,
        angleDeg,
        targetDistanceM,
        ...metrics,
      };
      break;
    }

    case 'snell': {
      result = computeSnellRefraction({
        n1: numFlag(flags, 'n1', 1.52),
        n2: numFlag(flags, 'n2', 1.0003),
        incidentDeg: numFlag(flags, 'angle', 45),
        laserNm: numFlag(flags, 'laser-nm', 532),
      });
      break;
    }

    case 'osmosis': {
      result = computeOsmosisState({
        cellType: flags.cell !== undefined ? String(flags.cell).trim().toLowerCase() : 'eritrocito',
        soluteId: flags.solute !== undefined ? String(flags.solute).trim() : 'NaCl',
        extConcentrationM: numFlag(flags, 'conc-m', 0.15),
      });
      break;
    }

    case 'stoichiometry': {
      const reactionId =
        flags.reaction !== undefined ? String(flags.reaction).trim().toUpperCase() : 'AMONIACO';
      const preset = REACTION_PRESETS[reactionId];
      const reactantMoles = flags.moles !== undefined ? numListFlag(flags, 'moles') : [1.0, 2.0];
      const actualYieldG = flags['actual-g'] !== undefined ? numFlag(flags, 'actual-g') : null;
      const limiting = computeLimitingReactant({
        reactionId,
        reactantMoles,
        actualYieldG,
      });
      const balancedCheck = preset
        ? checkEquationBalance(
            reactionId,
            preset.reactants.map((sp) => sp.trueCoeff),
            preset.products.map((sp) => sp.trueCoeff)
          )
        : null;
      result = {
        ...limiting,
        balancedCheck,
      };
      break;
    }

    case 'circuit': {
      const resistancesOhm = flags.r !== undefined ? numListFlag(flags, 'r') : [6, 12, 12];
      const topology =
        flags.topology !== undefined ? String(flags.topology).trim().toLowerCase() : 'paralelo';
      result = computeCircuitState({
        voltageV: numFlag(flags, 'v', 12),
        resistancesOhm,
        topology,
        fuseLimitA: numFlag(flags, 'fuse-a', 8),
      });
      break;
    }

    default:
      throw new Error(`Unknown command: ${cmd}`);
  }

  printResult(result, asJson);
  return result;
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  runScilabCli(process.argv.slice(2)).catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exitCode = 1;
  });
}
