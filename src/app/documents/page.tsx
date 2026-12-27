import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createDocument } from "@/lib/actions";

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const session = await auth();
  const { q = "", category = "" } = await searchParams;
  const accessLevel = session?.user.accessLevel ?? 0;
  const [documents, units] = await Promise.all([
    prisma.document.findMany({
      where: {
        archivedAt: null,
        accessLevel: { lte: accessLevel },
        AND: [
          q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { documentNumber: { contains: q, mode: "insensitive" } }, { content: { contains: q, mode: "insensitive" } }] } : {},
          category ? { category: category as "PROTOCOL" | "PROCEDURE" | "REPORT" | "ORGANIZATIONAL" | "UNIT_DOCUMENTATION" | "COMMUNICATION" | "ADMINISTRATIVE" } : {},
        ],
      },
      include: { author: true, unit: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.unit.findMany({ where: { active: true } }),
  ]);

  return (
    <div className="page">
      <div className="page-head"><div><div className="eyebrow">Archiwum / Centrum dokumentów</div><h1>Dokumenty S.F.A.</h1><p>{documents.length} dostępnych dokumentów</p></div></div>
      <div className="toolbar">
        <form action="/documents" style={{ display: "flex", gap: 8 }}>
          <input name="q" defaultValue={q} placeholder="Szukaj dokumentu…" />
          <select name="category" defaultValue={category}><option value="">Wszystkie kategorii</option><option value="PROTOCOL">Protokoły</option><option value="PROCEDURE">Procedury</option><option value="REPORT">Raporty</option><option value="ORGANIZATIONAL">Dokumenty organizacyjne</option><option value="UNIT_DOCUMENTATION">Dokumentacja jednostek</option><option value="COMMUNICATION">Komunikaty</option><option value="ADMINISTRATIVE">Administracyjne</option></select>
        </form>
        {accessLevel >= 5 && <a className="button" href="#new-document">+ Dodaj dokument</a>}
      </div>
      <section className="panel"><div className="table-wrap"><table><thead><tr><th>Numer</th><th>Tytuł</th><th>Kategoria</th><th>Autor</th><th>Aktualizacja</th><th>Dostęp</th></tr></thead><tbody>
        {documents.map((document) => <tr key={document.id}><td><strong>{document.documentNumber}</strong></td><td><Link href={`/documents/${document.id}`}>{document.title}</Link></td><td>{document.category}</td><td>{document.author.name}</td><td>{document.updatedAt.toLocaleDateString("pl-PL")}</td><td>L{document.accessLevel}</td></tr>)}
      </tbody></table></div>{!documents.length && <div className="empty">Brak dokumentów spełniających kryteria</div>}</section>
      {accessLevel >= 5 && <section className="panel" id="new-document" style={{ marginTop: 12 }}><div className="panel-head"><h2>Nowy dokument</h2></div><form action={createDocument} style={{ padding: 16 }}><div className="form-grid">
        <label>Numer dokumentu<input name="documentNumber" required /></label><label>Tytuł<input name="title" required /></label>
        <label>Kategoria<select name="category" defaultValue="PROCEDURE"><option value="PROTOCOL">Protokoły</option><option value="PROCEDURE">Procedury</option><option value="REPORT">Raporty</option><option value="ORGANIZATIONAL">Organizacyjne</option><option value="UNIT_DOCUMENTATION">Jednostki</option><option value="COMMUNICATION">Komunikaty</option><option value="ADMINISTRATIVE">Administracyjne</option></select></label>
        <label>Poziom dostępu<select name="accessLevel" defaultValue="1">{Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label>
        <label>Jednostka<select name="unitId" defaultValue=""><option value="">Brak</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label>
        <label>Adres załącznika<input name="attachmentUrl" type="url" placeholder="https://…" /></label>
        <label className="full">Treść<textarea name="content" /></label>
      </div><div className="form-actions"><button className="button" type="submit">Dodaj dokument</button></div></form></section>}
    </div>
  );
}
