
import type { Nuclide } from "../types/nuclide.js";
import type { BasicNuclide } from "../types/basicNuclide.js";

import type {
    Decay,
    DaughterNuclide
} from "../types/decay.js";


export type DecayChainNodeStatus =
    | "stable"
    | "radioactive"
    | "unknown-stability"
    | "missing-data"
    | "unresolved-state";


export interface DecayChainNode {

    id: string;

    reference: DaughterNuclide;

    status: DecayChainNodeStatus;

    basicNuclide?: BasicNuclide;

    nuclearState?: Nuclide;
}


export interface DecayChainEdge {

    id: string;

    sourceId: string;

    targetId?: string;

    decay: Decay;
}


export interface DecayChainGraph {

    rootId: string;

    nodes: DecayChainNode[];

    edges: DecayChainEdge[];
}
