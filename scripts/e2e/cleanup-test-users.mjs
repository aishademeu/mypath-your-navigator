import { createClient } from "@supabase/supabase-js";

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  process.stdout.write("Supabase test service is unavailable; no remote cleanup was attempted.\n");
  process.exit(0);
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const emails = [process.env.E2E_STUDENT_EMAIL, process.env.E2E_PARENT_EMAIL].filter(Boolean);
const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 100 });
if (error) throw error;

async function listStorageEntries(prefix) {
  const entries = [];
  for (let offset = 0; ; offset += 100) {
    const { data: page, error: listError } = await supabase.storage
      .from("evidence")
      .list(prefix, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
    if (listError) throw new Error("Could not list isolated E2E evidence objects: " + listError.message);
    entries.push(...(page || []));
    if (!page || page.length < 100) break;
  }
  return entries;
}

async function removeUserEvidenceObjects(userId) {
  // Evidence paths are strictly user/item/file. Enumerate only this disposable
  // user's namespace so failed uploads (without metadata rows) are also removed.
  const rootEntries = await listStorageEntries(userId);
  const paths = [];
  for (const entry of rootEntries) {
    if (entry.id) {
      paths.push(userId + "/" + entry.name);
      continue;
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(entry.name)) {
      continue;
    }
    const files = await listStorageEntries(userId + "/" + entry.name);
    for (const file of files) {
      if (file.id) paths.push(userId + "/" + entry.name + "/" + file.name);
    }
  }

  for (let offset = 0; offset < paths.length; offset += 100) {
    const { error: removeError } = await supabase.storage
      .from("evidence")
      .remove(paths.slice(offset, offset + 100));
    if (removeError) throw new Error("Could not remove isolated E2E evidence objects: " + removeError.message);
  }
  return paths.length;
}

let removedObjects = 0;
for (const user of data.users.filter((item) => emails.includes(item.email))) {
  removedObjects += await removeUserEvidenceObjects(user.id);
  const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
  if (deleteError) throw deleteError;
}

process.stdout.write("Deleted isolated E2E accounts and cascading data; removed " + removedObjects + " evidence Storage object(s).\n");
