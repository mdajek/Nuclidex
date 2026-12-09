import type {
    Nuclide
} from "../types/nuclide.js";

import type {
    EnergyLevel
} from "../types/energyLevel.js";

import type {
    DiscoveredIsotope
} from "./livechart/liveChartIsotopeDiscovery.js";

import type {
    IsomerAssignment
} from "./livechart/liveChartIsomerMapper.js";

import type {
    NubaseState
} from "./nubase/nubaseParser.js";

import type {
    MeasurementIntegrationIssue
} from "./isomerMeasurementMerger.js";

import {
    mapLiveChartGroundState
} from "./livechart/liveChartNuclideMapper.js";

import {
    mapLiveChartIsomers
} from "./livechart/liveChartIsomerMapper.js";

import {
    matchNubaseIsomer
} from "./nubase/nubaseIsomerMatcher.js";

import {
    mapNubaseStandaloneIsomer
} from "./nubase/nubaseStandaloneIsomerMapper.js";

import {
    mergeMatchedIsomer
} from "./isomerMerger.js";

import {
    NUBASE_VERSION
} from "./nubase/nubaseClient.js";

// Reviewed assignments for the xenon prototype
const APPROVED_MATCHES = new Map<string, number>([
    ["113Xem", 3],
    ["123Xem", 3],
    ["125Xem", 2],
    ["125Xen", 4],
    ["127Xem", 2],
    ["128Xem", 72],
    ["129Xem", 2],
    ["131Xem", 2],
    ["132Xem", 30],
    ["133Xem", 1],
    ["134Xem", 7],
    ["134Xen", 29],
    ["135Xem", 2],
    ["136Xem", 3]
]);

const APPROVED_STANDALONE = new Set([
    "133Xen"
]);

export interface XenonDatasetBuildResult {
    nuclides: Nuclide[];
    energyLevels: EnergyLevel[];
    issues: MeasurementIntegrationIssue[];
}

export function buildXenonDataset(
    isotopes: readonly DiscoveredIsotope[],
    levelsByMass: ReadonlyMap<number, EnergyLevel[]>,
    nubaseStates: readonly NubaseState[]
): XenonDatasetBuildResult {

    const nuclides: Nuclide[] = [];
    const energyLevels: EnergyLevel[] = [];

    const issues: MeasurementIntegrationIssue[] = [];

    const processedStates = new Set<string>();

    for (const isotope of isotopes) {

        if (isotope.atomicNumber !== 54) {
            throw new Error(
                "Expected a xenon isotope."
            );
        }

        const massNumber = isotope.massNumber;

        const groundState = mapLiveChartGroundState(
            isotope.groundStateRow
        );

        const levels = levelsByMass.get(massNumber);

        if (levels === undefined) {
            throw new Error(
                `Missing energy levels for Xe-${massNumber}.`
            );
        }

        const states = nubaseStates.filter(
            state => state.massNumber === massNumber
        );

        const assignments: IsomerAssignment[] = [];

        const matchedStates = new Map<number, NubaseState>();

        const standaloneStates: NubaseState[] = [];

        // Verify previously reviewed isomer assignments
        for (const state of states) {

            if (
                state.atomicNumber !== 54 ||
                state.classification !== "isomer"
            ) {
                throw new Error(
                    `Unexpected state: ${state.designation}`
                );
            }

            if (processedStates.has(state.designation)) {
                throw new Error(
                    `Duplicate state: ${state.designation}`
                );
            }

            const match = matchNubaseIsomer(
                state,
                levels
            );

            if (
                APPROVED_STANDALONE.has(
                    state.designation
                )
            ) {
                if (match.status !== "unmatched") {
                    throw new Error(
                        `Standalone state requires review: ${state.designation}`
                    );
                }

                standaloneStates.push(state);

                processedStates.add(state.designation);

                continue;
            }

            const approvedLevel = APPROVED_MATCHES.get(
                state.designation
            );

            if (
                approvedLevel === undefined ||
                match.status !== "candidate" ||
                match.candidates.length !== 1 ||
                match.candidates[0]!.level.levelIndex !==
                    approvedLevel
            ) {
                throw new Error(
                    `Isomer assignment requires review: ${state.designation}`
                );
            }

            if (matchedStates.has(state.sourceStateCode)) {
                throw new Error(
                    `Duplicate state index: ${state.designation}`
                );
            }

            assignments.push({
                levelIndex: approvedLevel,
                stateIndex: state.sourceStateCode
            });

            matchedStates.set(
                state.sourceStateCode,
                state
            );

            processedStates.add(state.designation);
        }

        // Map LiveChart nuclear states
        const mapped = mapLiveChartIsomers(
            groundState,
            levels,
            assignments
        );

        energyLevels.push(...mapped.energyLevels);

        // Integrate matched isomers
        for (const nuclide of mapped.nuclides) {

            if (nuclide.stateIndex === 0) {
                nuclides.push(nuclide);
                continue;
            }

            const state = matchedStates.get(
                nuclide.stateIndex
            );

            if (state === undefined) {
                throw new Error(
                    `Missing NUBASE state for Xe-${massNumber}.`
                );
            }

            const result = mergeMatchedIsomer(
                nuclide,
                state
            );

            // Preserve record-level provenance
            result.nuclide.sources = [
                ...(result.nuclide.sources ?? []),
                {
                    sourceId: `nubase-${NUBASE_VERSION}`,
                    fieldGroup: "states",
                    recordId: state.designation,
                    version: NUBASE_VERSION
                }
            ];

            nuclides.push(result.nuclide);
            issues.push(...result.issues);
        }

        // Map standalone NUBASE isomers
        for (const state of standaloneStates) {

            const result =
                mapNubaseStandaloneIsomer(state);

            nuclides.push(result.nuclide);
            issues.push(...result.issues);
        }
    }

    // Ensure every supplied NUBASE state was processed
    if (processedStates.size !== nubaseStates.length) {
        throw new Error(
            "Not all NUBASE states were processed."
        );
    }

    // Ensure previously reviewed states are still present
    for (const designation of [
        ...APPROVED_MATCHES.keys(),
        ...APPROVED_STANDALONE
    ]) {
        if (!processedStates.has(designation)) {
            throw new Error(
                `Missing reviewed state: ${designation}`
            );
        }
    }

    // Sort nuclear states
    nuclides.sort(
        (a, b) =>
            a.massNumber - b.massNumber ||
            a.stateIndex - b.stateIndex
    );

    // Sort energy levels
    energyLevels.sort(
        (a, b) =>
            a.massNumber - b.massNumber ||
            a.levelIndex - b.levelIndex
    );

    return {
        nuclides,
        energyLevels,
        issues
    };
}