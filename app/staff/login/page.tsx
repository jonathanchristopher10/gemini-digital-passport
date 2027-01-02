import { booths, tiers } from "@/lib/queries.ts";

import { PawLogo } from "../../ui.tsx";
import { StaffLoginForm } from "./form.tsx";

export const dynamic = "force-dynamic";

export default async function StaffLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ next }, allBooths, allTiers] = await Promise.all([searchParams, booths(), tiers()]);
  const jobs = [
    ...allBooths.filter((b) => b.counts).map((b) => ({ value: `booth:${b.id}`, name: b.name })),
    ...allTiers.filter((x) => x.kind === "physical").map((x) => ({ value: `prize:${x.id}`, name: x.name })),
    { value: "admin", name: "Admin" },
  ];
  return (
    <main className="screen crew login">
      <PawLogo line={7} />
      <h1>Crew log in</h1>
      <p className="lede">Digital Passport</p>
      <StaffLoginForm next={next ?? ""} jobs={jobs} />
    </main>
  );
}
