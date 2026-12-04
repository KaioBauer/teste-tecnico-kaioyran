/** Violação de unique constraint do Prisma (ex.: nome repetido). */
export function violouUnique(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002";
}
