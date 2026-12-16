import type { RowDataPacket } from "mysql2";
import { requireRole } from "@/app/hotel/access";
import { getDbPool } from "@/lib/db";

export const dynamic = "force-dynamic";

type DailyReportRow = RowDataPacket & {
  reportDate: string;
  paymentMethod: string;
  transactionCount: number | string;
  totalRevenue: number | string;
};

type AuditLogRow = RowDataPacket & {
  actorEmail: string;
  eventCode: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown> | string | null;
  createdAt: Date | string;
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export default async function ReportsPage() {
  const session = await requireRole(["ADMIN", "MANAGER"]);
  const [dailyReports] = await getDbPool().execute<DailyReportRow[]>(
    `SELECT CAST(report_date AS CHAR) AS reportDate,
            payment_method AS paymentMethod,
            transaction_count AS transactionCount,
            total_revenue AS totalRevenue
       FROM hotel_daily_transaction_reports
      ORDER BY report_date DESC, payment_method ASC
      LIMIT 90`,
  );
  let auditLogs: AuditLogRow[] = [];
  if (session.user.role === "ADMIN") {
    const [rows] = await getDbPool().execute<AuditLogRow[]>(
      `SELECT actor_email AS actorEmail, event_code AS eventCode,
              entity_type AS entityType, entity_id AS entityId,
              details, created_at AS createdAt
         FROM hotel_audit_logs
        ORDER BY id DESC
        LIMIT 50`,
    );
    auditLogs = rows;
  }

  return (
    <main className="role-page">
      <section className="role-page-heading">
        <div>
          <p>Laporan Operasional</p>
          <h1>Ringkasan kamar dan transaksi</h1>
        </div>
      </section>
      <section className="account-table-card">
        <h2>Laporan transaksi harian · data langsung dari database</h2>
        <div className="account-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Metode pembayaran</th>
                <th>Jumlah transaksi</th>
                <th>Total pendapatan</th>
              </tr>
            </thead>
            <tbody>
              {dailyReports.length ? dailyReports.map((report) => (
                <tr key={`${report.reportDate}-${report.paymentMethod}`}>
                  <td>{report.reportDate}</td>
                  <td>{report.paymentMethod}</td>
                  <td>{Number(report.transactionCount)}</td>
                  <td>{rupiah.format(Number(report.totalRevenue))}</td>
                </tr>
              )) : (
                <tr><td colSpan={4}>Belum ada transaksi.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {session.user.role === "ADMIN" && (
        <section className="account-table-card">
          <h2>Log aktivitas terbaru</h2>
          <div className="account-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Akun</th>
                  <th>Aktivitas</th>
                  <th>Objek</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length ? auditLogs.map((log, index) => (
                  <tr key={`${log.eventCode}-${log.entityId}-${index}`}>
                    <td>{new Date(log.createdAt).toLocaleString("id-ID")}</td>
                    <td>{log.actorEmail}</td>
                    <td>{log.eventCode}</td>
                    <td>{log.entityType} · {log.entityId}</td>
                    <td>{typeof log.details === "string" ? log.details : JSON.stringify(log.details || {})}</td>
                  </tr>
                )) : (
                  <tr><td colSpan={5}>Belum ada aktivitas tercatat.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section className="embedded-section">
        <iframe
          className="role-embedded-frame"
          src="/hotel/dashboard?tab=riwayat"
          title="Laporan transaksi hotel"
        />
      </section>
    </main>
  );
}
