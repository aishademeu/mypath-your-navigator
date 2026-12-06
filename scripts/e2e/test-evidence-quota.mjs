import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "E2E_STUDENT_EMAIL"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required E2E variable: ${key}`);
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: users, error: usersError } = await supabase.auth.admin.listUsers({ page: 1, perPage: 100 });
if (usersError) throw usersError;
const student = users.users.find((user) => user.email === process.env.E2E_STUDENT_EMAIL);
if (!student) throw new Error("Disposable E2E student account was not found");

const { data: item, error: itemError } = await supabase
  .from("portfolio_items")
  .select("id")
  .eq("user_id", student.id)
  .eq("title", "E2E_PRIVATE_STUDENT_PORTFOLIO")
  .single();
if (itemError || !item) throw itemError || new Error("Disposable E2E portfolio item was not found");

const fixturePaths = [];
const fileSize = 10 * 1024 * 1024;
const mimeType = "application/pdf";

async function insertFixture(index) {
  const storagePath = `${student.id}/${item.id}/${randomUUID()}.pdf`;
  fixturePaths.push(storagePath);
  const { data, error } = await supabase.rpc("insert_evidence_with_quota", {
    p_user_id: student.id,
    p_item_id: item.id,
    p_storage_path: storagePath,
    p_title: `E2E quota fixture ${index}`,
    p_file_size_bytes: fileSize,
    p_mime_type: mimeType,
  });
  if (error || !data) throw error || new Error("Quota fixture insert returned no evidence ID");
  return { id: data, storagePath, title: `E2E quota fixture ${index}` };
}

try {
  const first = await insertFixture(1);
  for (let index = 2; index <= 10; index += 1) await insertFixture(index);

  // At exactly 100 MiB, an identical retry must return the original ID
  // rather than being rejected by quota accounting.
  const { data: retryId, error: retryError } = await supabase.rpc("insert_evidence_with_quota", {
    p_user_id: student.id,
    p_item_id: item.id,
    p_storage_path: first.storagePath,
    p_title: first.title,
    p_file_size_bytes: fileSize,
    p_mime_type: mimeType,
  });
  if (retryError || retryId !== first.id) {
    throw retryError || new Error("Idempotent finalization did not return the original evidence ID");
  }

  const { data: conflictingId, error: conflictError } = await supabase.rpc("insert_evidence_with_quota", {
    p_user_id: student.id,
    p_item_id: item.id,
    p_storage_path: first.storagePath,
    p_title: "E2E conflicting title",
    p_file_size_bytes: fileSize,
    p_mime_type: mimeType,
  });
  if (!conflictError || conflictError.code !== "23505" || conflictingId) {
    throw new Error("Conflicting reuse of an evidence path was not rejected with 23505");
  }

  const overflowPath = `${student.id}/${item.id}/${randomUUID()}.pdf`;
  const { data: overflowId, error: overflowError } = await supabase.rpc("insert_evidence_with_quota", {
    p_user_id: student.id,
    p_item_id: item.id,
    p_storage_path: overflowPath,
    p_title: "E2E quota overflow",
    p_file_size_bytes: 1,
    p_mime_type: mimeType,
  });
  if (!overflowError || overflowError.code !== "23514" || overflowId) {
    throw new Error("Evidence quota did not reject a new file above 100 MiB");
  }

  process.stdout.write("Evidence RPC integration passed: exact 100 MiB quota, idempotent retry, conflicting retry rejection, and overflow rejection.\n");
} finally {
  if (fixturePaths.length) {
    const { error: cleanupError } = await supabase
      .from("evidence")
      .delete()
      .eq("user_id", student.id)
      .in("storage_path_or_url", fixturePaths);
    if (cleanupError) throw cleanupError;
  }
}
