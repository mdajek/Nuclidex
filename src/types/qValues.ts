import type { Measurement } from "./measurement.js";

export interface QValues {
    betaMinusKeV?: Measurement;
    betaDelayedNeutronKeV?: Measurement;
    alphaKeV?: Measurement;
    electronCaptureKeV?: Measurement;
}