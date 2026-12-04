import { createClient } from "@supabase/supabase-js";

const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "E2E_STUDENT_EMAIL", "E2E_STUDENT_PASSWORD", "E2E_PARENT_EMAIL", "E2E_PARENT_PASSWORD"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required E2E variable: ${key}`);
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function removeIfExists(email) {
  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 100 });
  if (error) throw error;
  const existing = data.users.find((user) => user.email === email);
  if (existing) {
    const { error: deleteError } = await supabase.auth.admin.deleteUser(existing.id);
    if (deleteError) throw deleteError;
  }
}

async function createUser(email, password, metadata) {
  await removeIfExists(email);
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
  });
  if (error || !data.user) throw error || new Error(`Could not create E2E user ${email}`);
  return data.user;
}

try {
  const student = await createUser(process.env.E2E_STUDENT_EMAIL, process.env.E2E_STUDENT_PASSWORD, {
    name: "MyPath E2E Student",
    requested_account_type: "student",
    age: "14",
    country: "Kazakhstan",
    grade: "8",
  });

  const parent = await createUser(process.env.E2E_PARENT_EMAIL, process.env.E2E_PARENT_PASSWORD, {
    name: "MyPath E2E Parent",
    requested_account_type: "parent",
    country: "Kazakhstan",
  });

  const { data: parentProfile, error: parentRoleError } = await supabase
    .from("profiles")
    .update({ role: "parent" })
    .eq("id", parent.id)
    .select("id")
    .maybeSingle();
  if (parentRoleError || !parentProfile) throw parentRoleError || new Error("Parent test role was not persisted");

  const { error: portfolioError } = await supabase.from("portfolio_items").insert({
    user_id: student.id,
    section: "projects",
    title: "E2E_PRIVATE_STUDENT_PORTFOLIO",
    description: "Disposable E2E privacy fixture",
  });
  if (portfolioError) throw portfolioError;

  const { data: opportunity, error: opportunityError } = await supabase
    .from("opportunities")
    .select("id")
    .eq("slug", "issai-research-fellowship-2027")
    .eq("status", "approved")
    .single();
  if (opportunityError || !opportunity) {
    throw opportunityError || new Error("The approved E2E application opportunity fixture is missing");
  }

  const { error: applicationError } = await supabase.from("saved_opportunities").insert({
    user_id: student.id,
    opportunity_id: String(opportunity.id),
    status: "saved",
  });
  if (applicationError) throw applicationError;

  // Do not print credentials, tokens, or user metadata into CI logs.
  process.stdout.write("Created isolated local student and parent QA accounts.\n");
} catch (error) {
  for (const email of [process.env.E2E_STUDENT_EMAIL, process.env.E2E_PARENT_EMAIL]) {
    try { await removeIfExists(email); } catch {}
  }
  throw error;
}
