import type { Metadata } from "next";

import { StateScan, type StateScanData } from "@/components/state-scan";
import statewide from "@/data/fixtures/state_47_power.json";

export const metadata: Metadata = { title: "Tennessee power scan" };

export default async function TennesseePage() {
  return <StateScan abbr="TN" name="Tennessee" data={statewide as StateScanData} />;
}
