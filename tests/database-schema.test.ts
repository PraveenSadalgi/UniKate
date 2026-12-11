import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { STORAGE_BUCKETS } from "@/types/database";

const rootDir = path.resolve(import.meta.dirname, "..");
const migrationsDir = path.join(rootDir, "supabase", "migrations");
const consolidatedPath = path.join(rootDir, "supabase", "consolidated_schema.sql");

describe("Phase 2 database migrations & RLS coverage", () => {
  it("contains ordered migrations 0001 through 0010 matching consolidated_schema.sql", () => {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    expect(files).toEqual([
      "0001_extensions_and_enums.sql",
      "0002_profiles_and_students.sql",
      "0003_academic_vault_and_sharing.sql",
      "0004_companies_and_recruitment.sql",
      "0005_ai_learning_and_quizzes.sql",
      "0006_interviews_and_integrity.sql",
      "0007_notifications_and_audit.sql",
      "0008_storage_buckets_and_policies.sql",
      "0009_rls_helpers_triggers_and_rpcs.sql",
      "0010_enable_rls_and_policies.sql",
      "0011_grants_and_permissions.sql",
    ]);

    const consolidated = fs.readFileSync(consolidatedPath, "utf8");
    for (const file of files) {
      expect(consolidated).toContain(`-- >>> BEGIN MIGRATION: ${file}`);
      expect(consolidated).toContain(`-- <<< END MIGRATION: ${file}`);
    }
  });

  it("enables Row Level Security on every public table created in migrations", () => {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    const createdTables = new Set<string>();
    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      const matches = sql.matchAll(/CREATE TABLE IF NOT EXISTS public\.([a-z0-9_]+)/gi);
      for (const m of matches) {
        if (m[1]) createdTables.add(m[1]);
      }
    }

    const rlsSql = fs.readFileSync(
      path.join(migrationsDir, "0010_enable_rls_and_policies.sql"),
      "utf8"
    );

    expect(createdTables.size).toBeGreaterThanOrEqual(35);
    for (const table of createdTables) {
      expect(rlsSql).toContain(
        `ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`
      );
    }

    // Quiz answer keys must never have a client SELECT policy
    expect(rlsSql).not.toMatch(/CREATE POLICY .* ON public\.quiz_question_answers/i);
  });

  it("defines all sensitive storage buckets as private in 0008", () => {
    const storageSql = fs.readFileSync(
      path.join(migrationsDir, "0008_storage_buckets_and_policies.sql"),
      "utf8"
    );

    for (const bucket of Object.values(STORAGE_BUCKETS.PRIVATE)) {
      expect(storageSql).toMatch(new RegExp(`'${bucket}',\\s*'${bucket}',\\s*false`));
    }
  });

  it("creates browser client and blocks admin client in browser runtime", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");

    const client = createSupabaseBrowserClient();
    expect(client).toBeDefined();

    expect(() => createSupabaseAdminClient()).toThrow(
      "getServerEnv() must only be called on the server."
    );
    vi.unstubAllEnvs();
  });
});
