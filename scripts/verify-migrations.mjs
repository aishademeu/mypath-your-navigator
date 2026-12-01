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
const publicPortfolioView = phaseA1.slice(
  phaseA1.indexOf("CREATE OR REPLACE VIEW public.public_portfolios"),
  phaseA1.indexOf("GRANT SELECT ON public.public_portfolios"),
);
if (!publicPortfolioView.includes("security_barrier = true") ||
    !publicPortfolioView.includes("WHERE p.is_public = true AND pr.parental_consent = 'given'")) {
  throw new Error("Public portfolio view must be a security barrier and require explicit consent before publishing any student data.");
}
if (!phaseA1.includes("CREATE OR REPLACE FUNCTION private.is_admin()") ||
    phaseA1.includes("public.is_admin(auth.uid())")) {
  throw new Error("Phase A1 policies must use the private caller-scoped admin helper.");
}
const evidenceStorage = await readMigration("20261018200100_evidence_storage_bucket.sql");
if (evidenceStorage.includes("public.is_admin") || !evidenceStorage.includes("private.is_admin()")) {
  throw new Error("Evidence storage policies must use the private admin helper.");
}
if (!phaseA1.includes('CREATE POLICY "reports insert authenticated"') ||
    !phaseA1.includes('CREATE POLICY "reports insert anonymous"')) {
  throw new Error("Reports must not allow authenticated users to impersonate another reporter.");
}
if (!parentCore.includes('CREATE POLICY "users can view own parent links"')) {
  throw new Error("Parent core migration must define the read-only link policy.");
}
if (!parentCore.includes("ALTER COLUMN student_id SET NOT NULL") ||
    !parentCore.includes("WHERE student_id IS NULL")) {
  throw new Error("Parent core must enforce the student account link when no legacy NULL rows remain.");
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
if (!phaseA1.includes("SET parental_consent = 'pending'") ||
    !phaseA1.includes("age < 16") ||
    !phaseA1.includes("birth_year > 2010")) {
  throw new Error("Existing minor profiles must default to pending parental consent.");
}
if (!hardening.includes("DROP FUNCTION IF EXISTS public.is_parent(uuid)") ||
    !hardening.includes("DROP FUNCTION IF EXISTS public.is_linked_parent(uuid, uuid)")) {
  throw new Error("Exposed parent authorization helpers must be removed after dependent policies are migrated.");
}
if (!hardening.includes("prevent_profile_admin_role_escalation") ||
    !hardening.includes("The admin role can only be assigned by a trusted server operation")) {
  throw new Error("Authenticated users must not be able to promote their own profile to admin.");
}

console.log(`Migration integrity checks passed (${files.length} migrations).`);
