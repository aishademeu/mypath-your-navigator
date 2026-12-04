import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  useSession,
  useProfile,
  usePortfolio,
  useAddPortfolioItem,
  useUpdatePortfolioItem,
  useDeletePortfolioItem,
  useEvidence,
} from "@/lib/supabase-hooks";
import { exportPortfolioPDF } from "@/lib/pdf-export";
import { Plus, X, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { createEvidenceUploadUrlFn, completeEvidenceUploadFn, getEvidenceSignedUrlFn } from "@/lib/server-functions";

export const Route = createFileRoute("/_authenticated/portfolio")({
  component: PortfolioPage,
  head: () => ({
    meta: [
      { title: "MyPath — Portfolio" },
      {
        name: "description",
        content:
          "Build and export your student portfolio. Add achievements, projects, research, leadership, volunteering, certificates, skills, and awards.",
      },
    ],
  }),
});

function PortfolioPage() {
  const { dict, lang } = useI18n();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const { data: accountProfile } = useProfile(user);
  const { data: profile } = usePortfolio(user);
  const { data: evidence = [] } = useEvidence(user);
  const add = useAddPortfolioItem(user?.id);
  const update = useUpdatePortfolioItem(user?.id);
  const del = useDeletePortfolioItem(user?.id);

  const [editing, setEditing] = useState<string | null>(null); // id of item being edited
  const [newSection, setNewSection] = useState<string>("projects");
  const [newItem, setNewItem] = useState({
    title: "",
    organization: "",
    date: "",
    description: "",
    link: "",
  });
  const [exporting, setExporting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [uploadingItemId, setUploadingItemId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const items = (profile ?? []).filter((i) => i.section !== "about" && i.section !== "story");
  const sections = Object.entries(
    items.reduce(
      (acc, cur) => {
        (acc[cur.section] = acc[cur.section] || []).push(cur);
        return acc;
      },
      {} as Record<string, typeof items>,
    ),
  ).sort((a, b) => a[0].localeCompare(b[0]));

  const handleExport = async () => {
    setExporting(true);
    try {
      const profileData = {
        name: accountProfile?.name ?? user?.email?.split("@")[0] ?? "Student",
        grade: accountProfile?.grade ?? null,
        country: accountProfile?.country ?? null,
        school: accountProfile?.school ?? null,
        city: accountProfile?.city ?? null,
        mini_bio: accountProfile?.mini_bio ?? null,
      };
      exportPortfolioPDF(profileData, profile ?? []);
    } finally {
      setExporting(false);
    }
  };

  const startAdd = (section: string) => {
    setNewSection(section);
    setNewItem({ title: "", organization: "", date: "", description: "", link: "" });
    setEditing("new");
  };

  const startEdit = (itemId: string, item: any) => {
    setEditing(itemId);
    setNewItem({
      title: item.title ?? "",
      organization: item.organization ?? "",
      date: item.date ?? "",
      description: item.description ?? "",
      link: item.link ?? "",
    });
    setNewSection(item.section);
  };

  const handleEvidenceUpload = async (itemId: string, file?: File) => {
    if (!file) return;
    setUploadError(null);
    setUploadNotice(null);
    const allowedTypes = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setUploadError(lang === "ru" ? "Разрешены только PDF, PNG, JPG и WebP." : lang === "kk" ? "Тек PDF, PNG, JPG және WebP файлдарына рұқсат." : "Only PDF, PNG, JPG, and WebP files are allowed.");
      return;
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setUploadError(lang === "ru" ? "Размер файла должен быть до 10 МБ." : lang === "kk" ? "Файл өлшемі 10 МБ-тан аспауы керек." : "File must be 10 MB or smaller.");
      return;
    }
    setUploadingItemId(itemId);
    try {
      const prepared = await createEvidenceUploadUrlFn({ data: { itemId, mimeType: file.type } });
      const { error: uploadError } = await supabase.storage
        .from("evidence")
        .uploadToSignedUrl(prepared.storagePath, prepared.token, file, {
          contentType: file.type,
          upsert: false,
        });
      if (uploadError) throw uploadError;
      await completeEvidenceUploadFn({
        data: {
          itemId,
          storagePath: prepared.storagePath,
          title: file.name.slice(0, 120) || "Evidence file",
          mimeType: file.type,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["portfolio-evidence", user?.id] });
      setUploadNotice(lang === "ru" ? "Документ загружен. Он приватный и не появится в публичном портфолио." : lang === "kk" ? "Құжат жүктелді. Ол жеке сақталады және ашық портфолиода көрсетілмейді." : "File uploaded. It is private and will not appear in your public portfolio.");
    } catch {
      setUploadError(
        lang === "ru"
          ? "Не удалось загрузить файл. Проверь подключение и попробуй ещё раз."
          : lang === "kk"
            ? "Файлды жүктеу сәтсіз аяқталды. Байланысты тексеріп, қайта көр."
            : "Upload failed. Check your connection and try again.",
      );
    } finally {
      setUploadingItemId(null);
    }
  };

  const openEvidence = async (storagePath: string) => {
    // Open the tab during the click event; browsers may block a new tab opened
    // only after the signed-URL request resolves.
    const previewWindow = window.open("about:blank", "_blank");
    if (!previewWindow) {
      setUploadError(
        lang === "ru"
          ? "Браузер заблокировал новую вкладку. Разреши всплывающие окна для MyPath и повтори попытку."
          : lang === "kk"
            ? "Браузер жаңа қойындыны бұғаттады. MyPath үшін қалқымалы терезелерге рұқсат беріп, қайта көр."
            : "Your browser blocked the new tab. Allow pop-ups for MyPath and try again.",
      );
      return;
    }
    previewWindow.opener = null;

    try {
      const result = await getEvidenceSignedUrlFn({ data: { storagePath, expiresInSeconds: 300 } });
      if (!result.signedUrl) throw new Error("Unable to open this file");
      previewWindow.location.replace(result.signedUrl);
    } catch {
      previewWindow.close();
      setUploadError(
        lang === "ru"
          ? "Не удалось открыть документ. Попробуй ещё раз."
          : lang === "kk"
            ? "Құжатты ашу мүмкін болмады. Қайталап көр."
            : "Could not open this file. Please try again.",
      );
    }
  };

  const saveItem = async () => {
    setSaveError(null);
    const title = newItem.title.trim();
    if (!title) {
      setSaveError(dict.portfolio.titleRequired);
      return;
    }

    let link = newItem.link.trim();
    if (link) {
      try {
        const candidate = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(link) ? link : `https://${link}`);
        if (candidate.protocol !== "https:" && candidate.protocol !== "http:") {
          throw new Error("Unsupported URL protocol");
        }
        link = candidate.toString();
      } catch {
        setSaveError(dict.portfolio.invalidLink);
        return;
      }
    }

    try {
      const payload = { ...newItem, title, link };
      if (editing === "new") {
        await add.mutateAsync({ ...payload, section: newSection });
      } else if (editing) {
        await update.mutateAsync({ id: editing, ...payload, section: newSection });
      }
      setEditing(null);
    } catch {
      setSaveError(dict.portfolio.saveError);
    }
  };

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-8 md:px-6 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-navy/50">
              {dict.portfolio.kicker}
            </div>
            <h1 className="mt-1 font-display text-3xl md:text-4xl">{dict.portfolio.title}</h1>
            <p className="mt-1.5 text-sm text-navy/60">
              {dict.portfolio.sub}
            </p>
          </div>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-clay-deep px-5 py-2.5 text-sm font-semibold text-ivory hover:opacity-90 disabled:opacity-60"
          >
            {exporting ? dict.portfolio.exportingPDF : dict.portfolio.exportPDF}
          </button>
        </div>

        {(uploadError || uploadNotice) && (
          <div className={`mt-5 rounded-xl border px-4 py-3 text-sm ${uploadError ? "border-destructive/30 bg-destructive/5 text-destructive" : "border-emerald-700/20 bg-emerald-50 text-emerald-800"}`} role="status">
            {uploadError || uploadNotice}
          </div>
        )}

        {/* Sections grid */}
        <div className="mt-8 space-y-8">
          {sections.length === 0 && (
            <div className="rounded-2xl border border-dashed border-navy/15 bg-white/70 p-10 text-center">
              <p className="text-sm text-navy/60">{dict.portfolio.emptyPortfolio}</p>
              <button onClick={() => startAdd("projects")} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-ivory">
                <Plus className="h-4 w-4" /> {dict.portfolio.addItem.replace("+ ", "")}
              </button>
            </div>
          )}
          {sections.map(([sectionKey, itemsInSection]) => (
            <section key={sectionKey} className="rounded-2xl border border-navy/10 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl">{dict.portfolio.sections[sectionKey as keyof typeof dict.portfolio.sections]?.label ?? sectionKey}</h2>
                <button
                  onClick={() => startAdd(sectionKey)}
                  className="inline-flex items-center gap-1 rounded-full bg-navy/5 px-2.5 py-1 text-xs font-medium text-navy hover:bg-navy/10"
                >
                  <Plus className="h-3 w-3" /> {dict.portfolio.addItem.replace("+ ", "")}
                </button>
              </div>
              {itemsInSection.length === 0 ? (
                <p className="mt-4 text-sm text-navy/50">{dict.portfolio.emptySection}</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {itemsInSection.map((it) => {
                    const safeLink = safeExternalLink(it.link);
                    return (
                    <li
                      key={it.id}
                      className="flex items-start justify-between gap-4 rounded-xl border border-navy/8 bg-ivory/30 p-3"
                    >
                      <div className="flex-1">
                        <div className="font-semibold text-navy">{it.title}</div>
                        {it.organization && (
                          <div className="text-xs text-navy/60">{it.organization}</div>
                        )}
                        {it.date && <div className="mt-1 text-xs text-navy/50">{it.date}</div>}
                        {it.description && (
                          <p className="mt-1 text-xs text-navy/70 whitespace-pre-line">
                            {it.description}
                          </p>
                        )}
                        {safeLink && (
                          <a
                            href={safeLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-block text-xs underline text-navy/70 hover:text-navy"
                          >
                            {dict.common.view} ↗
                          </a>
                        )}
                        <div className="mt-3 space-y-2">
                          {evidence.filter((entry) => entry.item_id === it.id).map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => openEvidence(entry.storage_path_or_url)}
                              className="block text-xs text-navy/70 underline hover:text-navy"
                            >
                              {entry.title} · {lang === "ru" ? "Приватный файл" : lang === "kk" ? "Жеке файл" : "Private file"} ↗
                            </button>
                          ))}
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-navy/15 px-2.5 py-1.5 text-xs font-medium text-navy/75 hover:bg-navy/5">
                            <Plus className="h-3 w-3" />
                            {uploadingItemId === it.id
                              ? (lang === "ru" ? "Загрузка…" : lang === "kk" ? "Жүктелуде…" : "Uploading…")
                              : (lang === "ru" ? "Прикрепить доказательство" : lang === "kk" ? "Дәлел файлын тіркеу" : "Attach evidence")}
                            <input
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                              disabled={uploadingItemId !== null}
                              className="sr-only"
                              onChange={(event) => {
                                const selected = event.currentTarget.files?.[0];
                                void handleEvidenceUpload(it.id, selected);
                                event.currentTarget.value = "";
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          onClick={() => startEdit(it.id, it)}
                          className="p-1 text-navy/60 hover:text-navy"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => del.mutate(it.id)}
                          className="p-1 text-destructive/70 hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Modal for add/edit */}
        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-lg">
              <h3 className="font-display text-xl">
                {editing === "new" ? dict.common.add : dict.common.edit} {dict.portfolio.sections[newSection as keyof typeof dict.portfolio.sections]?.label ?? newSection}
              </h3>
              <div className="mt-4 space-y-3">
                <input
                  required
                  maxLength={120}
                  placeholder={dict.portfolio.dialogTitle}
                  value={newItem.title}
                  onChange={(e) => setNewItem((p) => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 text-sm"
                />
                <input
                  placeholder={dict.portfolio.dialogOrg}
                  value={newItem.organization}
                  onChange={(e) => setNewItem((p) => ({ ...p, organization: e.target.value }))}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 text-sm"
                />
                <input
                  placeholder={dict.portfolio.dialogDate}
                  value={newItem.date}
                  onChange={(e) => setNewItem((p) => ({ ...p, date: e.target.value }))}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 text-sm"
                />
                <textarea
                  placeholder={dict.portfolio.dialogDescription}
                  rows={3}
                  value={newItem.description}
                  onChange={(e) => setNewItem((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 text-sm"
                />
                <input
                  placeholder={dict.portfolio.dialogLink}
                  value={newItem.link}
                  onChange={(e) => setNewItem((p) => ({ ...p, link: e.target.value }))}
                  className="w-full rounded-xl border border-navy/15 px-3 py-2 text-sm"
                />
              </div>
              {saveError && <p role="alert" className="mt-3 text-sm text-destructive">{saveError}</p>}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-navy/15 px-4 py-2 text-sm font-medium hover:bg-navy/5"
                >
                  {dict.common.cancel}
                </button>
                <button
                  onClick={saveItem}
                  disabled={!newItem.title.trim() || add.isPending || update.isPending}
                  className="rounded-xl bg-clay-deep px-4 py-2 text-sm font-semibold text-ivory hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {dict.common.save}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}


function safeExternalLink(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
