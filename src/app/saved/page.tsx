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
import { savedSimulations } from "@/infra/db/schema";

async function SavedContent() {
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
        inputJson: row.inputJson,
        summaryJson: row.summaryJson,
        createdAt: row.createdAt.toISOString(),
      }));
    }
  }

  return (
    <SavedScenariosClient
      dbConfigured={dbConfigured}
      initialUser={currentUser}
      initialItems={items}
    />
  );
}

export default function SavedPage() {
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
          <SavedContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
