import { requireRole } from "@/app/hotel/access";
import { listStaffUsers } from "@/lib/users";
import { ROLE_LABELS } from "@/lib/roles";
import {
  createAccount,
  deleteAccount,
  editAccount,
  resetAccountPassword,
} from "@/app/hotel/accounts/actions";

export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  await requireRole(["ADMIN"]);
  const users = await listStaffUsers();

  return (
    <main className="role-page">
      <section className="role-page-heading">
        <div>
          <p>Admin · Pengelolaan Akun</p>
          <h1>Kelola akun staf</h1>
        </div>
        <span className="count-badge">{users.length} akun</span>
      </section>

      <section className="account-create-card">
        <h2>Tambah akun baru</h2>
        <form action={createAccount} className="account-create-form">
          <label>
            Nama
            <input name="name" minLength={2} required />
          </label>
          <label>
            Email
            <input name="email" required type="email" />
          </label>
          <label>
            Password
            <input minLength={12} name="password" required type="password" />
          </label>
          <label>
            Role
            <select name="role" required>
              <option value="RESEPSIONIS">Resepsionis</option>
              <option value="MANAGER">Manager</option>
              <option value="ADMIN">Admin</option>
            </select>
          </label>
          <button type="submit">Buat Akun</button>
        </form>
      </section>

      <section className="account-table-card">
        <h2>Daftar staf</h2>
        <div className="account-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama &amp; email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <form action={editAccount} className="account-inline-form">
                      <input name="id" type="hidden" value={user.id} />
                      <input name="name" defaultValue={user.name} required />
                      <input name="email" defaultValue={user.email} required type="email" />
                      <select name="role" defaultValue={user.role}>
                        <option value="ADMIN">Admin</option>
                        <option value="MANAGER">Manager</option>
                        <option value="RESEPSIONIS">Resepsionis</option>
                      </select>
                      <select name="active" defaultValue={user.active ? "1" : "0"}>
                        <option value="1">Aktif</option>
                        <option value="0">Nonaktif</option>
                      </select>
                      <button className="small-action" type="submit">Simpan</button>
                    </form>
                  </td>
                  <td>
                    <span className={`role-chip role-${user.role.toLowerCase()}`}>
                      {ROLE_LABELS[user.role]}
                    </span>
                  </td>
                  <td>
                    <span className={user.active ? "status-active" : "status-inactive"}>
                      {user.active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td>
                    <div className="account-row-actions">
                      <form action={resetAccountPassword} className="password-reset-form">
                        <input name="id" type="hidden" value={user.id} />
                        <input
                          aria-label={`Password baru untuk ${user.name}`}
                          minLength={12}
                          name="password"
                          placeholder="Password baru"
                          required
                          type="password"
                        />
                        <button type="submit">Reset</button>
                      </form>
                      <form action={deleteAccount}>
                        <input name="id" type="hidden" value={user.id} />
                        <button
                          className="danger-action"
                          type="submit"
                        >
                          Hapus
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
