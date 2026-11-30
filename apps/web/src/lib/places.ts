export const STATE_NAMES: Record<string, string> = { TX: "Texas", VA: "Virginia", TN: "Tennessee", WA: "Washington" };

const GOVERNING_BODY: Record<string, string> = {
  TX: "Commissioners Court",
  VA: "Board of Supervisors",
  TN: "Commission",
  WA: "Board of Commissioners",
};

/** e.g. "Taylor County Commissioners Court", "Shelby County Commission". */
export function governingBody(countyName: string, state: string): string {
  return `${countyName} ${GOVERNING_BODY[state] ?? "Board of Commissioners"}`;
}

export function stateName(state: string): string {
  return STATE_NAMES[state] ?? state;
}
