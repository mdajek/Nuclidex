import type {
    NuclearDataRepository
} from "../data/nuclearDataRepository.js";

import type {
    Nuclide
} from "../types/nuclide.js";

import type {
    Decay,
    DecayMode
} from "../types/decay.js";

import {
    calculateDaughterNuclide
} from "../importers/livechart/liveChartDecayMapper.js";

interface EquationVariant {
    incoming: string[];
    outgoing: string[];
}

function variant(
    outgoing: string[] = [],
    incoming: string[] = []
): EquationVariant {
    return {
        incoming,
        outgoing
    };
}

const DECAY_EQUATIONS: Record<
    DecayMode,
    EquationVariant[]
> = {
    "alpha": [
        variant(["⁴₂He"])
    ],

    "beta-minus": [
        variant(["e⁻", "ν̄ₑ"])
    ],

    "beta-plus": [
        variant(["e⁺", "νₑ"])
    ],

    "electron-capture": [
        variant(["νₑ"], ["e⁻"])
    ],

    "double-beta-minus": [
        variant(["2e⁻", "2ν̄ₑ"])
    ],

    "double-beta-plus": [
        variant(["2e⁺", "2νₑ"])
    ],

    "double-electron-capture": [
        variant(["2νₑ"], ["2e⁻"])
    ],

    "double-beta-plus-family": [
        variant(["2e⁺", "2νₑ"]),
        variant(["e⁺", "2νₑ"], ["e⁻"]),
        variant(["2νₑ"], ["2e⁻"])
    ],

    "electron-capture-beta-plus": [
        variant(["νₑ"], ["e⁻"]),
        variant(["e⁺", "νₑ"])
    ],

    "electron-capture-beta-plus-combined": [
        variant(["e⁺", "2νₑ"], ["e⁻"])
    ],

    "proton-emission": [
        variant(["¹₁p"])
    ],

    "neutron-emission": [
        variant(["¹₀n"])
    ],

    "two-proton-emission": [
        variant(["2(¹₁p)"])
    ],

    "two-neutron-emission": [
        variant(["2(¹₀n)"])
    ],

    "beta-delayed-neutron": [
        variant(["e⁻", "ν̄ₑ", "¹₀n"])
    ],

    "beta-delayed-two-neutrons": [
        variant(["e⁻", "ν̄ₑ", "2(¹₀n)"])
    ],

    "beta-delayed-proton": [
        variant(["e⁺", "νₑ", "¹₁p"])
    ],

    "electron-capture-delayed-proton": [
        variant(["νₑ", "¹₁p"], ["e⁻"])
    ],

    "isomeric-transition": [
        variant()
    ],

    "spontaneous-fission": [],

    "cluster-decay": [],

    "unknown": []
};

// Create standard nuclear notation

function createNuclearNotation(
    atomicNumber: number,
    massNumber: number,
    symbol: string,
    stateSuffix: string = ""
): HTMLElement {

    const notation = document.createElement("span");

    notation.className = "decay-equation-nuclide";

    const mass = document.createElement("sup");
    const atomic = document.createElement("sub");
    const element = document.createElement("span");

    mass.className = "decay-equation-mass";
    atomic.className = "decay-equation-atomic";
    element.className = "decay-equation-symbol";

    mass.textContent = `${massNumber}${stateSuffix}`;
    atomic.textContent = String(atomicNumber);
    element.textContent = symbol;

    notation.append(
        mass,
        atomic,
        element
    );

    return notation;
}

// Resolve element symbols

function getElementSymbol(
    repository: NuclearDataRepository,
    atomicNumber: number,
    massNumber: number
): string {

    const basicNuclide =
        repository.getBasicNuclide(
            atomicNumber,
            massNumber
        );

    if (basicNuclide !== undefined) {
        return basicNuclide.symbol;
    }

    const sameElement =
        repository.getAllBasicNuclides().find(
            nuclide =>
                nuclide.atomicNumber === atomicNumber
        );

    return sameElement?.symbol ?? "X";
}

// Format nuclear state suffixes

function getStateSuffix(
    repository: NuclearDataRepository,
    atomicNumber: number,
    massNumber: number,
    stateIndex: number | undefined
): string {

    if (
        stateIndex === undefined ||
        stateIndex === 0
    ) {
        return "";
    }

    const isomers = repository.getIsomers(
        atomicNumber,
        massNumber
    );

    if (
        isomers.length === 1 &&
        stateIndex === 1
    ) {
        return "m";
    }

    return `m${stateIndex}`;
}

// Create an equation operator or particle

