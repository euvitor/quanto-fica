/**
 * Verifica se o erro retornado pelo driver PostgreSQL corresponde a uma
 * violação de restrição de unicidade (SQLSTATE 23505).
 */
export function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== "object" || err === null || !("code" in err)) {
    return false;
  }
  return String((err as { code?: unknown }).code) === "23505";
}
