import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { createTask, updateTaskStatus } from "@/lib/actions";

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await auth();
  const { status } = await searchParams;
  const [tasks, units, users, operators] = await Promise.all([
    prisma.task.findMany({
      where: status ? { status: status as "NEW" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" } : undefined,
      include: { responsible: true, operatorResponsible: true, unit: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.unit.findMany({ where: { active: true } }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.operator.findMany({ where: { status: "ACTIVE" }, orderBy: { nickname: "asc" } }),
  ]);

  return (
    <div className="page">
      <div className="page-head"><div><div className="eyebrow">Operacje / Centrum zadań</div><h1>Zadania</h1><p>{tasks.length} zadań w bieżącym widoku</p></div></div>
      <div className="toolbar">
        <form action="/tasks"><select name="status" defaultValue={status ?? ""}><option value="">Wszystkie statusy</option><option value="NEW">Nowe</option><option value="ASSIGNED">Przydzielone</option><option value="IN_PROGRESS">W trakcie</option><option value="COMPLETED">Zakończone</option><option value="CANCELLED">Anulowane</option></select></form>
        {(session?.user.accessLevel ?? 0) >= 4 && <a className="button" href="#new-task">+ Utwórz zadanie</a>}
      </div>
      <section className="panel">
        <div className="table-wrap"><table><thead><tr><th>Referencja</th><th>Tytuł</th><th>Priorytet</th><th>Odpowiedzialny</th><th>Termin</th><th>Status</th></tr></thead><tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td><strong>{task.reference}</strong></td><td><Link href={`/tasks/${task.id}`}>{task.title}</Link></td>
              <td><span className={`badge ${task.priority === "CRITICAL" || task.priority === "HIGH" ? "red" : ""}`}>{task.priority}</span></td>
              <td>{task.responsible?.name ?? task.operatorResponsible?.nickname ?? "—"}</td>
              <td>{task.dueAt?.toLocaleDateString("pl-PL") ?? "—"}</td>
              <td><form action={updateTaskStatus.bind(null, task.id, task.status === "COMPLETED" ? "IN_PROGRESS" : "COMPLETED")}><button className="badge" type="submit">{task.status}</button></form></td>
            </tr>
          ))}
        </tbody></table></div>
        {!tasks.length && <div className="empty">Brak zadań dla wybranego statusu</div>}
      </section>
      {(session?.user.accessLevel ?? 0) >= 4 && <section className="panel" id="new-task" style={{ marginTop: 12 }}><div className="panel-head"><h2>Nowe zadanie</h2></div><form action={createTask} style={{ padding: 16 }}><div className="form-grid">
        <label>Numer referencyjny<input name="reference" required placeholder="SFA-ZAD-001" /></label>
        <label>Tytuł zadania<input name="title" required /></label>
        <label>Priorytet<select name="priority" defaultValue="NORMAL"><option value="LOW">Niski</option><option value="NORMAL">Normalny</option><option value="HIGH">Wysoki</option><option value="CRITICAL">Krytyczny</option></select></label>
        <label>Status<select name="status" defaultValue="NEW"><option value="NEW">Nowe</option><option value="ASSIGNED">Przydzielone</option><option value="IN_PROGRESS">W trakcie</option></select></label>
        <label>Termin<input name="dueAt" type="datetime-local" /></label>
        <label>Jednostka<select name="unitId" defaultValue=""><option value="">Brak</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label>
        <label>Osoba odpowiedzialna<select name="responsibleId" defaultValue=""><option value="">Brak</option>{users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</select></label>
        <label>Operator odpowiedzialny<select name="operatorResponsibleId" defaultValue=""><option value="">Brak</option>{operators.map((operator) => <option key={operator.id} value={operator.id}>{operator.nickname}</option>)}</select></label>
        <label className="full">Opis<textarea name="description" /></label>
      </div><div className="form-actions"><button className="button" type="submit">Utwórz zadanie</button></div></form></section>}
    </div>
  );
}
