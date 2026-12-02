import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  useSession,
  useProfile,
  usePortfolio,
  useAddPortfolioItem,
  useUpdatePortfolioItem,
  useDeletePortfolioItem,
} from "@/lib/supabase-hooks";
import { exportPortfolioPDF } from "@/lib/pdf-export";
import { Plus, X, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";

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
  const { dict } = useI18n();
  const { user } = useSession();
  const { data: accountProfile } = useProfile(user);
  const { data: profile } = usePortfolio(user);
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
