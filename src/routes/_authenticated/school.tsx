import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useSession } from "@/lib/supabase-hooks";
import { useI18n } from "@/lib/i18n";
import { usePro } from "@/lib/pro";
import {
  getMySchoolWorkspacesFn, getSchoolDashboardFn, createSchoolStudentInviteFn,
  claimSchoolStudentInviteFn, getMySchoolSharesFn, revokeSchoolShareFn,
} from "@/lib/growth-functions";

export const Route = createFileRoute("/_authenticated/school")({
  component: SchoolPage,
  head: () => ({ meta: [{ title: "MyPath — School Collaboration" }] }),
});

function SchoolPage() {
  const { lang } = useI18n();
  const { user } = useSession();
  const { isPro, openUpgrade } = usePro();
  const [workspaceId, setWorkspaceId] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [newInvite, setNewInvite] = useState("");
  const [scopes, setScopes] = useState(["readiness_summary", "portfolio_summary"]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const copy = {
    en: {
      title: "School collaboration", sub: "Student progress is shared only after the student explicitly approves a school invitation. Access can be revoked at any time.",
      educator: "Educator workspace", student: "Share with your school", invite: "Create student invite", code: "Invitation code", copy: "Copy code", redeem: "Review permissions and share", workspaces: "Your workspaces", choose: "Choose workspace", noWorkspace: "No educator workspace is linked to this account. Ask a platform administrator to add your school account.",
      dashboard: "Students who chose to share", noStudents: "No students have shared progress with this workspace yet.", readiness: "Readiness snapshot", portfolio: "Portfolio entries", applications: "Applications",
      scopes: "I agree to share only these summaries", readinessScope: "Readiness summary", portfolioScope: "Portfolio summary", applicationsScope: "Application summary",
      current: "Your current school permissions", revoke: "Revoke access", noShares: "You have not shared progress with a school.", expiry: "Expires", locked: "School collaboration is included in MyPath Pro for students.", upgrade: "Explore Pro", working: "Working…", expired: "Revoked / expired", active: "Active", note: "No chat messages, private evidence files, contact details, or full application documents are shared."
    },
    ru: {
      title: "Сотрудничество со школой", sub: "Прогресс передаётся школе только после явного согласия ученика по приглашению. Доступ можно отозвать в любой момент.",
      educator: "Кабинет наставника", student: "Поделиться со школой", invite: "Создать приглашение ученику", code: "Код приглашения", copy: "Скопировать код", redeem: "Проверить разрешения и поделиться", workspaces: "Ваши рабочие пространства", choose: "Выбери пространство", noWorkspace: "К этому аккаунту не подключён кабинет школы. Попроси администратора платформы добавить школьный аккаунт.",
      dashboard: "Ученики, которые разрешили доступ", noStudents: "Пока никто не поделился прогрессом с этой школой.", readiness: "Снимок Readiness", portfolio: "Записи портфолио", applications: "Заявки",
      scopes: "Я разрешаю передавать только эти сводки", readinessScope: "Сводка Readiness", portfolioScope: "Сводка портфолио", applicationsScope: "Сводка заявок",
      current: "Текущие разрешения для школы", revoke: "Отозвать доступ", noShares: "Ты пока не делился/делилась прогрессом со школой.", expiry: "Истекает", locked: "Сотрудничество со школой для учеников входит в MyPath Pro.", upgrade: "Посмотреть Pro", working: "Выполняется…", expired: "Отозвано / истекло", active: "Активно", note: "Переписка с ментором, приватные файлы доказательств, контактные данные и документы заявок не передаются."
    },
    kk: {
      title: "Мектеппен ынтымақтастық", sub: "Оқушы мектеп шақыруын нақты мақұлдағаннан кейін ғана прогресс бөлісіледі. Қолжетімділікті кез келген уақытта қайтарып алуға болады.",
      educator: "Тәлімгер кабинеті", student: "Мектеппен бөлісу", invite: "Оқушыға шақыру жасау", code: "Шақыру коды", copy: "Кодты көшіру", redeem: "Рұқсаттарды қарап, бөлісу", workspaces: "Жұмыс кеңістіктері", choose: "Кеңістікті таңда", noWorkspace: "Бұл аккаунтқа мектеп кабинеті қосылмаған. Платформа әкімшісінен мектеп аккаунтын қосуды сұра.",
      dashboard: "Бөлісуге рұқсат берген оқушылар", noStudents: "Әзірге ешбір оқушы бұл мектеппен прогресс бөліскен жоқ.", readiness: "Readiness көрсеткіші", portfolio: "Портфолио жазбалары", applications: "Өтінімдер",
      scopes: "Тек осы қорытындыларды бөлісуге келісемін", readinessScope: "Readiness қорытындысы", portfolioScope: "Портфолио қорытындысы", applicationsScope: "Өтінімдер қорытындысы",
      current: "Мектепке берілген рұқсаттар", revoke: "Қолжетімділікті қайтару", noShares: "Әзірге мектеппен прогресс бөліскен жоқсың.", expiry: "Мерзімі", locked: "Оқушыларға арналған мектеппен ынтымақтастық MyPath Pro құрамына кіреді.", upgrade: "Pro нұсқасын көру", working: "Орындалуда…", expired: "Қайтарылған / мерзімі өткен", active: "Белсенді", note: "Тәлімгермен чат, жеке дәлел файлдары, байланыс деректері және өтінім құжаттары бөлісілмейді."
    }
  }[lang];

  const workspacesQuery = useQuery({
    queryKey: ["school-workspaces", user?.id],
    enabled: !!user,
    queryFn: async () => (await (getMySchoolWorkspacesFn as any)({ data: {} })),
  });
  const sharesQuery = useQuery({
    queryKey: ["school-shares", user?.id],
    enabled: !!user,
    queryFn: async () => (await (getMySchoolSharesFn as any)({ data: {} })),
  });
  const dashboardQuery = useQuery({
    queryKey: ["school-dashboard", workspaceId, user?.id],
    enabled: !!user && !!workspaceId,
    queryFn: async () => (await (getSchoolDashboardFn as any)({ data: { workspaceId } })),
  });

  const run = async (key: string, fn: () => Promise<any>) => {
    setBusy(key); setError(""); setNotice("");
    try { return await fn(); }
    catch (e) { setError(e instanceof Error ? e.message : "Request failed"); }
    finally { setBusy(""); }
  };

  const createInvite = async () => {
    // Educators issue invitations for their workspace; the student's Pro entitlement
    // is checked separately when the student claims the invitation.
    const result = await run("invite", () => (createSchoolStudentInviteFn as any)({ data: { workspaceId } }));
    if (result?.code) setNewInvite(result.code);
  };
  const claimInvite = async () => {
    if (!isPro) { openUpgrade(copy.locked); return; }
    if (!scopes.length) { setError(copy.scopes); return; }
    const result = await run("claim", () => (claimSchoolStudentInviteFn as any)({ data: { code: inviteCode.trim().toUpperCase(), scopes } }));
    if (result?.share) {
      setInviteCode("");
      setNotice(lang === "ru" ? "Разрешение сохранено. Ты можешь отозвать его ниже." : lang === "kk" ? "Рұқсат сақталды. Оны төменде қайтарып алуға болады." : "Permission saved. You can revoke it below.");
      await sharesQuery.refetch();
    }
  };
  const revoke = async (id: string, wsId: string) => {
    const result = await run("revoke", () => (revokeSchoolShareFn as any)({ data: { workspaceId: wsId } }));
    if (result?.success) { setNotice(lang === "ru" ? "Доступ отозван." : lang === "kk" ? "Қолжетімділік қайтарылды." : "Access revoked."); await sharesQuery.refetch(); }
  };

  const workspaces = workspacesQuery.data?.workspaces ?? [];
  const shares = sharesQuery.data?.shares ?? [];
  const isEducator = workspaces.length > 0;

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-0">
      <Navbar />
      <main className="mx-auto max-w-6xl px-5 py-8 md:px-6 md:py-10">
        <header className="mb-8">
          <div className="text-xs font-semibold uppercase tracking-widest text-navy/50">MyPath</div>
          <h1 className="mt-1 font-display text-3xl text-navy md:text-5xl">{copy.title}</h1>
          <p className="mt-3 max-w-3xl text-sm text-navy/60">{copy.sub}</p>
          <p className="mt-2 text-xs text-navy/50">{copy.note}</p>
        </header>

        {isEducator ? (
          <section className="rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
            <h2 className="font-display text-xl text-navy">{copy.educator}</h2>
            <label className="mt-4 block text-xs font-semibold text-navy/60">{copy.workspaces}</label>
            <select value={workspaceId} onChange={(e) => { setWorkspaceId(e.target.value); setNewInvite(""); }} className="mt-1 min-h-[44px] w-full rounded-xl border border-navy/15 bg-white px-3 text-sm md:max-w-lg">
              <option value="">{copy.choose}</option>
              {workspaces.map((workspace: any) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}
            </select>
            <button disabled={!workspaceId || !!busy} onClick={createInvite} className="mt-3 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-ivory disabled:opacity-50">{busy === "invite" ? copy.working : copy.invite}</button>
            {newInvite && <div className="mt-4 rounded-2xl bg-ivory p-4"><div className="text-xs text-navy/50">{copy.code} · 30 days</div><div className="mt-1 break-all font-mono text-sm text-navy">{newInvite}</div><button onClick={() => void navigator.clipboard?.writeText(newInvite)} className="mt-2 text-xs font-semibold underline">{copy.copy}</button></div>}
            {workspaceId && <div className="mt-6">
              <h3 className="font-semibold text-navy">{copy.dashboard}</h3>
              {dashboardQuery.isLoading ? <p className="mt-2 text-sm text-navy/50">{copy.working}</p> :
                dashboardQuery.data?.students?.length ? <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {dashboardQuery.data.students.map((student: any, i: number) => <div key={i} className="rounded-2xl border border-navy/10 p-4">
                    <div className="text-sm font-semibold text-navy">{lang === "ru" ? "Ученик" : lang === "kk" ? "Оқушы" : "Student"} #{i + 1}</div>
                    {student.readiness && <p className="mt-2 text-xs text-navy/70">{copy.readiness}: {student.readiness.score}/100</p>}
                    {student.portfolioItemCount !== undefined && <p className="mt-1 text-xs text-navy/70">{copy.portfolio}: {student.portfolioItemCount}</p>}
                    {student.applicationCount !== undefined && <p className="mt-1 text-xs text-navy/70">{copy.applications}: {student.applicationCount}</p>}
                    <p className="mt-2 text-[11px] text-navy/45">{copy.expiry}: {new Date(student.expiresAt).toLocaleDateString(lang)}</p>
                  </div>)}
                </div> : <p className="mt-2 text-sm text-navy/50">{copy.noStudents}</p>}
            </div>}
          </section>
        ) : (
          <section className="rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
            <h2 className="font-display text-xl text-navy">{copy.student}</h2>
            {!isPro && <div className="mt-3 rounded-xl bg-ivory p-3 text-sm text-navy/70">{copy.locked}<button onClick={() => openUpgrade(copy.title)} className="ml-2 font-semibold underline">{copy.upgrade}</button></div>}
            <label className="mt-4 block text-xs font-semibold text-navy/60">{copy.code}</label>
            <input value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} placeholder="MP-SCHOOL-…" className="mt-1 min-h-[44px] w-full rounded-xl border border-navy/15 px-3 font-mono text-sm md:max-w-lg" />
            <h3 className="mt-4 text-sm font-semibold text-navy">{copy.scopes}</h3>
            {[
              ["readiness_summary", copy.readinessScope],
              ["portfolio_summary", copy.portfolioScope],
              ["application_summary", copy.applicationsScope],
            ].map(([key, label]) => <label key={key} className="mt-2 flex items-center gap-2 text-sm text-navy/75">
              <input type="checkbox" checked={scopes.includes(key)} onChange={(e) => setScopes((old) => e.target.checked ? [...old, key] : old.filter((v) => v !== key))} />
              {label}
            </label>)}
            <button disabled={!inviteCode.trim() || !!busy || !isPro} onClick={claimInvite} className="mt-4 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-ivory disabled:opacity-50">{busy === "claim" ? copy.working : copy.redeem}</button>
            <div className="mt-6">
              <h3 className="font-semibold text-navy">{copy.current}</h3>
              {shares.length ? shares.map((share: any) => <div key={share.id} className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/10 p-3">
                <div><div className="text-sm font-semibold text-navy">{share.workspace?.name || "School workspace"}</div><div className="text-xs text-navy/50">{share.status === "approved" && new Date(share.expires_at).getTime() > Date.now() ? copy.active : copy.expired} · {copy.expiry}: {new Date(share.expires_at).toLocaleDateString(lang)}</div></div>
                {share.status === "approved" && <button disabled={!!busy} onClick={() => revoke(share.id, share.workspace_id)} className="rounded-lg border border-destructive/25 px-3 py-2 text-xs font-semibold text-destructive">{copy.revoke}</button>}
              </div>) : <p className="mt-2 text-sm text-navy/50">{copy.noShares}</p>}
            </div>
          </section>
        )}

        {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-xl bg-sage p-3 text-sm text-navy">{notice}</p>}
      </main>
      <Footer />
    </div>
  );
}
