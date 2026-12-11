import type { NuclearDataRepository } from "../data/nuclearDataRepository.js";
import type { Nuclide } from "../types/nuclide.js";
import type { Decay, DaughterNuclide } from "../types/decay.js";
import type { BasicNuclide } from "../types/basicNuclide.js";

import {
    calculateDaughterNuclide
} from "../importers/livechart/liveChartDecayMapper.js";

export interface DecayTarget {
    decay: Decay;
    daughter: DaughterNuclide | undefined;
    basicNuclide: BasicNuclide | undefined;
    nuclearState: Nuclide | undefined;
}

export function getDecayTargets(
    parent: Nuclide,
    repository: NuclearDataRepository
): DecayTarget[] {

    return (parent.decays ?? []).map(decay => {

        const daughter =
            decay.daughter ??
            calculateDaughterNuclide(
                decay.mode,
                parent.atomicNumber,
                parent.massNumber
            );

        const basicNuclide = daughter
            ? repository.getBasicNuclide(
                daughter.atomicNumber,
                daughter.massNumber
            )
            : undefined;

        const nuclearState =
            daughter !== undefined &&
            daughter.stateIndex !== undefined
                ? repository.getNuclide(
                    daughter.atomicNumber,
                    daughter.massNumber,
                    daughter.stateIndex
                )
                : undefined;

        return {
            decay,
            daughter,
            basicNuclide,
            nuclearState
        };
    });
}