import type { Metadata } from "next";

import { StateScan, type StateScanData } from "@/components/state-scan";
import statewide from "@/data/fixtures/state_48_power.json";

export const metadata: Metadata = { title: "Texas power scan" };

export default async function TexasPage() {
  return <StateScan abbr="TX" name="Texas" data={statewide as StateScanData} />;
}
