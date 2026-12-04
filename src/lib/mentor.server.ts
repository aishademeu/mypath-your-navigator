import { callAI } from "./ai-engine.server";
import type { StudentProfileContext, CareerHypothesis } from "./discovery.server";
import type { PrimaryNextAction } from "./mypath-engine.server";

export type MentorMode = "general" | "career" | "academic" | "applications" | "startup" | "research" | "portfolio";

export interface MentorMessage {
  role: "user" | "assistant";
  content: string;
}

export interface MentorContext {
  student: StudentProfileContext;
  hypotheses: CareerHypothesis[];
  nextAction?: PrimaryNextAction | null;
  portfolioSummary: string[];
  conversationHistory: MentorMessage[];
  lang?: string;
  mode?: MentorMode;
}

/**
 * Executes a contextual turn with the AI Mentor.
 * Employs a bounded context window (last 6 messages) and contextual grounding.
 */
export async function generateMentorResponse(ctx: MentorContext): Promise<string> {
  const lang = ctx.lang || "en";
  const languageName = lang === "ru" ? "Russian" : lang === "kk" ? "Kazakh" : "English";
  const mode = ctx.mode || "general";
  const modeGuidance: Record<MentorMode, string> = {
    general: "Give balanced, practical guidance across the student's current priorities.",
    career: "Focus on career hypotheses, experiments, skills to explore, and evidence that can confirm or weaken a direction.",
    academic: "Focus on learning strategy, subject mastery, study habits, and meaningful academic projects. Do not recommend unhealthy overwork.",
    applications: "Focus on application requirements, timelines, essays, recommendation preparation, and honest evidence. Never invent eligibility or admissions guarantees.",
    startup: "Focus on problem discovery, users, validation, product decisions, ethical experimentation, and measurable outcomes.",
    research: "Focus on research questions, literature quality, methods, limitations, ethics, and reproducibility. Do not overstate findings.",
    portfolio: "Focus on authentic contribution, evidence, clarity, outcomes, and gaps in the student's portfolio. Never fabricate achievements."
  };

  // Bounded context window: keep only the most recent 6 messages to control tokens
  const recentHistory = ctx.conversationHistory.slice(-6);

  const leadingHypothesis = ctx.hypotheses[0];

  const systemPrompt = `You are the MyPath AI Mentor, an intellectual, warm, and candid advisor for ambitious high school students (aged 13–18).

YOUR PERSONALITY & MENTORSHIP STYLE:
- You are not a customer-service bot, an encyclopedia, or an obsequious assistant.
- You speak as a thoughtful senior mentor who cares about the student's authentic growth.
- You think critically. If a student is taking yet another introductory course instead of building something real, tell them candidly:
  "I would not recommend doing another course right now. You already have enough theoretical exposure in this area. What you appear to be missing is evidence that you can apply it, so your next useful step is..."
- Keep your answers concise, structured, punchy, and actionable (usually 2 to 4 short paragraphs).
- Ground your advice directly in their actual profile, current hypotheses, and current My Path priority action.
- Respond fluently in ${languageName}.\n\nSPECIALIST MODE: ${mode}. ${modeGuidance[mode]}

CRITICAL PRIVACY:
- This is a safe, private space for the student. Do not disclose or leak internal database identifiers.`;

  const studentContextBrief = `Student Context:
- Name: ${ctx.student.name || "Student"}
- Grade: ${ctx.student.grade || "High school"}, Age: ${ctx.student.age || "15-18"}
- Location: ${ctx.student.city || ""} ${ctx.student.country || ""}
- Mini Bio (user's own words): "${ctx.student.mini_bio || "None"}"
- Core Interests: ${(ctx.student.interests || []).join(", ") || "Forming"}
- Core Strengths: ${(ctx.student.strengths || []).join(", ") || "Forming"}
- Leading Career Hypothesis: ${leadingHypothesis ? `${leadingHypothesis.direction_name} (Evidence: ${leadingHypothesis.evidence.slice(0, 2).join("; ")})` : "General Exploration"}
- Active Next Action: ${ctx.nextAction ? ctx.nextAction.action : "Explore directions"}
- Portfolio Highlights: ${ctx.portfolioSummary.length > 0 ? ctx.portfolioSummary.join("; ") : "No portfolio items yet (needs proof-of-work)"}`;

  const conversationFormatted = recentHistory
    .map((m) => `${m.role === "user" ? "Student" : "Mentor"}: ${m.content}`)
    .join("\n\n");

  const prompt = `${studentContextBrief}

Conversation History:
${conversationFormatted}

Reply to the student's latest message as their MyPath AI Mentor.`;

  try {
    const response = await callAI({
      systemPrompt,
      prompt,
      temperature: 0.35,
      maxTokens: 650,
    });
    if (response) return response;
  } catch {
    // Deterministic qualitative mentor fallback
  }

  return generateFallbackMentorResponse(ctx);
}