function createToken(
    value: string
): HTMLSpanElement {

    const token = document.createElement("span");

    token.className = "decay-equation-token";
    token.textContent = value;

    return token;
}

// Append particles to an equation

function appendParticles(
    equation: HTMLElement,
    particles: string[]
): void {

    for (const particle of particles) {

        equation.append(
            createToken("+"),
            createToken(particle)
        );
    }
}

// Add an explanatory note

function addNote(
    container: HTMLElement,
    value: string
): void {

    const note = document.createElement("p");

    note.className = "decay-equation-note";
    note.textContent = value;

    container.appendChild(note);
}

// Create nuclear decay equations

export function createDecayEquation(
    parent: Nuclide,
    decay: Decay,
    repository: NuclearDataRepository
): HTMLElement {

    const container = document.createElement("div");

    container.className = "decay-equation-container";

    const title = document.createElement("div");

    title.className = "decay-equation-title";
    title.textContent = "Nuclear decay equation";

    container.appendChild(title);

    const variants = DECAY_EQUATIONS[decay.mode];

    // Handle decays without complete product data

    if (variants.length === 0) {

        if (decay.mode === "spontaneous-fission") {

            addNote(
                container,
                "Fission fragments and neutron multiplicity are not specified."
            );

        } else if (decay.mode === "cluster-decay") {

            addNote(
                container,
                "Complete cluster-decay product data is unavailable."
            );

        } else {

            addNote(
                container,
                "Nuclear decay equation is unavailable."
            );
        }

        return container;
    }

    // Resolve the daughter nuclide

    let expectedDaughter;

    try {

        expectedDaughter = calculateDaughterNuclide(
            decay.mode,
            parent.atomicNumber,
            parent.massNumber
        );

    } catch {

        addNote(
            container,
            "Invalid daughter nuclide coordinates."
        );

        return container;
    }

    const daughter =
        decay.daughter ?? expectedDaughter;

    if (daughter === undefined) {

        addNote(
            container,
            "Daughter nuclide is not specified."
        );

        return container;
    }

    // Validate nuclear transformation coordinates

    if (
        expectedDaughter !== undefined &&
        (
            daughter.atomicNumber !==
                expectedDaughter.atomicNumber ||

            daughter.massNumber !==
                expectedDaughter.massNumber
        )
    ) {

        addNote(
            container,
            "Reported daughter coordinates are inconsistent with the decay mode."
        );

        return container;
    }

    const parentSymbol = getElementSymbol(
        repository,
        parent.atomicNumber,
        parent.massNumber
    );

    const daughterSymbol = getElementSymbol(
        repository,
        daughter.atomicNumber,
        daughter.massNumber
    );

    const parentSuffix = getStateSuffix(
        repository,
        parent.atomicNumber,
        parent.massNumber,
        parent.stateIndex
    );

    let daughterSuffix = getStateSuffix(
        repository,
        daughter.atomicNumber,
        daughter.massNumber,
        daughter.stateIndex
    );

    if (
        decay.mode === "isomeric-transition" &&
        (
            daughter.stateIndex === undefined ||
            daughter.stateIndex === parent.stateIndex
        )
    ) {
        daughterSuffix = "?";
    }

    // Create individual equation variants

    for (const equationVariant of variants) {

        const equation = document.createElement("div");

        equation.className = "decay-equation";

        equation.appendChild(
            createNuclearNotation(
                parent.atomicNumber,
                parent.massNumber,
                parentSymbol,
                parentSuffix
            )
        );

        appendParticles(
            equation,
            equationVariant.incoming
        );

        equation.appendChild(
            createToken("→")
        );

        equation.appendChild(
            createNuclearNotation(
                daughter.atomicNumber,
                daughter.massNumber,
                daughterSymbol,
                daughterSuffix
            )
        );

        appendParticles(
            equation,
            equationVariant.outgoing
        );

        container.appendChild(equation);
    }

    // Describe unresolved decay information

    if (variants.length > 1) {

        addNote(
            container,
            "Alternative decay channels. Individual contributions are not resolved."
        );
    }

    if (decay.mode === "isomeric-transition") {

        addNote(
            container,
            "Isomeric transition (gamma emission or internal conversion)."
        );
    }

    if (
        daughter.stateIndex === undefined ||
        daughterSuffix === "?"
    ) {

        addNote(
            container,
            "Final nuclear state is not specified."
        );
    }

    if (daughterSymbol === "X") {

        addNote(
            container,
            "Element symbol is unavailable in the nuclide index."
        );
    }

    return container;
}