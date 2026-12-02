import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { getAuth } from "@/infra/auth/auth";

export async function GET(request: Request) {
  const auth = getAuth();
  if (!auth) {
    return NextResponse.json(
      { error: "Banco de dados não configurado (DATABASE_URL ausente)." },
      { status: 503 },
    );
  }
  return toNextJsHandler(auth).GET(request);
}

export async function POST(request: Request) {
  const auth = getAuth();
  if (!auth) {
    return NextResponse.json(
      { error: "Banco de dados não configurado (DATABASE_URL ausente)." },
      { status: 503 },
    );
  }
  return toNextJsHandler(auth).POST(request);
}
