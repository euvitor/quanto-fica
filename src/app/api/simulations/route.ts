import { and, desc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { runRealEstateSimulation } from "@/application/use-cases/run-simulation";
import {
  buildSimulationSummary,
  simulationPayloadSchema,
} from "@/application/use-cases/simulation-payload";
import { getAuth } from "@/infra/auth/auth";
import { getDb } from "@/infra/db";
import { savedSimulations } from "@/infra/db/schema";

export async function GET(request: Request) {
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

  const items = await db
    .select()
    .from(savedSimulations)
    .where(eq(savedSimulations.userId, session.user.id))
    .orderBy(desc(savedSimulations.createdAt));

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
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

  const normalizedTitle = parsed.data.title.trim().toLowerCase();
  const existing = await db
    .select({
      id: savedSimulations.id,
      title: savedSimulations.title,
    })
    .from(savedSimulations)
    .where(
      and(
        eq(savedSimulations.userId, session.user.id),
        sql`lower(trim(${savedSimulations.title})) = ${normalizedTitle}`,
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json(
      {
        error: `Já existe um cenário chamado "${existing[0].title}".`,
        existingId: existing[0].id,
        existingTitle: existing[0].title,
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

  try {
    const [created] = await db
      .insert(savedSimulations)
      .values({
        userId: session.user.id,
        title: parsed.data.title,
        productId: "real-estate-financing",
        inputJson: sim.input,
        summaryJson: buildSimulationSummary(sim.data),
      })
      .returning();

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    const pgCode =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : null;
    if (pgCode === "23505") {
      return NextResponse.json(
        { error: `Já existe um cenário chamado "${parsed.data.title}".` },
        { status: 409 },
      );
    }
    throw err;
  }
}
