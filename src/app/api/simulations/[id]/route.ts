import { and, eq, ne, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { runRealEstateSimulation } from "@/application/use-cases/run-simulation";
import {
  buildSimulationSummary,
  simulationPayloadSchema,
} from "@/application/use-cases/simulation-payload";
import { getAuth } from "@/infra/auth/auth";
import { getDb } from "@/infra/db";
import { savedSimulations } from "@/infra/db/schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const uuidSchema = z.string().uuid();

export async function PATCH(request: Request, context: RouteContext) {
  const db = getDb();
  const auth = getAuth();
  if (!db || !auth) {
    return NextResponse.json(
      { error: "Persistência não configurada." },
      { status: 503 },
    );
  }

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = simulationPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
      { status: 400 },
    );
  }

  const { id: rawId } = await context.params;
  const parsedId = uuidSchema.safeParse(rawId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }
  const id = parsedId.data;
  const normalizedTitle = parsed.data.title.trim().toLowerCase();

  const conflict = await db
    .select({ id: savedSimulations.id, title: savedSimulations.title })
    .from(savedSimulations)
    .where(
      and(
        eq(savedSimulations.userId, session.user.id),
        ne(savedSimulations.id, id),
        sql`lower(trim(${savedSimulations.title})) = ${normalizedTitle}`,
      ),
    )
    .limit(1);

  if (conflict.length > 0) {
    return NextResponse.json(
      {
        error: `Já existe outro cenário chamado "${conflict[0].title}".`,
        existingId: conflict[0].id,
        existingTitle: conflict[0].title,
      },
      { status: 409 },
    );
  }

  const sim = runRealEstateSimulation(parsed.data.input);
  if (!sim.success) {
    return NextResponse.json(
      { error: "Parâmetros de financiamento inválidos." },
      { status: 400 },
    );
  }

  const [updated] = await db
    .update(savedSimulations)
    .set({
      title: parsed.data.title,
      inputJson: sim.input,
      summaryJson: buildSimulationSummary(sim.data),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(savedSimulations.id, id),
        eq(savedSimulations.userId, session.user.id),
      ),
    )
    .returning();

  if (!updated) {
    return NextResponse.json(
      { error: "Simulação não encontrada." },
      { status: 404 },
    );
  }

  return NextResponse.json({ item: updated });
}

export async function DELETE(request: Request, context: RouteContext) {
  const db = getDb();
  const auth = getAuth();
  if (!db || !auth) {
    return NextResponse.json(
      { error: "Persistência não configurada." },
      { status: 503 },
    );
  }

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const parsedId = uuidSchema.safeParse(rawId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }
  const id = parsedId.data;
  const deleted = await db
    .delete(savedSimulations)
    .where(
      and(
        eq(savedSimulations.id, id),
        eq(savedSimulations.userId, session.user.id),
      ),
    )
    .returning({ id: savedSimulations.id });

  if (deleted.length === 0) {
    return NextResponse.json(
      { error: "Simulação não encontrada." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}
