
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

import { NuclearDataRepository } from "../dist/data/nuclearDataRepository.js";

import { parseNuclideQuery } from "../dist/search/parseNuclideQuery.js";
import { findNuclides } from "../dist/search/findNuclides.js";

import { formatMeasurement } from "../dist/utils/formatMeasurement.js";
import { formatHalfLife } from "../dist/utils/formatHalfLife.js";
import { getDecayColorSegments } from "../dist/utils/getDecayColorSegments.js";

// Load nuclear data

const index = JSON.parse(
  await readFile("data/nuclide-index.json", "utf8"),
);

const dataset = JSON.parse(
  await readFile("data/nuclidex.json", "utf8"),
);

const repository =
  new NuclearDataRepository(index, dataset);

// Search helper

function search(value, mode = "exact") {
  const query = parseNuclideQuery(value);

  assert.ok(query);

  return findNuclides(repository, query, mode);
}

// Query parsing

test("Parse different nuclide notations", () => {
  for (const value of [
    "Xe135",
    "Xe-135",
    "135Xe",
    "xe135",
    "Xe–135",
  ]) {
    assert.deepEqual(parseNuclideQuery(value), {
      kind: "nuclide",
      symbol: "Xe",
      massNumber: 135,
      stateIndex: null,
    });
  }
});

test("Parse isomer notation", () => {
  assert.equal(
    parseNuclideQuery("Xe-133m2").stateIndex,
    2,
  );

  assert.equal(
    parseNuclideQuery("Xe-135m").stateIndex,
    1,
  );
});

test("Parse nuclear coordinates", () => {
  assert.deepEqual(
    parseNuclideQuery("Z=54 A=135"),
    {
      kind: "coordinates",
      atomicNumber: 54,
      massNumber: 135,
    },
  );
});

test("Reject invalid notation", () => {
  for (const value of [
    "",
    "???",
    "Xe-0",
    "Xe-135m0",
    "54,20",
  ]) {
    assert.equal(parseNuclideQuery(value), null);
  }
});

// Repository search

test("Find ground state and isomer", () => {
  const results = search("Xe-135");

  assert.deepEqual(
    results.map(result => result.stateIndex),
    [0, 1],
  );
});

test("Find multiple isomers", () => {
  const results = search("Xe-133");

  assert.deepEqual(
    results.map(result => result.stateIndex),
    [0, 1, 2],
  );
});

test("Find a specific isomer", () => {
  const results = search("Xe-133m2");

  assert.equal(results.length, 1);
  assert.equal(results[0].stateIndex, 2);
  assert.equal(results[0].stateType, "isomer");

  assert.equal(
    results[0].nuclearState.excitationEnergyKeV.value,
    2107.3,
  );
});

test("Find nuclide without detailed data", () => {
  const results = search("U-238");

  assert.equal(results.length, 1);
  assert.equal(results[0].atomicNumber, 92);
  assert.equal(results[0].massNumber, 238);
  assert.equal(results[0].dataStatus, "basic-only");
});

test("Find nuclides by partial notation", () => {
  const results = search("Xe-13", "prefix");

  assert.ok(results.length > 0);

  assert.ok(
    results.every(result =>
      result.symbol === "Xe" &&
      String(result.massNumber).startsWith("13"),
    ),
  );
});

test("Return no results for nonexistent states", () => {
  assert.equal(search("Xe-999").length, 0);
  assert.equal(search("Xe-133m9").length, 0);
});

// Measurement formatting

test("Format measurement with uncertainty", () => {
  assert.equal(
    formatMeasurement(
      {
        value: 526.551,
        uncertainty: {
          kind: "symmetric",
          value: 0.013,
        },
      },
      "keV",
    ),
    "526.551 ± 0.013 keV",
  );
});

test("Format asymmetric uncertainty", () => {
  assert.equal(
    formatMeasurement(
      {
        value: 10,
        uncertainty: {
          kind: "asymmetric",
          plus: 2,
          minus: 1,
        },
      },
      "keV",
    ),
    "10 (+2/−1) keV",
  );
});

test("Format percentage measurements", () => {
  const state =
    repository.getGroundState(54, 132);

  assert.equal(
    formatMeasurement(
      state.naturalAbundance,
      "%",
      100,
    ),
    "26.909 ± 0.055 %",
  );
});

