import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { realEstateInputSchema } from "@/application/schemas/real-estate.schema";
import { runRealEstateSimulation } from "@/application/use-cases/run-simulation";
import { getAuth } from "@/infra/auth/auth";
import { getDb } from "@/infra/db";
import { savedSimulations } from "@/infra/db/schema";

const createSimulationBodySchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Informe um título com pelo menos 2 caracteres")
    .max(80, "Título muito longo"),
  input: realEstateInputSchema,
});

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

  const parsed = createSimulationBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
      { status: 400 },
    );
  }

  const sim = runRealEstateSimulation(parsed.data.input);
  if (!sim.success) {
    return NextResponse.json(
      { error: "Parâmetros de financiamento inválidos." },
      { status: 400 },
    );
  }

  const [created] = await db
    .insert(savedSimulations)
    .values({
      userId: session.user.id,
      title: parsed.data.title,
      productId: "real-estate-financing",
      inputJson: sim.input,
      summaryJson: {
        financedAmount: sim.data.financedAmount,
        cheaperSystem: sim.data.comparison.cheaperSystem,
        totalSavings: sim.data.comparison.totalSavings,
        sacTotalPaid: sim.data.sac.totalPaid,
        priceTotalPaid: sim.data.price.totalPaid,
        sacCetAnnual: sim.data.sac.cetAnnualRate,
        priceCetAnnual: sim.data.price.cetAnnualRate,
      },
    })
    .returning();

  return NextResponse.json({ item: created }, { status: 201 });
}
