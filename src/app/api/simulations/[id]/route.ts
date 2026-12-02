import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getAuth } from "@/infra/auth/auth";
import { getDb } from "@/infra/db";
import { savedSimulations } from "@/infra/db/schema";

interface RouteContext {
  params: Promise<{ id: string }>;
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

  const { id } = await context.params;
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
