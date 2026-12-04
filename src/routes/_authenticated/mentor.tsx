import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useSession, useProfile, useChat } from "@/lib/supabase-hooks";
import { useI18n } from "@/lib/i18n";
import { usePro } from "@/lib/pro";
import { ProBadge } from "@/components/ProBadge";
import { mentorChatFn } from "@/lib/server-functions";

export const Route = createFileRoute("/_authenticated/mentor")({ component: MentorPage });

function MentorPage() {
  const qc = useQueryClient();
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const { data: chat } = useChat(user);
  const { dict, lang } = useI18n();
  const { isPro, openUpgrade } = usePro();
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"general" | "career" | "academic" | "applications" | "startup" | "research" | "portfolio">("general");
  const [thinking, setThinking] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat?.length, thinking]);

  const firstName = (profile?.name ?? dict.mentor.fallbackName).split(" ")[0];

  const send = async (text: string, selectedMode = mode) => {
    if (!text.trim() || thinking) return;

    // Specialist modes are checked again on the server; this is only a UI affordance.
    if (!isPro && selectedMode !== "general") {
      openUpgrade(dict.pro.lockedFeatureAdvancedMentor);
      return;
    }

    const userMessage = text.trim();
    setInput("");
    setSendError(null);
    setThinking(true);

    try {
      await (mentorChatFn as any)({
        data: {
          message: userMessage,
          lang,
          mode: selectedMode,
        },
      });
      // Invalidate chat query to fetch the newly appended message & assistant response
      await qc.invalidateQueries({ queryKey: ["chat", user?.id] });
    } catch (err) {
      console.error("Mentor call failed:", err);
      setSendError(dict.mentor.sendError);
    } finally {
      setThinking(false);
    }
  };

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-6 md:px-6 md:py-10">
        <div className="relative overflow-hidden rounded-[1.75rem] border border-navy/10 bg-gradient-to-br from-navy via-[#1a2e5c] to-[#22417a] p-6 text-ivory md:rounded-[2rem] md:p-8">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lavender/30 blur-3xl" />
          <div className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-gold/20 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <div className="flex h-14 w-14 flex-none items-center justify-center rounded-2xl bg-gradient-to-br from-lavender to-gold text-2xl">
              ✦
            </div>
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-widest text-ivory/60">
                {dict.mentor.kicker}
              </div>
              <h1 className="mt-1 font-display text-2xl leading-tight md:text-4xl">
                {dict.mentor.heroTitle}
              </h1>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-navy/10 bg-white">
          <div className="max-h-[55vh] min-h-[42vh] overflow-y-auto p-4 md:p-6">
            {(chat?.length ?? 0) === 0 && (
              <div className="mx-auto max-w-lg py-8 text-center md:py-10">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-ivory">
                  ✦
                </div>
                <p className="mt-4 font-display text-2xl text-balance">
                  {dict.mentor.greeting.replace("{name}", firstName)}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {dict.mentor.prompts.map((p) => (
                    <button
                      key={p}
                      onClick={() => send(p)}
                      className="min-h-[40px] rounded-full border border-navy/15 bg-ivory px-4 py-2 text-sm hover:border-navy/40"
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-navy/50">
                    <span>{dict.mentor.promptsTitle}</span>
                    <ProBadge />
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {dict.pro.mentorProPrompts.map((p) => (
                      <button
                        key={p}
                        onClick={() => {
                          if (!isPro) openUpgrade(p);
                          else send(p);
                        }}
                        className="group inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-lavender/60 bg-gradient-to-r from-lavender/25 to-gold/20 px-4 py-2 text-sm text-navy hover:border-navy/40"
                      >
                        {!isPro && <span className="text-navy/60">🔒</span>}
                        <span>{p}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {(chat ?? []).map((m) => (
              <div
                key={m.id}
                className={`mb-4 flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm md:px-5 ${m.role === "user" ? "bg-navy text-ivory" : "bg-ivory text-navy"}`}
                >
                  {m.content.split("\n").map((line, i) => (
                    <p key={i} className={i > 0 ? "mt-2" : ""}>
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="mb-4 flex justify-start">
                <div className="rounded-3xl bg-ivory px-5 py-3 text-sm">
                  <span className="inline-flex gap-1">
                    <span
                      className="h-2 w-2 animate-bounce rounded-full bg-navy/40"
                      style={{ animationDelay: "0ms" }}
                    />
                    <span
                      className="h-2 w-2 animate-bounce rounded-full bg-navy/40"
                      style={{ animationDelay: "150ms" }}
                    />
                    <span
                      className="h-2 w-2 animate-bounce rounded-full bg-navy/40"
                      style={{ animationDelay: "300ms" }}
                    />
                  </span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
          {sendError && (
            <p role="alert" className="border-t border-red-100 bg-red-50 px-5 py-3 text-sm text-red-800">
              {sendError}
            </p>
          )}
          <div className="border-t border-navy/10 px-4 py-3">
            <label htmlFor="mentor-mode" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/50">
              {lang === "ru" ? "Режим ментора" : lang === "kk" ? "Тәлімгер режимі" : "Mentor mode"}
            </label>
            <select
              id="mentor-mode"
              value={mode}
              onChange={(e) => {
                const next = e.target.value as typeof mode;
                if (next !== "general" && !isPro) {
                  openUpgrade(dict.pro.lockedFeatureAdvancedMentor);
                  setMode("general");
                } else setMode(next);
              }}
              className="min-h-[42px] w-full rounded-xl border border-navy/15 bg-white px-3 text-sm text-navy outline-none focus:border-navy md:max-w-sm"
            >
              <option value="general">{lang === "ru" ? "Общий ментор" : lang === "kk" ? "Жалпы тәлімгер" : "General mentor"}</option>
              <option value="career">{lang === "ru" ? "Карьера" : lang === "kk" ? "Мансап" : "Career"}</option>
              <option value="academic">{lang === "ru" ? "Академический рост" : lang === "kk" ? "Академиялық даму" : "Academic growth"}</option>
              <option value="applications">{lang === "ru" ? "Заявки и поступление" : lang === "kk" ? "Өтінімдер" : "Applications"}</option>
              <option value="startup">{lang === "ru" ? "Стартапы" : lang === "kk" ? "Стартаптар" : "Startups"}</option>
              <option value="research">{lang === "ru" ? "Исследования" : lang === "kk" ? "Зерттеу" : "Research"}</option>
              <option value="portfolio">{lang === "ru" ? "Портфолио" : lang === "kk" ? "Портфолио" : "Portfolio"}</option>
            </select>
            {!isPro && <p className="mt-1 text-xs text-navy/50">{lang === "ru" ? "Специализированные режимы доступны в Pro." : lang === "kk" ? "Арнайы режимдер Pro нұсқасында қолжетімді." : "Specialist modes are included in Pro."}</p>}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2 border-t border-navy/10 p-3 md:p-4"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={dict.mentor.placeholder}
              disabled={thinking}
              className="min-h-[48px] flex-1 rounded-full border border-navy/15 bg-white px-5 py-3 text-sm outline-none focus:border-navy disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={thinking || !input.trim()}
              className="min-h-[48px] rounded-full bg-navy px-5 py-3 text-sm font-semibold text-ivory md:px-6 disabled:opacity-50"
            >
              {dict.mentor.send}
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}

