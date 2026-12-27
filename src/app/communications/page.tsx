import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createNotice } from "@/lib/actions";

export default async function CommunicationsPage() {
  const session = await auth();
  const accessLevel = session?.user.accessLevel ?? 0;
  const notices = await prisma.notice.findMany({
    where: { accessLevel: { lte: accessLevel } },
    include: { author: true },
    orderBy: { publishedAt: "desc" },
  });
  return (
    <div className="page"><div className="page-head"><div><div className="eyebrow">SFA / Komunikacja</div><h1>Komunikaty organizacyjne</h1><p>{notices.length} komunikatów dostępnych na Twoim poziomie</p></div></div>
      <section className="grid-2" style={{ gridTemplateColumns: "1fr" }}>
        <article className="panel"><div className="panel-head"><h2>Ostatnie komunikaty</h2></div>{notices.length ? <ul className="list-compact">{notices.map((notice) => <li key={notice.id}><div><strong>{notice.title}</strong><small>{notice.author.name} · {notice.publishedAt.toLocaleString("pl-PL")}</small><p style={{ margin: "8px 0 0", fontSize: 12, lineHeight: 1.6 }}>{notice.body}</p></div><span className="badge">L{notice.accessLevel}</span></li>)}</ul> : <div className="empty">Brak komunikatów</div>}</article>
      </section>
      {accessLevel >= 6 && <section className="panel" style={{ marginTop: 12 }}><div className="panel-head"><h2>Opublikuj komunikat</h2></div><form action={createNotice} style={{ padding: 16 }}><div className="form-grid"><label>Tytuł<input name="title" required /></label><label>Poziom dostępu<select name="accessLevel" defaultValue="1">{Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label><label className="full">Treść<textarea name="body" required /></label></div><div className="form-actions"><button className="button" type="submit">Opublikuj</button></div></form></section>}
    </div>
  );
}
