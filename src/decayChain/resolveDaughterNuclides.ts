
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


export function resolveDaughterNuclides(
    parent: Nuclide,
    repository: NuclearDataRepository
): ResolvedDaughter[] {

    const targets = getDecayTargets(
        parent,
        repository
    );

    return targets.map(target => {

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
}
