import { prisma } from "@/lib/prisma";
import { requireAccess } from "@/lib/access";

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireAccess(8);
  const { type = "" } = await searchParams;
  const logs = await prisma.activityLog.findMany({
    where: type ? { eventType: type } : undefined,
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  return (
    <div className="page"><div className="page-head"><div><div className="eyebrow">Bezpieczeństwo / Dziennik</div><h1>Aktywność systemu</h1><p>Rejestr zdarzeń tylko do odczytu</p></div></div>
      <div className="toolbar"><form action="/activity"><select name="type" defaultValue={type}><option value="">Wszystkie zdarzenia</option><option value="LOGIN">Logowania</option><option value="LOGOUT">Wylogowania</option><option value="OPERATOR_CREATED">Profil utworzony</option><option value="OPERATOR_UPDATED">Profil zaktualizowany</option><option value="OPERATOR_ARCHIVED">Profil zarchiwizowany</option><option value="TASK_CREATED">Zadanie utworzone</option><option value="TASK_UPDATED">Zadanie zaktualizowane</option><option value="DOCUMENT_CREATED">Dokument dodany</option><option value="DOCUMENT_UPDATED">Dokument zaktualizowany</option><option value="NOTICE_CREATED">Komunikat</option></select></form></div>
      <section className="panel"><div className="table-wrap"><table><thead><tr><th>Data i czas</th><th>Użytkownik</th><th>Typ zdarzenia</th><th>Opis</th></tr></thead><tbody>{logs.map((log) => <tr key={log.id}><td>{log.createdAt.toLocaleString("pl-PL")}</td><td>{log.userName}</td><td><span className="badge">{log.eventType}</span></td><td>{log.description}</td></tr>)}</tbody></table></div>{!logs.length && <div className="empty">Brak wpisów dziennika</div>}</section>
    </div>
  );
}
