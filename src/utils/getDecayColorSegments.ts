
import type { Nuclide } from "../types/nuclide.js";
import type { Measurement } from "../types/measurement.js";
import type { DecayColorCategory } from "./getDecayColorCategory.js";

import { getDecayColorCategory } from "./getDecayColorCategory.js";

// Numerical tolerance

const RATIO_TOLERANCE = 0.000001;

// Visual color segment categories

export type DecayColorSegmentCategory =
  | DecayColorCategory
  | "unallocated";

// Definition of an individual color segment

export interface DecayColorSegment {
  category: DecayColorSegmentCategory;
  ratio: number;
  startPercent: number;
  endPercent: number;
}

// Possible calculation statuses

export type DecayColorStatus =
  | "stable"
  | "proportional"
  | "reported-single"
  | "reported-proportional"
  | "partial-proportional"
  | "unavailable";

// Calculation result

export interface DecayColorResult {
  status: DecayColorStatus;
  segments: DecayColorSegment[];
}

// Create an unavailable result

function createUnavailableResult(): DecayColorResult {
  return {
    status: "unavailable",
    segments: [],
  };
}

// Validate a branching ratio

function getValidRatio(
  measurement: Measurement | undefined,
): number | undefined {
  if (
    measurement === undefined ||
    measurement.qualifier !== undefined ||
    measurement.estimated === true
  ) {
    return undefined;
  }

  const ratio = measurement.value;

  if (
    !Number.isFinite(ratio) ||
    ratio < 0 ||
    ratio > 1
  ) {
    return undefined;
  }

  return ratio;
}

// Generate percentage boundaries

function createSegments(
  ratios: Map<DecayColorSegmentCategory, number>,
  totalRatio: number,
): DecayColorSegment[] {
  const sortedRatios = [...ratios.entries()].sort(
    (a, b) => {
      if (a[0] === "unallocated") {
        return 1;
      }

      if (b[0] === "unallocated") {
        return -1;
      }

      return b[1] - a[1];
    },
  );

  const segments: DecayColorSegment[] = [];

  let currentPercent = 0;

  for (const [category, ratio] of sortedRatios) {
    if (ratio === 0) {
      continue;
    }

    const normalizedRatio = ratio / totalRatio;
    const startPercent = currentPercent;

    currentPercent += normalizedRatio * 100;

    segments.push({
      category,
      ratio: normalizedRatio,
      startPercent,
      endPercent: currentPercent,
    });
  }

  const lastSegment = segments[segments.length - 1];

  if (lastSegment) {
    lastSegment.endPercent = 100;
  }

  return segments;
}

// Resolve overlapping beta-minus and delayed-neutron modes

function resolveBetaDelayedNeutron(
  nuclide: Nuclide,
): DecayColorResult | undefined {
  const decays = nuclide.decays;

  if (!decays || decays.length !== 2) {
    return undefined;
  }

  const betaDecay = decays.find(
    decay => decay.mode === "beta-minus",
  );

  const neutronDecay = decays.find(
    decay => decay.mode === "beta-delayed-neutron",
  );

  if (!betaDecay || !neutronDecay) {
    return undefined;
  }

  const betaSource = betaDecay.branchingRatio?.source;
  const neutronSource = neutronDecay.branchingRatio?.source;

  if (
    !betaSource ||
    !neutronSource ||
    betaSource.sourceId !== "iaea-livechart" ||
    neutronSource.sourceId !== "iaea-livechart" ||
    betaSource.recordId !== neutronSource.recordId ||
    betaSource.fieldGroup !== neutronSource.fieldGroup ||
    betaSource.ensdfPublicationCutoff !==
      neutronSource.ensdfPublicationCutoff
  ) {
    return undefined;
  }

  const betaRatio = getValidRatio(
    betaDecay.branchingRatio,
  );

  const neutronRatio = getValidRatio(
    neutronDecay.branchingRatio,
  );

  if (
    betaRatio !== 1 ||
    neutronRatio === undefined ||
    neutronRatio <= 0 ||
    neutronRatio > betaRatio
  ) {
    return undefined;
  }

  const betaOnlyRatio = betaRatio - neutronRatio;

  const ratios = new Map<
    DecayColorSegmentCategory,
    number
  >();

  ratios.set("beta-minus", betaOnlyRatio);
  ratios.set("beta-delayed-neutron", neutronRatio);

  return {
    status: "reported-proportional",
    segments: createSegments(ratios, 1),
  };
}