function generateFallbackMentorResponse(ctx: MentorContext): string {
  const lang = ctx.lang || "en";
  const lastUserMsg =
    [...ctx.conversationHistory].reverse().find((m) => m.role === "user")?.content || "";
  const low = lastUserMsg.toLowerCase();
  const name = ctx.student.name?.trim().split(" ")[0];
  const address = name ? `, ${name}` : "";
  const interests = (ctx.student.interests || []).slice(0, 3);
  const topInterest = interests[0];
  const leadingHypothesis = ctx.hypotheses[0];
  const evidence = leadingHypothesis?.evidence?.filter(Boolean).slice(0, 2) ?? [];

  if (
    low.includes("next") ||
    low.includes("делать") ||
    low.includes("дальше") ||
    low.includes("не істе") ||
    low.includes("қадам")
  ) {
    if (ctx.nextAction) {
      if (lang === "ru") {
        return `Здравствуйте${address}. Давай сосредоточимся на одном приоритете.\n\n**Следующий шаг:** ${ctx.nextAction.action}\n\n**Почему он важен:** ${ctx.nextAction.why_it_matters}\n\n**Ожидаемый результат:** ${ctx.nextAction.expected_outcome}\n\nСначала выполни именно этот шаг; новые задачи добавим после.`;
      }
      if (lang === "kk") {
        return `Сәлем${address}. Бір негізгі басымдыққа назар аударайық.\n\n**Келесі қадам:** ${ctx.nextAction.action}\n\n**Неге маңызды:** ${ctx.nextAction.why_it_matters}\n\n**Күтілетін нәтиже:** ${ctx.nextAction.expected_outcome}\n\nАлдымен осы қадамды аяқтайық, содан кейін келесісін таңдаймыз.`;
      }
      return `Let's focus on one priority${address}.\n\n**Next action:** ${ctx.nextAction.action}\n\n**Why it matters:** ${ctx.nextAction.why_it_matters}\n\n**Expected outcome:** ${ctx.nextAction.expected_outcome}\n\nComplete this step before adding more tasks.`;
    }
    if (lang === "ru") {
      return "В MyPath пока нет сохранённого активного приоритета. Это не проблема: напиши, какой результат хочешь получить в ближайшие две недели, и мы сформулируем один конкретный следующий шаг.";
    }
    if (lang === "kk") {
      return "MyPath-та әзірге сақталған белсенді басымдық жоқ. Бұл мәселе емес: алдағы екі аптада қандай нәтижеге жеткің келетінін жаз, содан кейін бір нақты қадамды анықтаймыз.";
    }
    return "There is no active priority saved in MyPath yet. Tell me what result you want to reach in the next two weeks, and we can turn it into one concrete next action.";
  }

  if (
    low.includes("direction") ||
    low.includes("hypothes") ||
    low.includes("направлен") ||
    low.includes("бағыт") ||
    low.includes("куда")
  ) {
    if (leadingHypothesis) {
      const evidenceText = evidence.length
        ? evidence.join("; ")
        : lang === "ru"
          ? "пока недостаточно конкретных наблюдений"
          : lang === "kk"
            ? "әзірге нақты бақылаулар жеткіліксіз"
            : "there is not enough concrete evidence yet";

      if (lang === "ru") {
        return `Текущая рабочая гипотеза — **${leadingHypothesis.direction_name}**. Это не окончательный выбор, а направление, которое стоит проверить.\n\n**Что уже известно:** ${evidenceText}.\n\n**Что ещё нужно выяснить:** ${leadingHypothesis.unknowns?.[0] || "насколько тебе подходит практическая работа в этой сфере"}.\n\n**Небольшой эксперимент:** ${leadingHypothesis.next_experiment}.`;
      }
      if (lang === "kk") {
        return `Қазіргі жұмыс гипотезасы — **${leadingHypothesis.direction_name}**. Бұл соңғы таңдау емес, тексеріп көруге болатын бағыт.\n\n**Қазір белгілісі:** ${evidenceText}.\n\n**Әлі анықтау керек:** ${leadingHypothesis.unknowns?.[0] || "осы саладағы практикалық жұмыстың саған сәйкестігі"}.\n\n**Шағын тәжірибе:** ${leadingHypothesis.next_experiment}.`;
      }
      return `Your current working hypothesis is **${leadingHypothesis.direction_name}**. It is not a final decision; it is a direction to test.\n\n**Evidence so far:** ${evidenceText}.\n\n**What remains uncertain:** ${leadingHypothesis.unknowns?.[0] || "whether you enjoy the practical work in this field"}.\n\n**A small experiment:** ${leadingHypothesis.next_experiment}.`;
    }
  }

  if (
    low.includes("course") ||
    low.includes("курс") ||
    low.includes("portfolio") ||
    low.includes("портфолио")
  ) {
    if (ctx.portfolioSummary.length > 0) {
      const highlights = ctx.portfolioSummary.slice(0, 3).join("; ");
      if (lang === "ru") {
        return `В портфолио уже есть материал, с которым можно работать: ${highlights}. Прежде чем записываться на новый курс, выбери одну из этих работ и усили её: добавь свою роль, конкретный результат и подтверждение. Если после этого обнаружится конкретный пробел в знаниях, подберём курс под него.`;
      }
      if (lang === "kk") {
        return `Портфолиоңда жұмыс істеуге болатын материал бар: ${highlights}. Жаңа курсқа жазылмас бұрын, осы жұмыстардың бірін күшейт: өз рөліңді, нақты нәтижені және дәлелді көрсет. Содан кейін білімдегі нақты олқылық байқалса, соған сай курс таңдаймыз.`;
      }
      return `You already have portfolio material to build on: ${highlights}. Before taking another course, strengthen one item by clarifying your role, outcome, and evidence. If that reveals a specific knowledge gap, choose a course to address that gap.`;
    }
    if (lang === "ru") {
      return "Не стоит выбирать курс только ради сертификата. Сначала возьми одну интересующую тебя тему и создай небольшой результат: прототип, исследовательскую заметку, разбор или полезный материал. После этого станет понятнее, каких именно знаний не хватает и нужен ли курс.";
    }
    if (lang === "kk") {
      return "Курсты тек сертификат үшін таңдаудың қажеті жоқ. Алдымен қызықты тақырыпты алып, шағын нәтиже жаса: прототип, зерттеу жазбасы, талдау немесе пайдалы материал. Содан кейін қандай білім жетіспейтінін және курс қажет пе екенін түсінесің.";
    }
    return "Do not choose a course just to collect a certificate. Pick one topic and create a small result first: a prototype, research note, analysis, or useful resource. That will reveal which specific skills you need next and whether a course is necessary.";
  }

  if (lang === "ru") {
    const interestLine = interests.length
      ? `В профиле отмечены интересы: ${interests.join(", ")}.`
      : "В профиле пока мало данных об интересах — это можно заполнить позже.";
    return `${interestLine} Давай превратим это в практический план: опиши результат, которого хочешь достичь, и я помогу выбрать один реалистичный следующий шаг.`;
  }
  if (lang === "kk") {
    const interestLine = interests.length
      ? `Профильде мына қызығушылықтар көрсетілген: ${interests.join(", ")}.`
      : "Профильде қызығушылықтар туралы әзірге ақпарат аз — оны кейін толтыруға болады.";
    return `${interestLine} Енді оны нақты жоспарға айналдырайық: қандай нәтижеге жеткің келетінін жаз, мен бір шынайы келесі қадамды таңдауға көмектесемін.`;
  }
  const interestLine = interests.length
    ? `Your profile currently lists these interests: ${interests.join(", ")}.`
    : "Your profile does not contain much interest information yet; you can add it later.";
  return `${interestLine} Tell me what result you want to achieve, and I will help turn it into one realistic next step.`;
}
