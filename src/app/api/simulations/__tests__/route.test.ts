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

import { GET, POST } from "../route";

function createSelectMock(rows: unknown[]) {
  const limit = vi.fn().mockResolvedValue(rows);
  const orderBy = vi.fn().mockResolvedValue(rows);
  const where = vi.fn().mockReturnValue({ limit, orderBy });
  const from = vi.fn().mockReturnValue({ where });
  return vi.fn().mockReturnValue({ from });
}

describe("/api/simulations route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    simulationsRateLimiter.reset();
  });

  it("returns 503 when db or auth is not configured", async () => {
    mockGetDb.mockReturnValue(null);
    mockGetAuth.mockReturnValue(null);

    const res = await GET(new Request("http://localhost/api/simulations"));
    expect(res.status).toBe(503);
  });

  it("returns 401 when unauthenticated on GET and POST", async () => {
    mockGetDb.mockReturnValue({});
    mockGetAuth.mockReturnValue({
      api: { getSession: vi.fn().mockResolvedValue(null) },
    });

    const getRes = await GET(new Request("http://localhost/api/simulations"));
    expect(getRes.status).toBe(401);

    const postRes = await POST(
      new Request("http://localhost/api/simulations", {
        method: "POST",
        body: JSON.stringify({}),
      }),
    );
    expect(postRes.status).toBe(401);
  });

  it("returns 200 with user simulations on GET", async () => {
    const items = [{ id: "sim-1", title: "Teste", userId: "user-1" }];
    mockGetDb.mockReturnValue({ select: createSelectMock(items) });
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      },
    });

    const res = await GET(new Request("http://localhost/api/simulations"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.items).toEqual(items);
  });

  it("returns 400 for malformed JSON or invalid simulation payload on POST", async () => {
    mockGetDb.mockReturnValue({});
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      },
    });

    const badJson = await POST(
      new Request("http://localhost/api/simulations", {
        method: "POST",
        body: "{invalid",
      }),
    );
    expect(badJson.status).toBe(400);

    const badPayload = await POST(
      new Request("http://localhost/api/simulations", {
        method: "POST",
        body: JSON.stringify({ title: "A", input: {} }),
      }),
    );
    expect(badPayload.status).toBe(400);
  });

  it("returns 409 when simulation title already exists for user", async () => {
    mockGetDb.mockReturnValue({
      select: createSelectMock([{ id: "existing-1", title: "Meu Apê" }]),
    });
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      },
    });

    const res = await POST(
      new Request("http://localhost/api/simulations", {
        method: "POST",
        body: JSON.stringify({
          title: "meu apê",
          productId: "real-estate-financing",
          input: DEFAULT_REAL_ESTATE_INPUT,
        }),
      }),
    );
    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.existingId).toBe("existing-1");
  });

  it("returns 409 when database raises unique violation 23505 on insert", async () => {
    const returning = vi.fn().mockRejectedValue({ code: "23505" });
    const values = vi.fn().mockReturnValue({ returning });
    const insert = vi.fn().mockReturnValue({ values });

    mockGetDb.mockReturnValue({
      select: createSelectMock([]),
      insert,
    });
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      },
    });

    const res = await POST(
      new Request("http://localhost/api/simulations", {
        method: "POST",
        body: JSON.stringify({
          title: "Race Condition",
          productId: "real-estate-financing",
          input: DEFAULT_REAL_ESTATE_INPUT,
        }),
      }),
    );
    expect(res.status).toBe(409);
  });

  it("returns 201 on valid POST", async () => {
    const createdItem = { id: "sim-new", title: "Cenário Novo" };
    const returning = vi.fn().mockResolvedValue([createdItem]);
    const values = vi.fn().mockReturnValue({ returning });
    const insert = vi.fn().mockReturnValue({ values });

    mockGetDb.mockReturnValue({
      select: createSelectMock([]),
      insert,
    });
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
      },
    });

    const res = await POST(
      new Request("http://localhost/api/simulations", {
        method: "POST",
        body: JSON.stringify({
          title: "Cenário Novo",
          productId: "real-estate-financing",
          input: DEFAULT_REAL_ESTATE_INPUT,
        }),
      }),
    );
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.item).toEqual(createdItem);
  });

  it("returns 429 when rate limit is exceeded", async () => {
    mockGetDb.mockReturnValue({ select: createSelectMock([]) });
    mockGetAuth.mockReturnValue({
      api: {
        getSession: vi.fn().mockResolvedValue({ user: { id: "user-flood" } }),
      },
    });

    for (let i = 0; i < 60; i++) {
      const res = await GET(new Request("http://localhost/api/simulations"));
      expect(res.status).toBe(200);
    }

    const blocked = await GET(new Request("http://localhost/api/simulations"));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
  });
});
