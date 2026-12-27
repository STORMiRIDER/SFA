import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { addTaskComment, archiveTask, assignOperatorToTask, updateTaskStatus } from "@/lib/actions";

export default async function TaskDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const accessLevel = session?.user.accessLevel ?? 0;
  const task = await prisma.task.findUnique({ where: { id }, include: { responsible: true, operatorResponsible: true, unit: true, comments: { include: { author: true }, orderBy: { createdAt: "desc" } }, updates: { orderBy: { createdAt: "desc" } }, assignments: { include: { operator: true } } } });
  if (!task) notFound();
  const operators = await prisma.operator.findMany({ where: { status: "ACTIVE" }, orderBy: { nickname: "asc" } });
  return (
    <div className="page">
      <div className="page-head"><div><div className="eyebrow">Zadanie / {task.reference}</div><h1>{task.title}</h1><p>{task.description ?? "Brak opisu"}</p></div></div>
      <section className="grid-2">
        <article className="panel"><div className="panel-head"><h2>Aktualizacja statusu</h2></div><div style={{ padding: 16 }}><form action={updateTaskStatus.bind(null, id, "NEW")} style={{ display: "inline" }}><button className="badge" type="submit">Nowe</button></form>{" "}
          {(["ASSIGNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const).map((status) => <form key={status} action={updateTaskStatus.bind(null, id, status)} style={{ display: "inline", marginLeft: 6 }}><button className="badge" type="submit">{status}</button></form>)}</div></article>
        <article className="panel"><div className="panel-head"><h2>Informacje</h2></div><div style={{ padding: 16 }}><div className="detail-row"><span>Status</span><strong>{task.status}</strong></div><div className="detail-row"><span>Priorytet</span><strong>{task.priority}</strong></div><div className="detail-row"><span>Odpowiedzialny</span><strong>{task.responsible?.name ?? task.operatorResponsible?.nickname ?? "—"}</strong></div><div className="detail-row"><span>Jednostka</span><strong>{task.unit?.name ?? "—"}</strong></div><div className="detail-row"><span>Termin</span><strong>{task.dueAt?.toLocaleString("pl-PL") ?? "—"}</strong></div></div></article>
      </section>
      {accessLevel >= 3 && (
        <section className="grid-2" style={{ marginTop: 12 }}>
          <article className="panel">
            <div className="panel-head"><h2>Komentarze i aktualizacje</h2></div>
            <form action={addTaskComment.bind(null, id)} style={{ padding: 16 }}>
              <textarea name="body" required minLength={2} maxLength={3000} style={{ width: "100%", height: 70, background: "#0d1013", color: "white", border: "1px solid #30363c", borderRadius: 4, padding: 10 }} />
              <div className="form-actions"><button className="button" type="submit">Dodaj komentarz</button></div>
            </form>
            <ul className="list-compact">{task.comments.map((comment) => <li key={comment.id}><div><strong>{comment.author.name}</strong><small>{comment.createdAt.toLocaleString("pl-PL")}</small><p style={{ margin: "8px 0 0", fontSize: 12 }}>{comment.body}</p></div></li>)}</ul>
          </article>
          <article className="panel">
            <div className="panel-head"><h2>Historia zmian</h2></div>
            {task.updates.length ? <ul className="list-compact">{task.updates.map((update) => <li key={update.id}><div><strong>{update.description}</strong><small>{update.createdBy} · {update.createdAt.toLocaleString("pl-PL")}</small></div></li>)}</ul> : <div className="empty">Brak historii zmian</div>}
          </article>
        </section>
      )}
      {accessLevel >= 3 && (
        <section className="grid-2" style={{ marginTop: 12 }}>
          <article className="panel">
            <div className="panel-head"><h2>Przydziel operatora</h2></div>
            <form action={assignOperatorToTask.bind(null, id)} style={{ padding: 16 }}>
              <div className="form-grid">
                <label className="full">Operator
                  <select name="operatorId" required defaultValue=""><option value="">Wybierz operatora</option>{operators.map((operator) => <option key={operator.id} value={operator.id}>{operator.nickname} ({operator.operatorNumber})</option>)}</select>
                </label>
              </div>
              <div className="form-actions"><button className="button" type="submit">Przydziel</button></div>
            </form>
            {task.assignments.length ? <ul className="list-compact">{task.assignments.map((assignment) => <li key={assignment.id}><div><strong>{assignment.operator.nickname}</strong><small>{assignment.operator.operatorNumber} · {assignment.assignedAt.toLocaleString("pl-PL")}</small></div></li>)}</ul> : <div className="empty">Brak przydzielonych operatorów</div>}
          </article>
          {accessLevel >= 7 && (
            <article className="panel">
              <div className="panel-head"><h2>Archiwum zadania</h2></div>
              <div style={{ padding: 16 }}>
                <p style={{ color: "#929aa3", fontSize: 12 }}>Archiwizacja ustawia zadanie jako anulowane i ukrywa je z bieżących widoków operacyjnych.</p>
                <form action={archiveTask.bind(null, id)}><button className="button secondary" type="submit">Archiwizuj zadanie</button></form>
              </div>
            </article>
          )}
        </section>
      )}
    </div>
  );
}
