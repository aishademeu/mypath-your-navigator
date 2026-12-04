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

for (const user of data.users.filter((item) => emails.includes(item.email))) {
  const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
  if (deleteError) throw deleteError;
}

process.stdout.write("Deleted isolated local E2E accounts and their cascading test data.\n");
