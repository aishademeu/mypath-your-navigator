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

  // Ensure the profile fixture exists even if a future local migration changes
  // the auth trigger contract. This uses only the isolated local service role.
  const { error: parentRoleError } = await supabase
    .from("profiles")
    .upsert({
      id: parent.id,
      email: parent.email,
      name: "MyPath E2E Parent",
      role: "parent",
    }, { onConflict: "id" });
  if (parentRoleError) throw parentRoleError;

  const { error: studentProfileError } = await supabase
    .from("profiles")
    .upsert({
      id: student.id,
      email: student.email,
      name: "MyPath E2E Student",
      role: "student",
      age: 14,
      grade: "8",
      country: "Kazakhstan",
      country_code: "KZ",
      school: "E2E Test School",
      mini_bio: "Synthetic account used only in local browser tests.",
    }, { onConflict: "id" });
  if (studentProfileError) throw studentProfileError;

  const { error: subscriptionError } = await supabase.from("subscriptions").upsert({
    user_id: student.id,
    plan: "pro",
    status: "active",
    current_period_end: "2027-01-15T00:00:00.000Z",
  }, { onConflict: "user_id" });
  if (subscriptionError) throw subscriptionError;

  const { data: school, error: schoolError } = await supabase.from("school_workspaces")
    .insert({ name: "E2E Test School Workspace", created_by: parent.id })
    .select("id").single();
  if (schoolError || !school) throw schoolError || new Error("Could not create E2E school workspace");

  const { error: membershipError } = await supabase.from("school_memberships").insert({
    workspace_id: school.id, user_id: parent.id, role: "educator", status: "active",
  });
  if (membershipError) throw membershipError;

  const { error: portfolioError } = await supabase.from("portfolio_items").insert({
    user_id: student.id,
    section: "projects",
    title: "E2E_PRIVATE_STUDENT_PORTFOLIO",
    description: "Disposable E2E privacy fixture",
  });
  if (portfolioError) throw portfolioError;

  // Seed a deterministic opportunity fixture in the disposable local DB.
  // E2E must not depend on a production/catalog seed being present or eligible.
  const { data: opportunity, error: opportunityError } = await supabase
    .from("opportunities")
    .upsert({
      slug: "e2e-issai-research-fellowship",
      title: "ISSAI High School AI Research Fellowship",
      org: "Institute of Smart Systems and Artificial Intelligence (ISSAI)",
      category: "research",
      description: "Disposable local E2E opportunity fixture.",
      url: "https://issai.nu.edu.kz",
      official_url: "https://issai.nu.edu.kz",
      status: "approved",
      verified: true,
      tags: ["ai", "computer_science", "stem"],
      fields: ["ai", "computer_science", "stem"],
      requirements: ["E2E local fixture"],
      min_grade: 9,
      max_grade: 11,
      eligibility_countries: ["KZ"],
      cost_type: "free",
      format: "hybrid",
      location: "Astana, Kazakhstan",
    }, { onConflict: "slug" })
    .select("id")
    .single();
  if (opportunityError || !opportunity) {
    throw opportunityError || new Error("Could not create the local E2E application opportunity fixture");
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
