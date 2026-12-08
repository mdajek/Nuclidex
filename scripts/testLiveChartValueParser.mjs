import assert from "node:assert/strict";

import {
    parseOptionalNumber,
    parseRequiredNumber
} from "../dist/importers/livechart/liveChartValueParser.js";

// Valid numeric values
assert.equal(parseOptionalNumber("54", "z"), 54);
assert.equal(parseOptionalNumber("0", "energy"), 0);
assert.equal(parseOptionalNumber("526.551", "energy"), 526.551);
assert.equal(parseOptionalNumber("-1.1036", "magnetic_dipole"), -1.1036);
assert.equal(parseOptionalNumber("1.5e-9", "test"), 1.5e-9);
assert.equal(parseOptionalNumber(" 54 ", "z"), 54);

// Missing values
assert.equal(parseOptionalNumber("", "radius"), undefined);
assert.equal(parseOptionalNumber(" ", "radius"), undefined);
assert.equal(parseOptionalNumber(undefined, "radius"), undefined);

// Invalid numeric values
assert.throws(() => parseOptionalNumber("STABLE", "half_life"));
assert.throws(() => parseOptionalNumber("123abc", "test"));
assert.throws(() => parseOptionalNumber("Infinity", "test"));
assert.throws(() => parseOptionalNumber("1e999", "test"));
assert.throws(() => parseOptionalNumber("0x10", "test"));
assert.throws(() => parseOptionalNumber("NaN", "test"));

// Required values
assert.equal(parseRequiredNumber("54", "z"), 54);
assert.equal(parseRequiredNumber("81", "n"), 81);
assert.equal(parseRequiredNumber("0", "idx"), 0);

assert.throws(() => parseRequiredNumber("", "z"));
assert.throws(() => parseRequiredNumber(undefined, "n"));

console.log("All numeric value parser tests passed.");