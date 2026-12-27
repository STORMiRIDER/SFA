import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await auth();
  const accessLevel = session?.user.accessLevel ?? 0;
  const [operators, activeOperators, units, pendingTasks, progressTasks, activity, documents, notices] =
    await Promise.all([
      prisma.operator.count(),
      prisma.operator.count({ where: { status: "ACTIVE" } }),
      prisma.unit.count({ where: { active: true } }),
      prisma.task.count({ where: { status: { in: ["NEW", "ASSIGNED"] } } }),
      prisma.task.count({ where: { status: "IN_PROGRESS" } }),
      accessLevel >= 8
        ? prisma.activityLog.findMany({ take: 6, orderBy: { createdAt: "desc" } })
        : Promise.resolve([]),
      prisma.document.findMany({ where: { accessLevel: { lte: accessLevel }, archivedAt: null }, take: 5, orderBy: { updatedAt: "desc" }, include: { author: true } }),
      prisma.notice.findMany({ where: { accessLevel: { lte: accessLevel } }, take: 4, orderBy: { publishedAt: "desc" } }),
    ]);

  const stats = [
    { label: "Zarejestrowani operatorzy", value: operators, change: "Łącznie w bazie" },
    { label: "Aktywni operatorzy", value: activeOperators, change: "Gotowi do przydziału" },
    { label: "Jednostki", value: units, change: "Jednostki operacyjne" },
    { label: "Zadania oczekujące", value: pendingTasks, change: `${progressTasks} w toku realizacji` },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">SFA / Centrum dowodzenia</div>
          <h1>Dashboard operacyjny</h1>
          <p>Aktualna sytuacja organizacji i najważniejsze zdarzenia.</p>
        </div>
      </div>

      <section className="stats-grid">
        {stats.map((stat) => (
          <article className="stat-card" key={stat.label}>
            <span className="stat-label">{stat.label}</span>
            <strong className="stat-value">{stat.value}</strong>
            <span className="stat-change">{stat.change}</span>
          </article>
        ))}
      </section>

      <section className="grid-2">
        <article className="panel">
          <div className="panel-head"><h2>Aktywność operacyjna</h2><span className="badge">7 dni</span></div>
          <div className="chart" aria-label="Wykres aktywności">
            {[42,68,55,82,64,91,76].map((height, index) => (
              <div className="bar-group" key={index}>
                <span className={`bar ${index === 5 ? "red" : ""}`} style={{ height: `${height}%` }} />
                <span className="bar" style={{ height: `${Math.max(18, height - 24)}%` }} />
              </div>
            ))}
          </div>
          <div className="chart-labels"><span>PON</span><span>WT</span><span>ŚR</span><span>CZW</span><span>PT</span><span>SOB</span><span>NIE</span></div>
        </article>
        <article className="panel">
          <div className="panel-head"><h2>Najnowsze komunikaty</h2><Link href="/communications">Pokaż wszystkie</Link></div>
          {notices.length ? (
            <ul className="list-compact">
              {notices.map((notice) => (
                <li key={notice.id}><div><strong>{notice.title}</strong><small>{notice.publishedAt.toLocaleDateString("pl-PL")}</small></div><span className="badge">L{notice.accessLevel}</span></li>
              ))}
            </ul>
          ) : <div className="empty">Brak opublikowanych komunikatów</div>}
        </article>
      </section>

      <section className="grid-2">
        {accessLevel >= 8 && (
        <article className="panel">
          <div className="panel-head"><h2>Ostatnie wydarzenia</h2><Link href="/activity">Pełny dziennik</Link></div>
          {activity.length ? (
            <ul className="list-compact">
              {activity.map((item) => (
                <li key={item.id}><div><strong>{item.description}</strong><small>{item.userName} · {item.createdAt.toLocaleString("pl-PL")}</small></div><span className="badge">{item.eventType}</span></li>
              ))}
            </ul>
          ) : <div className="empty">Brak zarejestrowanych wydarzeń</div>}
        </article>
        )}
        <article className="panel">
          <div className="panel-head"><h2>Ostatnia dokumentacja</h2><Link href="/documents">Centrum dokumentów</Link></div>
          {documents.length ? (
            <ul className="list-compact">
              {documents.map((document) => (
                <li key={document.id}><div><strong>{document.title}</strong><small>{document.documentNumber} · {document.author.name}</small></div><span className="badge">L{document.accessLevel}</span></li>
              ))}
            </ul>
          ) : <div className="empty">Brak dokumentów</div>}
        </article>
      </section>
    </div>
  );
}
