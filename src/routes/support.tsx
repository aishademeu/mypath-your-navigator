import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useI18n } from "@/lib/i18n";
import { submitReportFn } from "@/lib/server-functions";

export const Route = createFileRoute("/support" as any)({ component: SupportPage });

function SupportPage() {
  const { lang } = useI18n();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const copy = {
    en: { title: "Support", sub: "Send a message to the MyPath support queue. Do not include passwords, payment card details, or sensitive personal information.", placeholder: "Describe the issue or question…", send: "Send request", sending: "Sending…", success: "Your request was submitted.", fail: "The request could not be submitted. Please try again.", login: "Sign in to contact support." },
    ru: { title: "Поддержка", sub: "Отправь сообщение в очередь поддержки MyPath. Не указывай пароли, данные банковской карты и чувствительную личную информацию.", placeholder: "Опиши проблему или вопрос…", send: "Отправить обращение", sending: "Отправка…", success: "Обращение отправлено.", fail: "Не удалось отправить обращение. Попробуй ещё раз.", login: "Войди в аккаунт, чтобы обратиться в поддержку." },
    kk: { title: "Қолдау қызметі", sub: "MyPath қолдау кезегіне хабарлама жібер. Құпиясөз, банк картасы деректері немесе сезімтал жеке ақпаратты жазба.", placeholder: "Мәселені немесе сұрақты сипатта…", send: "Сұрау жіберу", sending: "Жіберілуде…", success: "Сұрауың жіберілді.", fail: "Сұрауды жіберу мүмкін болмады. Қайталап көр.", login: "Қолдау қызметіне жазу үшін аккаунтқа кір." }
  }[lang];
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(""); setSent(false);
    try {
      await (submitReportFn as any)({ data: { targetType: "other", targetId: "support", message } });
      setSent(true); setMessage("");
    } catch { setError(copy.fail); }
    finally { setBusy(false); }
  };
  return <div className="min-h-screen bg-background"><Navbar /><main className="mx-auto max-w-3xl px-5 py-10"><h1 className="font-display text-3xl text-navy md:text-4xl">{copy.title}</h1><p className="mt-3 text-sm text-navy/60">{copy.sub}</p><form onSubmit={submit} className="mt-6 rounded-3xl border border-navy/10 bg-white p-5"><textarea value={message} onChange={(e) => setMessage(e.target.value)} minLength={5} maxLength={2000} required rows={6} placeholder={copy.placeholder} className="w-full rounded-xl border border-navy/15 p-4 text-sm" /><button disabled={busy || message.trim().length < 5} className="mt-3 rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-ivory disabled:opacity-50">{busy ? copy.sending : copy.send}</button>{error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}{sent && <p role="status" className="mt-3 text-sm text-growth">{copy.success}</p>}</form></main><Footer /></div>;
}
