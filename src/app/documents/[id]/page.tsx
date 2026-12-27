import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { updateDocument } from "@/lib/actions";

export default async function DocumentDetail({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const { id } = await params;
  const document = await prisma.document.findUnique({ where: { id }, include: { author: true, unit: true, versions: { include: { changedBy: true }, orderBy: { createdAt: "desc" } } } });
  if (!document || document.accessLevel > (session?.user.accessLevel ?? 0)) notFound();
  const units = await prisma.unit.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return (
    <div className="page">
      <div className="page-head"><div><div className="eyebrow">Dokument / {document.documentNumber}</div><h1>{document.title}</h1><p>{document.category} · Autor: {document.author.name}</p></div><span className="badge">Poziom {document.accessLevel}</span></div>
      <section className="grid-2"><article className="panel"><div className="panel-head"><h2>Treść dokumentu</h2></div><div style={{ padding: 16, whiteSpace: "pre-wrap", lineHeight: 1.7, color: "#cfd4d8", fontSize: 13 }}>{document.content || "Brak treści tekstowej."}{document.attachmentUrl && <p><a className="button secondary" href={document.attachmentUrl}>Otwórz załącznik</a></p>}</div></article>
      <article className="panel"><div className="panel-head"><h2>Historia aktualizacji</h2></div>{document.versions.length ? <ul className="list-compact">{document.versions.map((version) => <li key={version.id}><div><strong>{version.title}</strong><small>{version.changedBy.name} · {version.createdAt.toLocaleString("pl-PL")}</small></div></li>)}</ul> : <div className="empty">Brak historii wersji</div>}</article></section>
      {(session?.user.accessLevel ?? 0) >= 6 && (
        <section className="panel" style={{ marginTop: 12 }}>
          <div className="panel-head"><h2>Edytuj dokument</h2></div>
          <form action={updateDocument.bind(null, id)} style={{ padding: 16 }}>
            <div className="form-grid">
              <label>Numer dokumentu<input name="documentNumber" defaultValue={document.documentNumber} required /></label>
              <label>Tytuł<input name="title" defaultValue={document.title} required /></label>
              <label>Kategoria<select name="category" defaultValue={document.category}><option value="PROTOCOL">Protokoły</option><option value="PROCEDURE">Procedury</option><option value="REPORT">Raporty</option><option value="ORGANIZATIONAL">Organizacyjne</option><option value="UNIT_DOCUMENTATION">Jednostki</option><option value="COMMUNICATION">Komunikaty</option><option value="ADMINISTRATIVE">Administracyjne</option></select></label>
              <label>Poziom dostępu<select name="accessLevel" defaultValue={document.accessLevel}>{Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label>
              <label>Jednostka<select name="unitId" defaultValue={document.unitId ?? ""}><option value="">Brak</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label>
              <label>Adres załącznika<input name="attachmentUrl" type="url" defaultValue={document.attachmentUrl ?? ""} /></label>
              <label className="full">Treść<textarea name="content" defaultValue={document.content ?? ""} /></label>
            </div>
            <div className="form-actions"><button className="button" type="submit">Zapisz zmianę</button></div>
          </form>
        </section>
      )}
    </div>
  );
}
