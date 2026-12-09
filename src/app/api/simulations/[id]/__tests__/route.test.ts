import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_REAL_ESTATE_INPUT } from "@/application/schemas/real-estate.schema";
import { simulationsRateLimiter } from "@/infra/rate-limit/simulations-limiter";

const mockGetDb = vi.fn();
const mockGetAuth = vi.fn();

vi.mock("@/infra/db", () => ({
  getDb: () => mockGetDb(),
}));

vi.mock("@/infra/auth/auth", () => ({
  getAuth: () => mockGetAuth(),
}));

import { DELETE, PATCH } from "../route";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

function createSelectMock(rows: unknown[]) {
  const limit = vi.fn().mockResolvedValue(rows);
  const where = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ where });
  return vi.fn().mockReturnValue({ from });
}

function createUpdateMock(rows: unknown[], rejectWith?: unknown) {
  const returning = rejectWith
    ? vi.fn().mockRejectedValue(rejectWith)
    : vi.fn().mockResolvedValue(rows);
  const where = vi.fn().mockReturnValue({ returning });
  const set = vi.fn().mockReturnValue({ where });
  return vi.fn().mockReturnValue({ set });
}

function createDeleteMock(rows: unknown[]) {
  const returning = vi.fn().mockResolvedValue(rows);
  const where = vi.fn().mockReturnValue({ returning });
  return vi.fn().mockReturnValue({ where });
}

describe("/api/simulations/[id] route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    simulationsRateLimiter.reset();
  });

  it("returns 401 when unauthenticated", async () => {
    mockGetDb.mockReturnValue({});
    mockGetAuth.mockReturnValue({
      api: { getSession: vi.fn().mockResolvedValue(null) },
    });

    const patchRes = await PATCH(
      new Request(`http://localhost/api/simulations/${VALID_UUID}`, {
        method: "PATCH",
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(patchRes.status).toBe(401);

    const delRes = await DELETE(
      new Request(`http://localhost/api/simulations/${VALID_UUID}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(delRes.status).toBe(401);
  });

  it("returns 400 when UUID is invalid", async () => {
    mockGetDb.mockReturnValue({});
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      },
    });

    const patchRes = await PATCH(
      new Request("http://localhost/api/simulations/not-a-uuid", {
        method: "PATCH",
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: "not-a-uuid" }) },
    );
    expect(patchRes.status).toBe(400);

    const delRes = await DELETE(
      new Request("http://localhost/api/simulations/not-a-uuid", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "not-a-uuid" }) },
    );
    expect(delRes.status).toBe(400);
  });

  it("returns 404 when simulation does not exist or belongs to another user (IDOR)", async () => {
    mockGetDb.mockReturnValue({
      select: createSelectMock([]),
      update: createUpdateMock([]),
      delete: createDeleteMock([]),
    });
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      },
    });

    const patchRes = await PATCH(
      new Request(`http://localhost/api/simulations/${VALID_UUID}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: "Atualizado",
          productId: "real-estate-financing",
          input: DEFAULT_REAL_ESTATE_INPUT,
        }),
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(patchRes.status).toBe(404);

    const delRes = await DELETE(
      new Request(`http://localhost/api/simulations/${VALID_UUID}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(delRes.status).toBe(404);
  });

  it("returns 409 on PATCH title conflict or 23505 race condition", async () => {
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      },
    });

    mockGetDb.mockReturnValue({
      select: createSelectMock([{ id: "other-id", title: "Duplicado" }]),
    });

    const conflictRes = await PATCH(
      new Request(`http://localhost/api/simulations/${VALID_UUID}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: "Duplicado",
          productId: "real-estate-financing",
          input: DEFAULT_REAL_ESTATE_INPUT,
        }),
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(conflictRes.status).toBe(409);

    mockGetDb.mockReturnValue({
      select: createSelectMock([]),
      update: createUpdateMock([], { code: "23505" }),
    });

    const raceRes = await PATCH(
      new Request(`http://localhost/api/simulations/${VALID_UUID}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: "Duplicado Race",
          productId: "real-estate-financing",
          input: DEFAULT_REAL_ESTATE_INPUT,
        }),
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(raceRes.status).toBe(409);
  });

  it("returns 200 on valid PATCH and DELETE", async () => {
    const updatedItem = { id: VALID_UUID, title: "Novo Título" };
    mockGetDb.mockReturnValue({
      select: createSelectMock([]),
      update: createUpdateMock([updatedItem]),
      delete: createDeleteMock([{ id: VALID_UUID }]),
    });
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      },
    });

    const patchRes = await PATCH(
      new Request(`http://localhost/api/simulations/${VALID_UUID}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: "Novo Título",
          productId: "real-estate-financing",
          input: DEFAULT_REAL_ESTATE_INPUT,
        }),
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(patchRes.status).toBe(200);
    const patchJson = await patchRes.json();
    expect(patchJson.item).toEqual(updatedItem);

    const delRes = await DELETE(
      new Request(`http://localhost/api/simulations/${VALID_UUID}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );
    expect(delRes.status).toBe(200);
    const delJson = await delRes.json();
    expect(delJson.ok).toBe(true);
  });
});
