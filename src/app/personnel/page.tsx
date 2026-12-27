import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createOperator } from "@/lib/actions";

export default async function PersonnelPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await auth();
  const { q = "" } = await searchParams;
  const [operators, units] = await Promise.all([
    prisma.operator.findMany({
      where: q ? { OR: [{ nickname: { contains: q, mode: "insensitive" } }, { operatorNumber: { contains: q, mode: "insensitive" } }, { rankPosition: { contains: q, mode: "insensitive" } }] } : undefined,
      include: { unit: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.unit.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="page">
      <div className="page-head">
        <div><div className="eyebrow">Kadry / Rejestr osobowy</div><h1>Personel operacyjny</h1><p>{operators.length} profili w aktualnym widoku</p></div>
      </div>
      <div className="toolbar">
        <form action="/personnel"><input name="q" defaultValue={q} placeholder="Szukaj operatora, numeru lub stanowiska…" /></form>
        {(session?.user.accessLevel ?? 0) >= 5 && <a className="button" href="#new-operator">+ Dodaj operatora</a>}
      </div>
      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Numer</th><th>Operator</th><th>Stopień / stanowisko</th><th>Jednostka</th><th>Status</th><th>Dostęp</th></tr></thead>
            <tbody>
              {operators.map((operator) => (
                <tr key={operator.id}>
                  <td><strong>{operator.operatorNumber}</strong></td>
                  <td><Link href={`/personnel/${operator.id}`}>{operator.nickname}</Link></td>
                  <td>{operator.rankPosition}</td>
                  <td>{operator.unit?.name ?? "—"}</td>
                  <td><span className={`badge ${operator.status === "ACTIVE" ? "green" : ""}`}>{operator.status}</span></td>
                  <td>L{operator.accessLevel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!operators.length && <div className="empty">Brak operatorów spełniających kryteria</div>}
      </section>

      {(session?.user.accessLevel ?? 0) >= 5 && (
        <section className="panel" id="new-operator" style={{ marginTop: 12 }}>
          <div className="panel-head"><h2>Nowy profil operatora</h2></div>
          <form action={createOperator} style={{ padding: 16 }}>
            <div className="form-grid">
              <label>Numer operatora<input name="operatorNumber" required /></label>
              <label>Nickname<input name="nickname" required /></label>
              <label>Imię<input name="firstName" /></label>
              <label>Nazwisko<input name="lastName" /></label>
              <label>Stopień / stanowisko<input name="rankPosition" required /></label>
              <label>Poziom dostępu<select name="accessLevel" defaultValue="1">{Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label>
              <label>Data dołączenia<input name="joinedAt" type="date" required /></label>
              <label>Status<select name="status" defaultValue="ACTIVE"><option value="ACTIVE">Aktywny</option><option value="ON_LEAVE">Urlop</option><option value="SUSPENDED">Zawieszony</option><option value="DEACTIVATED">Dezaktywowany</option></select></label>
              <label>Jednostka<select name="unitId" defaultValue=""><option value="">Brak</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label>
              <label className="full">Notatki administracyjne<textarea name="notes" /></label>
            </div>
            <div className="form-actions"><button className="button" type="submit">Zapisz profil</button></div>
          </form>
        </section>
      )}
    </div>
  );
}
