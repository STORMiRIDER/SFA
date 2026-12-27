"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAccess } from "@/lib/access";
import { OperatorStatus, TaskPriority, TaskStatus, DocumentCategory } from "@prisma/client";

async function logEvent(eventType: string, description: string, metadata?: object) {
  const user = await requireAccess(1);
  await prisma.activityLog.create({
    data: { eventType, description, userId: user.id, userName: user.name ?? "Nieznany użytkownik", metadata: metadata as never },
  });
}

const operatorSchema = z.object({
  operatorNumber: z.string().trim().min(2).max(30),
  nickname: z.string().trim().min(2).max(60),
  firstName: z.string().trim().max(60).optional(),
  lastName: z.string().trim().max(60).optional(),
  rankPosition: z.string().trim().min(2).max(80),
  accessLevel: z.coerce.number().int().min(1).max(10),
  joinedAt: z.coerce.date(),
  status: z.nativeEnum(OperatorStatus),
  unitId: z.string().optional(),
  notes: z.string().max(5000).optional(),
});

export async function createOperator(formData: FormData) {
  const user = await requireAccess(5);
  const parsed = operatorSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Nieprawidłowe dane operatora");

  const operator = await prisma.operator.create({ data: parsed.data });
  await prisma.activityLog.create({
    data: {
      eventType: "OPERATOR_CREATED",
      description: `Utworzono operatora ${operator.nickname} (${operator.operatorNumber})`,
      userId: user.id,
      userName: user.name ?? "Nieznany użytkownik",
      metadata: { operatorId: operator.id },
    },
  });
  revalidatePath("/personnel");
  revalidatePath("/");
}

export async function updateOperator(id: string, formData: FormData) {
  const user = await requireAccess(6);
  const parsed = operatorSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Nieprawidłowe dane operatora");

  const previous = await prisma.operator.findUnique({ where: { id } });
  if (!previous) throw new Error("Operator nie istnieje");

  await prisma.$transaction(async (tx) => {
    await tx.operator.update({ where: { id }, data: parsed.data });
    if (previous.rankPosition !== parsed.data.rankPosition) {
      await tx.rankHistory.create({
        data: { operatorId: id, rank: parsed.data.rankPosition, changedBy: user.name ?? user.id, note: "Zmiana stopnia lub stanowiska" },
      });
      await tx.positionHistory.create({
        data: { operatorId: id, position: parsed.data.rankPosition, changedBy: user.name ?? user.id, note: "Zmiana stanowiska / stopnia" },
      });
    }
  });
  await logEvent("OPERATOR_UPDATED", `Zaktualizowano profil operatora ${previous.operatorNumber}`, { operatorId: id });
  revalidatePath("/personnel");
  revalidatePath(`/personnel/${id}`);
}

export async function archiveOperator(id: string) {
  const user = await requireAccess(7);
  const operator = await prisma.operator.update({
    where: { id },
    data: { status: "ARCHIVED", archivedAt: new Date() },
  });
  await prisma.activityLog.create({
    data: { eventType: "OPERATOR_ARCHIVED", description: `Zarchiwizowano operatora ${operator.operatorNumber}`, userId: user.id, userName: user.name ?? "Nieznany użytkownik", metadata: { operatorId: id } },
  });
  revalidatePath("/personnel");
  revalidatePath(`/personnel/${id}`);
}

const taskSchema = z.object({
  title: z.string().trim().min(3).max(160),
  reference: z.string().trim().min(3).max(40),
  description: z.string().trim().max(10000).optional(),
  priority: z.nativeEnum(TaskPriority),
  status: z.nativeEnum(TaskStatus),
  dueAt: z.string().optional(),
  unitId: z.string().optional(),
  responsibleId: z.string().optional(),
  operatorResponsibleId: z.string().optional(),
});

export async function createTask(formData: FormData) {
  const user = await requireAccess(4);
  const parsed = taskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Nieprawidłowe dane zadania");

  const task = await prisma.task.create({
    data: {
      title: parsed.data.title,
      reference: parsed.data.reference,
      description: parsed.data.description,
      priority: parsed.data.priority,
      status: parsed.data.status,
      dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
      unitId: parsed.data.unitId || null,
      responsibleId: parsed.data.responsibleId || null,
      operatorResponsibleId: parsed.data.operatorResponsibleId || null,
      createdById: user.id,
    },
  });
  await prisma.activityLog.create({
    data: { eventType: "TASK_CREATED", description: `Utworzono zadanie ${task.reference}: ${task.title}`, userId: user.id, userName: user.name ?? "Nieznany użytkownik", metadata: { taskId: task.id } },
  });
  revalidatePath("/tasks");
  revalidatePath("/");
}

