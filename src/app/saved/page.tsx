import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import {
  SavedScenariosClient,
  type SavedSimulationItem,
} from "@/components/saved/saved-scenarios-client";
import { getAuth } from "@/infra/auth/auth";
import { getDb, isDatabaseConfigured } from "@/infra/db";
import type {
  SavedSimulationInput,
  SavedSimulationProductId,
  SavedSimulationSummary,
} from "@/infra/db/schema";
import { savedSimulations } from "@/infra/db/schema";

interface SavedPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSafeReturnTo(
  params: Record<string, string | string[] | undefined>,
): string | null {
  const raw = Array.isArray(params.returnTo)
    ? params.returnTo[0]
    : params.returnTo;
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return null;
  }
  return raw;
}

async function SavedContent({ searchParams }: SavedPageProps) {
  const resolvedParams = await searchParams;
  const returnTo = getSafeReturnTo(resolvedParams);
  const dbConfigured = isDatabaseConfigured();
  const db = getDb();
  const auth = getAuth();

  let currentUser: { id: string; name: string; email: string } | null = null;
  let items: SavedSimulationItem[] = [];

  if (db && auth) {
    const reqHeaders = await headers();
    const session = await auth.api.getSession({ headers: reqHeaders });
    if (session?.user) {
      currentUser = {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
      };
      const rows = await db
        .select()
        .from(savedSimulations)
        .where(eq(savedSimulations.userId, session.user.id))
        .orderBy(desc(savedSimulations.createdAt));

      items = rows.map((row) => ({
        id: row.id,
        title: row.title,
        productId: row.productId as SavedSimulationProductId,
        inputJson: row.inputJson as SavedSimulationInput,
        summaryJson: row.summaryJson as SavedSimulationSummary,
        createdAt: row.createdAt.toISOString(),
      }));
    }
  }

  return (
    <SavedScenariosClient
      dbConfigured={dbConfigured}
      initialUser={currentUser}
      initialItems={items}
      returnTo={returnTo}
    />
  );
}

export default function SavedPage({ searchParams }: SavedPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="py-12 text-center text-sm text-muted-foreground">
              Carregando cenários...
            </div>
          }
        >
          <SavedContent searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
