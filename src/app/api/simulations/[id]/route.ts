import { and, eq, ne, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { parseAndComputeSimulationPayload } from "@/application/use-cases/simulation-payload";
import { getAuth } from "@/infra/auth/auth";
import { getDb } from "@/infra/db";
import { savedSimulations } from "@/infra/db/schema";
import { isUniqueViolation } from "@/infra/db/pg-errors";
import { enforceSimulationsRateLimit } from "@/infra/rate-limit/simulations-limiter";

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

  const rateLimitResponse = enforceSimulationsRateLimit(
    request,
    session.user.id,
  );
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const { id: rawId } = await context.params;
  const parsedId = uuidSchema.safeParse(rawId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }
  const id = parsedId.data;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = parseAndComputeSimulationPayload(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const normalizedTitle = parsed.title.trim().toLowerCase();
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

  let updated: (typeof savedSimulations.$inferSelect) | undefined;
  try {
    [updated] = await db
      .update(savedSimulations)
      .set({
        title: parsed.title,
        productId: parsed.productId,
        inputJson: parsed.input,
        summaryJson: parsed.summary,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(savedSimulations.id, id),
          eq(savedSimulations.userId, session.user.id),
        ),
      )
      .returning();
  } catch (err) {
    if (isUniqueViolation(err)) {
      return NextResponse.json(
        { error: `Já existe outro cenário chamado "${parsed.title}".` },
        { status: 409 },
      );
    }
    throw err;
  }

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

  const rateLimitResponse = enforceSimulationsRateLimit(
    request,
    session.user.id,
  );
  if (rateLimitResponse) {
    return rateLimitResponse;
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
