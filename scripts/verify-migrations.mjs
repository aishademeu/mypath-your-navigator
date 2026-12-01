import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const migrationDir = path.join(root, "supabase", "migrations");
const files = (await readdir(migrationDir))
  .filter((file) => file.endsWith(".sql"))
  .sort();

const versions = new Map();
for (const file of files) {
  if (/_down\.sql$/i.test(file) || /rollback/i.test(file)) {
    throw new Error(`Rollback SQL must live outside supabase/migrations: ${file}`);
  }

  const version = file.split("_", 1)[0];
  if (!/^\d{14}$/.test(version)) {
    throw new Error(`Invalid migration version prefix: ${file}`);
  }
  if (versions.has(version)) {
    throw new Error(`Duplicate migration version ${version}: ${versions.get(version)} and ${file}`);
  }
  versions.set(version, file);
}

const readMigration = async (name) =>
  readFile(path.join(migrationDir, name), "utf8");

const phaseA1 = await readMigration("20261018200000_shared_contract_phase_a1.sql");
const seed = await readMigration("20261101160000_seed_verified_opportunities.sql");
const parentCore = await readMigration("20260911120000_parent_core.sql");
const applicationTasks = await readMigration("20260930120000_application_tasks.sql");
const hardening = await readMigration("20261201182915_protect_profile_admin_role.sql");

if (!phaseA1.includes("CREATE UNIQUE INDEX IF NOT EXISTS idx_opportunities_slug")) {
  throw new Error("Opportunity seed requires a unique slug index in Phase A1.");
}
if (!seed.includes("ON CONFLICT (slug)")) {
  throw new Error("Opportunity seed must remain idempotent by slug.");
}
if (!phaseA1.includes("parental_consent = 'given'")) {
  throw new Error("Public contact details must require explicit parental consent.");
}
if (!phaseA1.includes("security_barrier = true")) {
  throw new Error("Public portfolio view must use a security barrier.");
}
if (!phaseA1.includes('CREATE POLICY "reports insert authenticated"') ||
    !phaseA1.includes('CREATE POLICY "reports insert anonymous"')) {
  throw new Error("Reports must not allow authenticated users to impersonate another reporter.");
}
if (!parentCore.includes('CREATE POLICY "users can view own parent links"')) {
  throw new Error("Parent core migration must define the read-only link policy.");
}
if (parentCore.includes('FOR ALL TO authenticated')) {
  throw new Error("Parent core migration must not grant browser clients link mutations.");
}
if (!applicationTasks.includes('CREATE POLICY "own tasks"')) {
  throw new Error("Application tasks must have an owner-only RLS policy.");
}
if (applicationTasks.includes("is_linked_parent")) {
  throw new Error("Application tasks must not expose student application rows to parents.");
}
if (!hardening.includes("private.is_admin()") ||
    hardening.includes("private.is_admin(uuid)") ||
    !hardening.includes("DROP FUNCTION IF EXISTS public.is_admin(uuid)")) {
  throw new Error("Admin helper must be private and derive identity from auth.uid() without user-supplied IDs.");
}
if (!hardening.includes("REVOKE INSERT, UPDATE, DELETE ON public.parent_student_links FROM authenticated")) {
  throw new Error("Browser clients must not mutate parent link rows directly.");
}

console.log(`Migration integrity checks passed (${files.length} migrations).`);