test("Preserve missing measurements and zero", () => {
  assert.equal(
    formatMeasurement(undefined, "keV"),
    "—",
  );

  assert.equal(
    formatMeasurement({ value: 0 }, "keV"),
    "0 keV",
  );
});

test("Format measurement qualifiers", () => {
  assert.equal(
    formatMeasurement(
      {
        value: 10,
        qualifier: "greater-than",
      },
      "s",
    ),
    ">10 s",
  );
});

test("Format estimated measurements", () => {
  assert.equal(
    formatMeasurement(
      {
        value: 100,
        estimated: true,
      },
      "keV",
    ),
    "100 keV (estimated)",
  );
});

// Half-life formatting

test("Format radioactive half-life", () => {
  assert.equal(
    formatHalfLife(
      repository.getGroundState(54, 135),
    ),
    "9.14 h",
  );
});

test("Format stable nuclide", () => {
  assert.equal(
    formatHalfLife(
      repository.getGroundState(54, 132),
    ),
    "Stable",
  );
});

// Decay color calculations

test("Stable nuclide color status", () => {
  const result = getDecayColorSegments(
    repository.getGroundState(54, 132),
  );

  assert.equal(result.status, "stable");
  assert.equal(result.segments.length, 0);
});

test("Beta-minus decay color", () => {
  const result = getDecayColorSegments(
    repository.getGroundState(54, 135),
  );

  assert.equal(result.segments.length, 1);

  assert.equal(
    result.segments[0].category,
    "beta-minus",
  );

  assert.equal(result.segments[0].ratio, 1);
});

test("Multiple decay color proportions", () => {
  const result = getDecayColorSegments(
    repository.getNuclide(54, 135, 1),
  );

  const it = result.segments.find(
    segment => segment.category ===
      "isomeric-transition",
  );

  const beta = result.segments.find(
    segment => segment.category ===
      "beta-minus",
  );

  assert.ok(it);
  assert.ok(beta);

  assert.ok(
    Math.abs(it.ratio - 0.994) < 0.000001,
  );

  assert.ok(
    Math.abs(beta.ratio - 0.006) < 0.000001,
  );
});

test("Missing decay data is not invented", () => {
  const result = getDecayColorSegments({
    atomicNumber: 54,
    massNumber: 133,
    stateIndex: 2,
  });

  assert.equal(result.status, "unavailable");
  assert.equal(result.segments.length, 0);
});

test("Incomplete branching ratios", () => {
  const result = getDecayColorSegments({
    atomicNumber: 54,
    massNumber: 135,
    stateIndex: 0,
    decayCoverage: "partial",
    decays: [
      {
        mode: "beta-minus",
        branchingRatio: { value: 0.7 },
      },
    ],
  });

  assert.equal(
    result.status,
    "partial-proportional",
  );

  assert.ok(
    result.segments.some(
      segment =>
        segment.category === "unallocated",
    ),
  );
});

test("Reject invalid branching ratio totals", () => {
  const result = getDecayColorSegments({
    atomicNumber: 54,
    massNumber: 135,
    stateIndex: 0,
    decays: [
      {
        mode: "alpha",
        branchingRatio: { value: 0.8 },
      },
      {
        mode: "beta-minus",
        branchingRatio: { value: 0.7 },
      },
    ],
  });

  assert.equal(result.status, "unavailable");
});

// Validate all generated color segments

test("Color segment integrity for all nuclear states", () => {
  for (const state of dataset.nuclides) {
    const result = getDecayColorSegments(state);

    if (result.segments.length === 0) {
      continue;
    }

    const total = result.segments.reduce(
      (sum, segment) => sum + segment.ratio,
      0,
    );

    assert.ok(
      Math.abs(total - 1) < 0.000001,
    );

    assert.equal(
      result.segments[0].startPercent,
      0,
    );

    assert.equal(
      result.segments.at(-1).endPercent,
      100,
    );

    let previousEnd = 0;

    for (const segment of result.segments) {
      assert.ok(segment.ratio > 0);

      assert.ok(
        Math.abs(
          segment.startPercent - previousEnd,
        ) < 0.000001,
      );

      assert.ok(
        segment.endPercent >= segment.startPercent,
      );

      previousEnd = segment.endPercent;
    }
  }
});
