import type { Nuclide } from "../../types/nuclide.js";
import type { EnergyLevel } from "../../types/energyLevel.js";

export interface IsomerAssignment {
    levelIndex: number;
    stateIndex: number;
}

export interface NuclideStateMapping {
    nuclides: Nuclide[];
    energyLevels: EnergyLevel[];
}

export function mapLiveChartIsomers(
    groundState: Nuclide,
    levels: EnergyLevel[],
    confirmedIsomers: readonly IsomerAssignment[]
): NuclideStateMapping {
    if (groundState.stateIndex !== 0) {
        throw new Error("Expected a ground state.");
    }

    const levelIndices = new Set<number>();

    // Validate energy levels
    for (const level of levels) {
        if (
            level.atomicNumber !== groundState.atomicNumber ||
            level.massNumber !== groundState.massNumber
        ) {
            throw new Error("Energy level belongs to another nuclide.");
        }

        if (levelIndices.has(level.levelIndex)) {
            throw new Error(
                `Duplicate energy level: ${level.levelIndex}`
            );
        }

        if (level.stateIndex !== undefined) {
            throw new Error("Energy level already assigned.");
        }

        levelIndices.add(level.levelIndex);
    }

    if (!levelIndices.has(0)) {
        throw new Error("Ground state energy level is missing.");
    }

    const assignments = new Map<number, number>([
        [0, 0]
    ]);

    const stateIndices = new Set<number>([0]);

    // Validate confirmed isomer assignments
    for (const assignment of confirmedIsomers) {
        const { levelIndex, stateIndex } = assignment;

        if (
            !Number.isSafeInteger(levelIndex) ||
            !Number.isSafeInteger(stateIndex) ||
            levelIndex <= 0 ||
            stateIndex <= 0
        ) {
            throw new Error("Invalid isomer assignment.");
        }

        if (!levelIndices.has(levelIndex)) {
            throw new Error(
                `Isomer energy level not found: ${levelIndex}`
            );
        }

        if (assignments.has(levelIndex)) {
            throw new Error("Duplicate isomer level assignment.");
        }

        if (stateIndices.has(stateIndex)) {
            throw new Error("Duplicate isomer state index.");
        }

        assignments.set(levelIndex, stateIndex);
        stateIndices.add(stateIndex);
    }

    // Create linked energy levels
    const energyLevels = levels.map(level => {
        const stateIndex = assignments.get(level.levelIndex);

        if (stateIndex === undefined) {
            return { ...level };
        }

        return {
            ...level,
            stateIndex
        };
    });

    // Create ground state record
    const nuclides: Nuclide[] = [
        {
            ...groundState,
            levelIndex: 0
        }
    ];

    // Create isomer records
    for (const level of energyLevels) {
        if (
            level.stateIndex === undefined ||
            level.stateIndex === 0
        ) {
            continue;
        }

        const {
            spinParityOrder: _spinParityOrder,
            ...nuclearState
        } = level;

        const isomer: Nuclide = {
            ...nuclearState,
            stateIndex: level.stateIndex
        };

        nuclides.push(isomer);
    }

    nuclides.sort(
        (a, b) => a.stateIndex - b.stateIndex
    );

    return {
        nuclides,
        energyLevels
    };
}