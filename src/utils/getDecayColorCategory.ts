
import type { DecayMode } from "../types/decay.js";

// Available decay color categories

export type DecayColorCategory =
  | "alpha"
  | "beta-minus"
  | "beta-plus"
  | "electron-capture"
  | "double-beta-minus"
  | "double-beta-plus"
  | "double-electron-capture"
  | "double-beta-plus-family"
  | "electron-capture-beta-plus"
  | "electron-capture-beta-plus-combined"
  | "proton-emission"
  | "neutron-emission"
  | "beta-delayed-neutron"
  | "beta-delayed-proton"
  | "electron-capture-delayed-proton"
  | "isomeric-transition"
  | "spontaneous-fission"
  | "cluster-decay"
  | "unknown";

// Assign decay modes to color categories

const decayColorCategories: Record<DecayMode, DecayColorCategory> = {
  "alpha": "alpha",

  "beta-minus": "beta-minus",
  "beta-plus": "beta-plus",

  "electron-capture": "electron-capture",

  "double-beta-minus": "double-beta-minus",
  "double-beta-plus": "double-beta-plus",
  "double-electron-capture": "double-electron-capture",

  "double-beta-plus-family": "double-beta-plus-family",

  "electron-capture-beta-plus": "electron-capture-beta-plus",

  "electron-capture-beta-plus-combined":
    "electron-capture-beta-plus-combined",

  "proton-emission": "proton-emission",
  "two-proton-emission": "proton-emission",

  "neutron-emission": "neutron-emission",
  "two-neutron-emission": "neutron-emission",

  "beta-delayed-neutron": "beta-delayed-neutron",
  "beta-delayed-two-neutrons": "beta-delayed-neutron",

  "beta-delayed-proton": "beta-delayed-proton",

  "electron-capture-delayed-proton":
    "electron-capture-delayed-proton",

  "isomeric-transition": "isomeric-transition",

  "spontaneous-fission": "spontaneous-fission",

  "cluster-decay": "cluster-decay",

  "unknown": "unknown"
};

// Get the color category for a decay mode

export function getDecayColorCategory(
  mode: DecayMode
): DecayColorCategory {
  return decayColorCategories[mode];
}
