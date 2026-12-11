
import type { BasicNuclide } from "./basicNuclide.js";
import type { Nuclide } from "./nuclide.js";

export type NuclearStateType =
  | "ground-state"
  | "isomer";

export type NuclideDataStatus =
  | "detailed"
  | "basic-only";

export interface NuclideSelection {
  readonly atomicNumber: number;
  readonly neutronNumber: number;
  readonly massNumber: number;
  readonly symbol: string;

  readonly stateIndex: number;
  readonly stateType: NuclearStateType;

  readonly dataStatus: NuclideDataStatus;

  readonly basicNuclide: BasicNuclide;
  readonly nuclearState: Nuclide | undefined;
}

// Nuclide selection event

export type NuclideSelectionEvent =
  CustomEvent<NuclideSelection>;

declare global {
  interface HTMLElementEventMap {
    "nuclide-selected": NuclideSelectionEvent;
  }
}
