import { cookies, headers } from "next/headers";

export interface User {
  id: string;
  email?: string;
  name?: string;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
}

export interface AuthResponse {
  data: { user: User | null };
  error: Error | null;
}

export interface QueryResult<T = unknown> {
  data: T | null;
  error: Error | null;
}

class SupabaseQueryBuilder {
  private url: string;
  private apikey: string;
  private token?: string;
  private table: string;
  private selectQuery: string = "*";
  private filters: string[] = [];
  private orderQuery: string = "";

  constructor(url: string, apikey: string, table: string, token?: string) {
    this.url = url;
    this.apikey = apikey;
    this.table = table;
    this.token = token;
  }

  select(query: string = "*") {
    this.selectQuery = query;
    return this;
  }

  eq(column: string, value: string | number) {
    this.filters.push(`${encodeURIComponent(column)}=eq.${encodeURIComponent(String(value))}`);
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    const dir = options?.ascending ? "asc" : "desc";
    this.orderQuery = `order=${encodeURIComponent(column)}.${dir}`;
    return this;
  }

  async then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    try {
      if (!this.url || !this.apikey) {
        const fallbackResult: QueryResult = { data: [], error: null };
        return onfulfilled ? onfulfilled(fallbackResult) : (fallbackResult as unknown as TResult1);
      }

      const queryParams: string[] = [];
      if (this.selectQuery) {
        queryParams.push(`select=${encodeURIComponent(this.selectQuery)}`);
      }
      if (this.filters.length > 0) {
        queryParams.push(...this.filters);
      }
      if (this.orderQuery) {
        queryParams.push(this.orderQuery);
      }

      const queryString = queryParams.length > 0 ? `?${queryParams.join("&")}` : "";
      const endpoint = `${this.url.replace(/\/$/, "")}/rest/v1/${this.table}${queryString}`;

      const res = await fetch(endpoint, {
        method: "GET",
        headers: {
          apikey: this.apikey,
          Authorization: `Bearer ${this.token || this.apikey}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      if (!res.ok) {
        const errorText = await res.text();
        const result: QueryResult = { data: null, error: new Error(errorText || res.statusText) };
        return onfulfilled ? onfulfilled(result) : (result as unknown as TResult1);
      }

      const data = await res.json();
      const result: QueryResult = { data, error: null };
      return onfulfilled ? onfulfilled(result) : (result as unknown as TResult1);
    } catch (err) {
      const result: QueryResult = {
        data: null,
        error: err instanceof Error ? err : new Error(String(err)),
      };
      if (onrejected) return onrejected(err);
      return onfulfilled ? onfulfilled(result) : (result as unknown as TResult1);
    }
  }
}

function parseJwt(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length >= 2) {
      const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const json = Buffer.from(b64, "base64").toString("utf-8");
      return JSON.parse(json);
    }
  } catch {
    // Ignore fallback
  }
  return null;
}

export async function createClient() {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  const cookieHeader = allCookies.map((c) => `${c.name}=${c.value}`).join("; ");

  let sessionUser: User | null = null;
  let sessionToken: string | undefined;

  // 1. Try resolving session from NextAuth endpoint
  try {
    const headerList = await headers();
    const host = headerList.get("host") || "localhost:3000";
    const protocol = headerList.get("x-forwarded-proto") || "http";

    const authRes = await fetch(`${protocol}://${host}/api/auth/session`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });

    if (authRes.ok) {
      const authData = await authRes.json();
      if (authData?.user) {
        sessionUser = {
          id: authData.user.id || authData.user.email || "user",
          email: authData.user.email,
          name: authData.user.name,
          user_metadata: authData.user,
        };
      }
    }
  } catch {
    // Continue to cookie parsing
  }

  // 2. Try resolving from NextAuth JWT or Supabase cookies if endpoint didn't respond
  if (!sessionUser) {
    for (const c of allCookies) {
      const name = c.name.toLowerCase();
      if (
        name.includes("session-token") ||
        name.includes("auth-token") ||
        name.startsWith("sb-")
      ) {
        const payload = parseJwt(c.value);
        if (payload && (payload.sub || payload.id || payload.email)) {
          sessionUser = {
            id: String(payload.sub || payload.id || payload.email),
            email: typeof payload.email === "string" ? payload.email : undefined,
            name: typeof payload.name === "string" ? payload.name : undefined,
            user_metadata: payload,
          };
          sessionToken = c.value;
          break;
        }
      }
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "";

  return {
    auth: {
      getUser: async (): Promise<AuthResponse> => ({
        data: { user: sessionUser },
        error: null,
      }),
    },
    from: (table: string) =>
      new SupabaseQueryBuilder(supabaseUrl, supabaseKey, table, sessionToken),
  };
}