export async function updateTaskStatus(id: string, status: TaskStatus) {
  const user = await requireAccess(3);
  const task = await prisma.task.update({
    where: { id },
    data: { status, completedAt: status === "COMPLETED" ? new Date() : null },
  });
  await prisma.taskUpdate.create({
    data: { taskId: id, description: `Zmiana statusu na ${status}`, createdBy: user.name ?? user.id },
  });
  await prisma.activityLog.create({
    data: { eventType: "TASK_UPDATED", description: `Zaktualizowano zadanie ${task.reference}: status ${status}`, userId: user.id, userName: user.name ?? "Nieznany użytkownik", metadata: { taskId: id } },
  });
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${id}`);
  revalidatePath("/");
}

export async function addTaskComment(taskId: string, formData: FormData) {
  const user = await requireAccess(2);
  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 2 || body.length > 3000) throw new Error("Komentarz musi mieć od 2 do 3000 znaków");
  await prisma.taskComment.create({ data: { taskId, authorId: user.id, body } });
  await logEvent("TASK_COMMENT", "Dodano komentarz do zadania", { taskId });
  revalidatePath(`/tasks/${taskId}`);
}

export async function assignOperatorToTask(taskId: string, formData: FormData) {
  const user = await requireAccess(3);
  const operatorId = String(formData.get("operatorId") ?? "");
  if (!operatorId) throw new Error("Wybierz operatora");

  await prisma.$transaction([
    prisma.taskAssignment.upsert({
      where: { taskId_operatorId: { taskId, operatorId } },
      update: { assignedAt: new Date() },
      create: { taskId, operatorId, userId: user.id },
    }),
    prisma.task.update({ where: { id: taskId }, data: { status: "ASSIGNED" } }),
  ]);
  await prisma.taskUpdate.create({
    data: { taskId, description: `Przydzielono operatora do zadania`, createdBy: user.name ?? user.id },
  });
  await logEvent("TASK_UPDATED", "Przydzielono operatora do zadania", { taskId, operatorId });
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${taskId}`);
}

export async function archiveTask(taskId: string) {
  await requireAccess(7);
  await prisma.task.update({ where: { id: taskId }, data: { archivedAt: new Date(), status: "CANCELLED" } });
  await logEvent("TASK_ARCHIVED", "Zarchiwizowano zadanie", { taskId });
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${taskId}`);
}

const documentSchema = z.object({
  documentNumber: z.string().trim().min(3).max(40),
  title: z.string().trim().min(3).max(200),
  category: z.nativeEnum(DocumentCategory),
  accessLevel: z.coerce.number().int().min(1).max(10),
  content: z.string().trim().max(30000).optional(),
  attachmentUrl: z.string().trim().url().optional().or(z.literal("")),
  unitId: z.string().optional(),
});

export async function createDocument(formData: FormData) {
  const user = await requireAccess(5);
  const parsed = documentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Nieprawidłowe dane dokumentu");
  const document = await prisma.document.create({
    data: {
      ...parsed.data,
      attachmentUrl: parsed.data.attachmentUrl || null,
      unitId: parsed.data.unitId || null,
      authorId: user.id,
    },
  });
  await prisma.documentVersion.create({
    data: { documentId: document.id, title: document.title, content: document.content, changedById: user.id },
  });
  await prisma.activityLog.create({
    data: { eventType: "DOCUMENT_CREATED", description: `Dodano dokument ${document.documentNumber}: ${document.title}`, userId: user.id, userName: user.name ?? "Nieznany użytkownik", metadata: { documentId: document.id } },
  });
  revalidatePath("/documents");
  revalidatePath("/");
}

export async function updateDocument(id: string, formData: FormData) {
  const user = await requireAccess(6);
  const parsed = documentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Nieprawidłowe dane dokumentu");

  const previous = await prisma.document.findUnique({ where: { id } });
  if (!previous) throw new Error("Dokument nie istnieje");

  await prisma.$transaction([
    prisma.document.update({
      where: { id },
      data: {
        ...parsed.data,
        attachmentUrl: parsed.data.attachmentUrl || null,
        unitId: parsed.data.unitId || null,
      },
    }),
    prisma.documentVersion.create({
      data: { documentId: id, title: parsed.data.title, content: parsed.data.content, changedById: user.id },
    }),
  ]);
  await prisma.activityLog.create({
    data: { eventType: "DOCUMENT_UPDATED", description: `Zaktualizowano dokument ${previous.documentNumber}: ${parsed.data.title}`, userId: user.id, userName: user.name ?? "Nieznany użytkownik", metadata: { documentId: id } },
  });
  revalidatePath("/documents");
  revalidatePath(`/documents/${id}`);
}

const noticeSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(3).max(5000),
  accessLevel: z.coerce.number().int().min(1).max(10),
});

export async function createNotice(formData: FormData) {
  const user = await requireAccess(6);
  const parsed = noticeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Nieprawidłowe dane komunikatu");
  await prisma.notice.create({ data: { ...parsed.data, authorId: user.id } });
  await prisma.activityLog.create({
    data: { eventType: "NOTICE_CREATED", description: `Opublikowano komunikat: ${parsed.data.title}`, userId: user.id, userName: user.name ?? "Nieznany użytkownik" },
  });
  revalidatePath("/");
  revalidatePath("/communications");
}
