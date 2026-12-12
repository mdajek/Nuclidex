
import type { Nuclide } from "../types/nuclide.js";
import type { BasicNuclide } from "../types/basicNuclide.js";

import type {
    Decay,
    DaughterNuclide
} from "../types/decay.js";

import type {
    NuclearDataRepository
} from "../data/nuclearDataRepository.js";

import type {
    DecayChainNode,
    DecayChainNodeStatus
} from "./decayChainTypes.js";

import {
    getDecayTargets
} from "../visualization/getDecayTargets.js";


export interface ResolvedDaughter {

    decay: Decay;

    node: DecayChainNode | undefined;
}


export function getDecayChainNodeId(
    reference: DaughterNuclide
): string {

    const stateIndex = reference.stateIndex ?? "?";

    return `${reference.atomicNumber}:${reference.massNumber}:${stateIndex}`;
}


function getDecayChainNodeStatus(
    reference: DaughterNuclide,
    nuclearState: Nuclide | undefined
): DecayChainNodeStatus {

    if (reference.stateIndex === undefined) {
        return "unresolved-state";
    }

    if (nuclearState === undefined) {
        return "missing-data";
    }

    return nuclearState.stability ?? "unknown-stability";
}


export function createDecayChainNode(
    reference: DaughterNuclide,
    basicNuclide: BasicNuclide | undefined,
    nuclearState: Nuclide | undefined
): DecayChainNode {

    const node: DecayChainNode = {
        id: getDecayChainNodeId(reference),
        reference,
        status: getDecayChainNodeStatus(
            reference,
            nuclearState
        )
    };

    if (basicNuclide !== undefined) {
        node.basicNuclide = basicNuclide;
    }

    if (nuclearState !== undefined) {
        node.nuclearState = nuclearState;
    }

    return node;
}


function resolveIsomericTransition(
    parent: Nuclide,
    decay: Decay,
    repository: NuclearDataRepository
): ResolvedDaughter {

    if (parent.stateIndex === 0) {
        return {
            decay,
            node: undefined
        };
    }

    const reference: DaughterNuclide = {
        atomicNumber: parent.atomicNumber,
        massNumber: parent.massNumber
    };

    const daughter = decay.daughter;

    if (
        daughter !== undefined &&
        daughter.atomicNumber === parent.atomicNumber &&
        daughter.massNumber === parent.massNumber &&
        daughter.stateIndex !== undefined &&
        Number.isSafeInteger(daughter.stateIndex) &&
        daughter.stateIndex >= 0 &&
        daughter.stateIndex !== parent.stateIndex
    ) {
        reference.stateIndex = daughter.stateIndex;
    }

    const basicNuclide = repository.getBasicNuclide(
        reference.atomicNumber,
        reference.massNumber
    );

    const nuclearState =
        reference.stateIndex !== undefined
            ? repository.getNuclide(
                reference.atomicNumber,
                reference.massNumber,
                reference.stateIndex
            )
            : undefined;

    return {
        decay,
        node: createDecayChainNode(
            reference,
            basicNuclide,
            nuclearState
        )
    };
}


function getSupplementaryIsomericDecay(
    parent: Nuclide
): Decay | undefined {

    if (parent.stateIndex === 0) {
        return undefined;
    }

    const entries = (parent.decayReports ?? [])
        .flatMap(report => report.entries)
        .filter(entry =>
            entry.kind === "decay" &&
            entry.mode === "isomeric-transition" &&
            (
                entry.status === "reported" ||
                entry.status === "unknown-intensity"
            )
        );

    if (entries.length !== 1) {
        return undefined;
    }

    const entry = entries[0];

    if (entry === undefined) {
        return undefined;
    }

    const decay: Decay = {
        mode: "isomeric-transition",
        sourceMode: entry.sourceMode,

        daughter: {
            atomicNumber: parent.atomicNumber,
            massNumber: parent.massNumber
        }
    };

    if (entry.intensity !== undefined) {
        decay.branchingRatio = entry.intensity;
    }

    return decay;
}


export function resolveDaughterNuclides(
    parent: Nuclide,
    repository: NuclearDataRepository
): ResolvedDaughter[] {

    const targets = getDecayTargets(
        parent,
        repository
    );

    const resolved = targets.map(target => {

        if (target.decay.mode === "isomeric-transition") {
            return resolveIsomericTransition(
                parent,
                target.decay,
                repository
            );
        }

        const node = target.daughter !== undefined
            ? createDecayChainNode(
                target.daughter,
                target.basicNuclide,
                target.nuclearState
            )
            : undefined;

        return {
            decay: target.decay,
            node
        };
    });

    const hasPrimaryIT = targets.some(
        target =>
            target.decay.mode === "isomeric-transition"
    );

    if (!hasPrimaryIT) {

        const supplementaryDecay =
            getSupplementaryIsomericDecay(parent);

        if (supplementaryDecay !== undefined) {

            resolved.push(
                resolveIsomericTransition(
                    parent,
                    supplementaryDecay,
                    repository
                )
            );
        }
    }

    return resolved;
}
