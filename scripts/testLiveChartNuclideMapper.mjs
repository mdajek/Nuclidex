import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartGroundState
} from "../dist/importers/livechart/liveChartNuclideMapper.js";

import {
    mapLiveChartHalfLife
} from "../dist/importers/livechart/liveChartHalfLifeMapper.js";

// Floating-point comparison
function assertClose(actual, expected) {
    assert.ok(
        Math.abs(actual - expected) <=
        Math.max(1e-15, Math.abs(expected) * 1e-12)
    );
}

// Real LiveChart data
const csv = await readFile(
    "data/raw/livechart/135xe_ground_states.csv",
    "utf8"
);

const rows = parseLiveChartCsv(csv);
const xenon = mapLiveChartGroundState(rows[0]);

// Identification
assert.equal(xenon.atomicNumber, 54);
assert.equal(xenon.massNumber, 135);
assert.equal(xenon.stateIndex, 0);

// Stability and half-life
assert.equal(xenon.stability, "radioactive");
assert.equal(xenon.halfLifeSeconds.value, 32904);
assert.equal(xenon.halfLifeSeconds.uncertainty.value, 72);

assert.equal(xenon.halfLifeOriginal.value, "9.14");
assert.equal(xenon.halfLifeOriginal.uncertainty, "2");
assert.equal(xenon.halfLifeOriginal.unit, "h");

// Nuclear structure
assert.equal(xenon.spinParity, "3/2+");
assert.equal(xenon.excitationEnergyKeV.value, 0);

// Atomic mass
assertClose(xenon.atomicMassU.value, 134.907231441);
assertClose(xenon.atomicMassU.uncertainty.value, 0.000003938);

// Nuclear measurements
assert.equal(xenon.massExcessKeV.value, -86413.365);
assert.equal(xenon.bindingEnergyPerNucleonKeV.value, 8398.4783);
assert.equal(xenon.neutronSeparationEnergyKeV.value, 6358.8484);
assert.equal(xenon.protonSeparationEnergyKeV.value, 9658.8961);

assert.equal(xenon.magneticDipoleMomentMuN.value, 0.9032);
assert.equal(xenon.electricQuadrupoleMomentBarn.value, 0.21);

// Missing values
assert.equal(xenon.chargeRadiusFm, undefined);
assert.equal(xenon.naturalAbundance, undefined);

// Decay
assert.equal(xenon.decays.length, 1);
assert.equal(xenon.decays[0].mode, "beta-minus");
assert.equal(xenon.decays[0].daughter.atomicNumber, 55);
assert.equal(xenon.decays[0].daughter.massNumber, 135);

// Q-values
assert.equal(xenon.qValues.betaMinusKeV.value, 1168.5917);

// Provenance
assert.equal(xenon.discoveryYear, 1940);
assert.equal(xenon.sources[0].sourceId, "iaea-livechart");
assert.equal(xenon.sources[0].fieldGroup, "ground_states");
assert.equal(xenon.sources[0].ensdfPublicationCutoff, "22-Jan-2008");

// Stable nuclide - synthetic test
const stable = mapLiveChartGroundState({
    z: "54",
    n: "78",
    half_life: "STABLE",
    abundance: "26.909",
    unc_a: "0.055"
});

assert.equal(stable.stability, "stable");
assert.equal(stable.halfLifeSeconds, undefined);
assertClose(stable.naturalAbundance.value, 0.26909);
assertClose(stable.naturalAbundance.uncertainty.value, 0.00055);

// Unknown half-life
assert.deepEqual(mapLiveChartHalfLife({}), {});

// Unknown energy shift
const shifted = mapLiveChartGroundState({
    z: "54",
    n: "81",
    energy: "120",
    energy_shift: "X"
});

assert.equal(shifted.energyShift, "X");
assert.equal(shifted.relativeEnergyKeV.value, 120);
assert.equal(shifted.excitationEnergyKeV, undefined);

// Invalid identification
assert.throws(() => mapLiveChartGroundState({
    z: "-54",
    n: "81"
}));

assert.throws(() => mapLiveChartGroundState({
    z: "54.5",
    n: "81"
}));

console.log("Xe-135 mapped nuclide:");
console.log(JSON.stringify(xenon, null, 4));

console.log("\nAll ground state mapper tests passed.");