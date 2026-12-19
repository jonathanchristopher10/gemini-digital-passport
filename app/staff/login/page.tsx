import { booths } from "@/lib/queries.ts";

import { BrandMark } from "../../ui.tsx";
import { StaffLoginForm } from "./form.tsx";

export const dynamic = "force-dynamic";

export default async function StaffLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const stations = (await booths()).map((b) => ({ id: b.id, name: b.name }));

  return (
    <main className="page center">
      <BrandMark />
      <h1>Crew sign in</h1>
      <p className="muted">
        One passcode per role: <strong>station crew</strong>, <strong>prize crew</strong> or{" "}
        <strong>admin</strong>. Ask the event lead for yours.
      </p>
      {next?.startsWith("/staff/g/") ? (
        <p className="notice">Sign in to see the guest you just scanned.</p>
      ) : null}
      <StaffLoginForm next={next ?? ""} stations={stations} />
    </main>
  );
}
