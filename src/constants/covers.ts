import aurora from "../assets/covers/aurora.svg";
import blossom from "../assets/covers/blossom.svg";
import cosmos from "../assets/covers/cosmos.svg";
import forest from "../assets/covers/forest.svg";
import lagoon from "../assets/covers/lagoon.svg";
import sunrise from "../assets/covers/sunrise.svg";
import type { CoverId } from "../types";

export interface CoverOption {
  id: CoverId;
  label: string;
  src: string;
}

export const COVERS: CoverOption[] = [
  { id: "aurora", label: "Aurora", src: aurora },
  { id: "sunrise", label: "Sunrise", src: sunrise },
  { id: "lagoon", label: "Lagoon", src: lagoon },
  { id: "forest", label: "Forest", src: forest },
  { id: "blossom", label: "Blossom", src: blossom },
  { id: "cosmos", label: "Cosmos", src: cosmos },
];

export const DEFAULT_COVER_ID: CoverId = "aurora";

const COVER_IDS = new Set<string>(COVERS.map((cover) => cover.id));

export function isCoverId(value: unknown): value is CoverId {
  return typeof value === "string" && COVER_IDS.has(value);
}

export function getCover(id: CoverId): CoverOption {
  return COVERS.find((cover) => cover.id === id) ?? COVERS[0];
}
