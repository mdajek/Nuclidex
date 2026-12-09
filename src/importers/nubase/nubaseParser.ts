export interface NubaseState {
    atomicNumber: number;
    massNumber: number;
    sourceStateCode: number;
    designation: string;
    stateSymbol: string;

    classification: "isomer" | "review";

    excitationEnergyRaw: string;
    excitationUncertaintyRaw: string;
    excitationOrigin: string;
    orderingFlags: string;

    halfLifeRaw: string;
    halfLifeUnit: string;
    halfLifeUncertaintyRaw: string;

    spinParityRaw: string;
    rawLine: string;
}

export function parseNubaseStates(
    text: string,
    targetAtomicNumber: number
): NubaseState[] {
    const states: NubaseState[] = [];

    const lines = text.split(/\r?\n/);

    for (const line of lines) {
        if (!line.trim() || line.trimStart().startsWith("#")) {
            continue;
        }

        if (!/^\d{3} \d{4}/.test(line)) {
            throw new Error("Invalid NUBASE record.");
        }

        const massNumber = Number(line.slice(0, 3));
        const atomicNumber = Number(line.slice(4, 7));
        const sourceStateCode = Number(line.slice(7, 8));

        if (atomicNumber !== targetAtomicNumber) {
            continue;
        }

        // Skip ground states
        if (sourceStateCode === 0) {
            continue;
        }

        const stateSymbol = line.slice(16, 17).trim();

        const classification =
            (sourceStateCode === 1 && stateSymbol === "m") ||
            (sourceStateCode === 2 && stateSymbol === "n")
                ? "isomer"
                : "review";

        const state: NubaseState = {
            atomicNumber,
            massNumber,
            sourceStateCode,

            designation: line.slice(11, 17).trim(),
            stateSymbol,
            classification,

            excitationEnergyRaw:
                line.slice(42, 54).trim(),

            excitationUncertaintyRaw:
                line.slice(54, 65).trim(),

            excitationOrigin:
                line.slice(65, 67).trim(),

            orderingFlags:
                line.slice(67, 69).trim(),

            halfLifeRaw:
                line.slice(69, 78).trim(),

            halfLifeUnit:
                line.slice(78, 80).trim(),

            halfLifeUncertaintyRaw:
                line.slice(81, 88).trim(),

            spinParityRaw:
                line.slice(88, 102).trim(),

            rawLine: line
        };

        states.push(state);
    }

    return states.sort(
        (a, b) =>
            a.massNumber - b.massNumber ||
            a.sourceStateCode - b.sourceStateCode
    );
}