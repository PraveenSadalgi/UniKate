import fs from "node:fs";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname, "..");
const migrationsDir = path.join(rootDir, "supabase", "migrations");
const outputFile = path.join(rootDir, "supabase", "consolidated_schema.sql");

const files = fs
  .readdirSync(migrationsDir)
  .filter((name) => name.endsWith(".sql"))
  .sort();

const header = [
  "-- ============================================================================",
  "-- UniKate — Consolidated Supabase PostgreSQL Setup Script",
  "-- Generated from ordered files in supabase/migrations/.",
  "-- Run this script in a fresh Supabase SQL Editor or execute migrations in order.",
  "-- ============================================================================",
  "",
].join("\n");

const body = files
  .map((file) => {
    const content = fs.readFileSync(path.join(migrationsDir, file), "utf8").trim();
    return `-- >>> BEGIN MIGRATION: ${file}\n${content}\n-- <<< END MIGRATION: ${file}\n`;
  })
  .join("\n");

fs.writeFileSync(outputFile, `${header}\n${body}`, "utf8");
console.log(`Generated ${outputFile} from ${files.length} migration files.`);
