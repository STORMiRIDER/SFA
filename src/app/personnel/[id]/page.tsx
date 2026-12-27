import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { archiveOperator, updateOperator } from "@/lib/actions";

export default async function OperatorProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [operator, units] = await Promise.all([
    prisma.operator.findUnique({ where: { id }, include: { unit: true, rankHistory: { orderBy: { changedAt: "desc" } }, positionHistory: { orderBy: { changedAt: "desc" } } } }),
    prisma.unit.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  if (!operator) notFound();

  const initials = `${operator.firstName?.[0] ?? ""}${operator.lastName?.[0] ?? ""}` || operator.nickname.slice(0, 2);

  return (
    <div className="page">
      <div className="page-head"><div><div className="eyebrow">Profil operatora / {operator.operatorNumber}</div><h1>{operator.nickname}</h1></div></div>
      <div className="profile-grid">
        <aside className="profile-card">
          <div className="profile-avatar">{initials.toUpperCase()}</div>
          <h2>{operator.nickname}</h2>
          <p>{operator.rankPosition}</p>
          <div className="detail-row"><span>Numer</span><strong>{operator.operatorNumber}</strong></div>
          <div className="detail-row"><span>Status</span><span className="badge">{operator.status}</span></div>
          <div className="detail-row"><span>Dostęp</span><strong>Poziom {operator.accessLevel}</strong></div>
          <div className="detail-row"><span>Jednostka</span><strong>{operator.unit?.name ?? "—"}</strong></div>
          <div className="detail-row"><span>Dołączył</span><strong>{operator.joinedAt.toLocaleDateString("pl-PL")}</strong></div>
          <form action={archiveOperator.bind(null, id)} style={{ marginTop: 12 }}>
            <button className="button secondary" style={{ width: "100%" }} type="submit">Zdezaktywuj i archiwizuj</button>
          </form>
        </aside>
        <section>
          <article className="panel">
            <div className="panel-head"><h2>Edytuj profil</h2></div>
            <form action={updateOperator.bind(null, id)} style={{ padding: 16 }}>
              <div className="form-grid">
                <label>Numer operatora<input name="operatorNumber" defaultValue={operator.operatorNumber} required /></label>
                <label>Nickname<input name="nickname" defaultValue={operator.nickname} required /></label>
                <label>Imię<input name="firstName" defaultValue={operator.firstName ?? ""} /></label>
                <label>Nazwisko<input name="lastName" defaultValue={operator.lastName ?? ""} /></label>
                <label>Stopień / stanowisko<input name="rankPosition" defaultValue={operator.rankPosition} required /></label>
                <label>Poziom dostępu<select name="accessLevel" defaultValue={operator.accessLevel}>{Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label>
                <label>Data dołączenia<input name="joinedAt" type="date" defaultValue={operator.joinedAt.toISOString().slice(0, 10)} required /></label>
                <label>Status<select name="status" defaultValue={operator.status}><option value="ACTIVE">Aktywny</option><option value="ON_LEAVE">Urlop</option><option value="SUSPENDED">Zawieszony</option><option value="DEACTIVATED">Dezaktywowany</option><option value="ARCHIVED">Archiwizowany</option></select></label>
                <label>Jednostka<select name="unitId" defaultValue={operator.unitId ?? ""}><option value="">Brak</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label>
                <label className="full">Notatki administracyjne<textarea name="notes" defaultValue={operator.notes ?? ""} /></label>
              </div>
              <div className="form-actions"><button className="button" type="submit">Zapisz zmiany</button></div>
            </form>
          </article>
          <article className="panel" style={{ marginTop: 12 }}>
            <div className="panel-head"><h2>Historia zmian stanowisk i awansów</h2></div>
            {[...operator.positionHistory, ...operator.rankHistory].length ? (
              <ul className="list-compact">{[...operator.positionHistory, ...operator.rankHistory].sort((a, b) => b.changedAt.getTime() - a.changedAt.getTime()).map((item) => (
                <li key={item.id}><div><strong>{"rank" in item ? `Awans: ${item.rank}` : `Stanowisko: ${item.position}`}</strong><small>{item.changedBy} · {item.changedAt.toLocaleString("pl-PL")}</small></div></li>
              ))}</ul>
            ) : <div className="empty">Brak historii zmian</div>}
          </article>
        </section>
      </div>
    </div>
  );
}