// Detect potentially overlapping decay modes

function hasOverlappingDecayModes(nuclide: Nuclide): boolean {
  const modes = new Set(
    nuclide.decays?.map(decay => decay.mode) ?? [],
  );

  const hasBetaMinusOverlap =
    modes.has("beta-minus") &&
    (
      modes.has("beta-delayed-neutron") ||
      modes.has("beta-delayed-two-neutrons")
    );

  const hasBetaPlusFamily =
    modes.has("beta-plus") ||
    modes.has("electron-capture") ||
    modes.has("electron-capture-beta-plus") ||
    modes.has("electron-capture-beta-plus-combined");

  const hasDelayedProton =
    modes.has("beta-delayed-proton") ||
    modes.has("electron-capture-delayed-proton");

  const hasCombinedMode =
    modes.has("electron-capture-beta-plus") ||
    modes.has("electron-capture-beta-plus-combined");

  const hasCombinedOverlap =
    hasCombinedMode &&
    (
      modes.has("beta-plus") ||
      modes.has("electron-capture")
    );

  const hasDoubleBetaFamilyOverlap =
    modes.has("double-beta-plus-family") &&
    (
      modes.has("double-beta-plus") ||
      modes.has("double-electron-capture") ||
      modes.has("electron-capture-beta-plus")
    );

  return (
    hasBetaMinusOverlap ||
    (hasBetaPlusFamily && hasDelayedProton) ||
    hasCombinedOverlap ||
    hasDoubleBetaFamilyOverlap
  );
}

// Calculate decay color segments

export function getDecayColorSegments(
  nuclide: Nuclide,
): DecayColorResult {

  // Stable nuclides

  if (nuclide.stability === "stable") {
    return {
      status: "stable",
      segments: [],
    };
  }

  // Missing decay data

  const decays = nuclide.decays;

  if (!decays || decays.length === 0) {
    return createUnavailableResult();
  }

  // Resolve supported overlapping decay modes

  const resolvedResult = resolveBetaDelayedNeutron(nuclide);

  if (resolvedResult !== undefined) {
    return resolvedResult;
  }

  // Reject unsupported overlapping decay modes

  if (hasOverlappingDecayModes(nuclide)) {
    return createUnavailableResult();
  }

  // Unknown modes cannot be safely combined

  if (decays.some(decay => decay.mode === "unknown")) {
    return createUnavailableResult();
  }

  // Group known branching ratios

  const ratios = new Map<
    DecayColorSegmentCategory,
    number
  >();

  let totalRatio = 0;
  let hasMissingRatios = false;

  for (const decay of decays) {
    const ratio = getValidRatio(decay.branchingRatio);

    if (ratio === undefined) {
      hasMissingRatios = true;
      continue;
    }

    if (ratio === 0) {
      continue;
    }

    const category = getDecayColorCategory(decay.mode);
    const previousRatio = ratios.get(category) ?? 0;

    ratios.set(category, previousRatio + ratio);

    totalRatio += ratio;
  }

  // No usable positive branching ratios

  if (totalRatio <= 0) {
    return createUnavailableResult();
  }

  // Reject excessive ratio totals

  if (totalRatio > 1 + RATIO_TOLERANCE) {
    return createUnavailableResult();
  }

  // Handle partially known proportions

  if (totalRatio < 1 - RATIO_TOLERANCE) {

    // Complete numerical data should not have a large deficit

    if (
      nuclide.decayCoverage === "complete" &&
      !hasMissingRatios
    ) {
      return createUnavailableResult();
    }

    const unallocatedRatio = 1 - totalRatio;

    ratios.set("unallocated", unallocatedRatio);

    return {
      status: "partial-proportional",
      segments: createSegments(ratios, 1),
    };
  }

  // Do not conceal additional channels with missing ratios

  if (hasMissingRatios) {
    return createUnavailableResult();
  }

  // Determine the calculation status

  let status: DecayColorStatus;

  if (nuclide.decayCoverage === "complete") {
    status = "proportional";
  } else if (decays.length === 1) {
    status = "reported-single";
  } else {
    status = "reported-proportional";
  }

  return {
    status,
    segments: createSegments(ratios, totalRatio),
  };
}