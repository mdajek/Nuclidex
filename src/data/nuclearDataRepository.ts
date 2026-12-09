import type {
    BasicNuclide
} from "../types/basicNuclide.js";

import type {
    Nuclide
} from "../types/nuclide.js";

import type {
    EnergyLevel
} from "../types/energyLevel.js";

import type {
    NuclearDataset
} from "../types/dataset.js";

import type {
    NuclideIndex
} from "../types/nuclideIndex.js";

export class NuclearDataRepository {

    private readonly basicNuclides =
        new Map<string, BasicNuclide>();

    private readonly nuclearStates =
        new Map<string, Nuclide>();

    private readonly isomersByNuclide =
        new Map<string, Nuclide[]>();

    private readonly levelsByNuclide =
        new Map<string, EnergyLevel[]>();

    private readonly energyLevels =
        new Map<string, EnergyLevel>();

    constructor(
        index: NuclideIndex,
        dataset: NuclearDataset
    ) {

        // Index basic nuclides
        for (const nuclide of index.nuclides) {

            const key = this.createNuclideKey(
                nuclide.atomicNumber,
                nuclide.massNumber
            );

            this.basicNuclides.set(
                key,
                nuclide
            );
        }

        // Index nuclear states
        for (const nuclide of dataset.nuclides) {

            const key = this.createNuclideKey(
                nuclide.atomicNumber,
                nuclide.massNumber
            );

            const stateKey = this.createStateKey(
                nuclide.atomicNumber,
                nuclide.massNumber,
                nuclide.stateIndex
            );

            this.nuclearStates.set(
                stateKey,
                nuclide
            );

            // Group isomers by nuclide
            if (nuclide.stateIndex > 0) {

                const isomers =
                    this.isomersByNuclide.get(key)
                    ?? [];

                isomers.push(nuclide);

                this.isomersByNuclide.set(
                    key,
                    isomers
                );
            }
        }

        // Index energy levels
        for (const level of dataset.energyLevels) {

            const key = this.createNuclideKey(
                level.atomicNumber,
                level.massNumber
            );

            const levelKey = this.createStateKey(
                level.atomicNumber,
                level.massNumber,
                level.levelIndex
            );

            this.energyLevels.set(
                levelKey,
                level
            );

            const levels =
                this.levelsByNuclide.get(key)
                ?? [];

            levels.push(level);

            this.levelsByNuclide.set(
                key,
                levels
            );
        }

        // Sort isomers
        for (const isomers of this.isomersByNuclide.values()) {

            isomers.sort(
                (a, b) =>
                    a.stateIndex - b.stateIndex
            );
        }

        // Sort energy levels
        for (const levels of this.levelsByNuclide.values()) {

            levels.sort(
                (a, b) =>
                    a.levelIndex - b.levelIndex
            );
        }
    }

    private createNuclideKey(
        atomicNumber: number,
        massNumber: number
    ): string {

        return `${atomicNumber}:${massNumber}`;
    }

    private createStateKey(
        atomicNumber: number,
        massNumber: number,
        stateIndex: number
    ): string {

        return `${atomicNumber}:${massNumber}:${stateIndex}`;
    }

    public getAllBasicNuclides():
        readonly BasicNuclide[] {

        return Array.from(
            this.basicNuclides.values()
        );
    }

    public getBasicNuclide(
        atomicNumber: number,
        massNumber: number
    ): BasicNuclide | undefined {

        return this.basicNuclides.get(
            this.createNuclideKey(
                atomicNumber,
                massNumber
            )
        );
    }

    public getNuclide(
        atomicNumber: number,
        massNumber: number,
        stateIndex: number = 0
    ): Nuclide | undefined {

        return this.nuclearStates.get(
            this.createStateKey(
                atomicNumber,
                massNumber,
                stateIndex
            )
        );
    }

    public getGroundState(
        atomicNumber: number,
        massNumber: number
    ): Nuclide | undefined {

        return this.getNuclide(
            atomicNumber,
            massNumber,
            0
        );
    }

    public getIsomers(
        atomicNumber: number,
        massNumber: number
    ): readonly Nuclide[] {

        return this.isomersByNuclide.get(
            this.createNuclideKey(
                atomicNumber,
                massNumber
            )
        ) ?? [];
    }

    public getEnergyLevels(
        atomicNumber: number,
        massNumber: number
    ): readonly EnergyLevel[] {

        return this.levelsByNuclide.get(
            this.createNuclideKey(
                atomicNumber,
                massNumber
            )
        ) ?? [];
    }

    public getEnergyLevel(
        atomicNumber: number,
        massNumber: number,
        levelIndex: number
    ): EnergyLevel | undefined {

        return this.energyLevels.get(
            this.createStateKey(
                atomicNumber,
                massNumber,
                levelIndex
            )
        );
    }

    public hasDetailedData(
        atomicNumber: number,
        massNumber: number
    ): boolean {

        return this.getGroundState(
            atomicNumber,
            massNumber
        ) !== undefined;
    }
}