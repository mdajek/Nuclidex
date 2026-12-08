import type { Measurement } from "./measurement.js";

export type DecayMode =
    | "alpha"
    | "beta-minus"
    | "beta-plus"
    | "electron-capture"
    | "double-beta-minus"
    | "double-beta-plus"
    | "double-electron-capture"
    | "electron-capture-beta-plus"
    | "proton-emission"
    | "neutron-emission"
    | "two-proton-emission"
    | "two-neutron-emission"
    | "beta-delayed-neutron"
    | "beta-delayed-proton"
    | "isomeric-transition"
    | "spontaneous-fission"
    | "cluster-decay"
    | "unknown";

export interface DaughterNuclide {
    atomicNumber: number;
    massNumber: number;
    stateIndex?: number;
}

export interface Decay {
    mode: DecayMode;
    sourceMode?: string;
    branchingRatio?: Measurement;
    qValueKeV?: Measurement;
    daughter?: DaughterNuclide;
}