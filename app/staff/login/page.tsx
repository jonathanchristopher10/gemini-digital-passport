import { StaffLoginForm } from "./form.tsx";

export default async function StaffLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <main className="page">
      <h1>Staff sign in</h1>
      <section className="card">
        <StaffLoginForm next={next ?? ""} />
      </section>
    </main>
  );
}
