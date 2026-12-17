import { requireRole } from "@/app/hotel/access";

export const dynamic = "force-dynamic";

export default async function HotelSettingsPage() {
  await requireRole(["ADMIN"]);
  return (
    <main className="role-page role-page-embedded">
      <section className="embedded-section">
        <iframe
          className="role-embedded-frame"
          src="/hotel/dashboard?tab=set"
          title="Pengaturan rekening bank dan QRIS"
        />
      </section>
    </main>
  );
}
