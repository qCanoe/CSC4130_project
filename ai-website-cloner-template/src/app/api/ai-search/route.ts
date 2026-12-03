import { NextResponse } from "next/server";
import rawIndex from "@/lib/berkeleytime/catalog-index.json";
import rawDetails from "@/lib/berkeleytime/catalog-details.json";
import type {
  CatalogCourse,
  CatalogDataset,
  CourseDetailData,
} from "@/lib/berkeleytime/types";
import { TIME_OPTIONS } from "@/lib/berkeleytime/format-utils";
import {
  extractJsonObject,
  formatCourseDigestLine,
  sanitizeAiMatches,
  sanitizeSuggestedFilters,
  type AiSearchErrorCode,
  type AiSearchErrorResponse,
  type AiSearchRequest,
  type AiSearchResponse,
  type FilterValidationSets,
} from "@/lib/berkeleytime/ai-search";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CatalogIndexData = Omit<CatalogDataset, "details">;

const CATALOG_INDEX = rawIndex as CatalogIndexData;
const CATALOG_DETAILS = rawDetails as Record<string, CourseDetailData>;

const VALID_FILTERS: FilterValidationSets = {
  departments: new Set(CATALOG_INDEX.departments.map((d) => d.code.toUpperCase())),
  requirements: new Set(CATALOG_INDEX.requirementsList),
  levels: new Set(CATALOG_INDEX.levelsList),
  timeValues: new Set(TIME_OPTIONS.map((t) => t.value)),
};

const COURSES_BY_TERM = new Map<string, CatalogCourse[]>();
for (const c of CATALOG_INDEX.courses) {
  const key = `${c.semester} ${c.year}`;
  const list = COURSES_BY_TERM.get(key);
  if (list) {
    list.push(c);
  } else {
    COURSES_BY_TERM.set(key, [c]);
  }
}

const DIGEST_CACHE = new Map<string, { digest: string; ids: Set<string>; count: number }>();

function getTermDigest(semester: string) {
  const cached = DIGEST_CACHE.get(semester);
  if (cached) return cached;

  const courses =
    COURSES_BY_TERM.get(semester) ??
    COURSES_BY_TERM.get("Fall 2026") ??
    CATALOG_INDEX.courses;

  const lines: string[] = [];
  const ids = new Set<string>();
  for (const c of courses) {
    ids.add(c.id);
    lines.push(formatCourseDigestLine(c, CATALOG_DETAILS[c.id]));
  }

  const entry = {
    digest: lines.join("\n"),
    ids,
    count: courses.length,
  };
  DIGEST_CACHE.set(semester, entry);
  return entry;
}

function jsonError(status: number, error: AiSearchErrorCode, message: string) {
  return NextResponse.json<AiSearchErrorResponse>({ error, message }, { status });
}

function isPlaceholderKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return true;
  if (
    trimmed === "your-openrouter-api-key" ||
    trimmed === "sk-or-v1-..." ||
    trimmed === "REPLACE_ME"
  ) {
    return true;
  }
  return false;
}

interface OpenRouterCompletion {
  choices?: Array<{
    finish_reason?: string | null;
    message?: {
      content?: string | Array<{ type?: string; text?: string }> | null;
    };
  }>;
  model?: string;
  error?: {
    message?: string;
    code?: number | string;
  };
}

function extractMessageText(
  content: string | Array<{ type?: string; text?: string }> | null | undefined
): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .join("");
  }
  return "";
}

async function callOpenRouter(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  siteUrl: string;
  siteName: string;
  systemPrompt: string;
  userPrompt: string;
  useJsonFormat: boolean;
  useLowReasoning: boolean;
}) {
  const endpoint = `${params.baseUrl.replace(/\/+$/, "")}/chat/completions`;

  const body: Record<string, unknown> = {
    model: params.model,
    temperature: 0.2,
    max_tokens: 4096,
    messages: [
      { role: "system", content: params.systemPrompt },
      { role: "user", content: params.userPrompt },
    ],
  };

  if (params.useJsonFormat) {
    body.response_format = { type: "json_object" };
  }

  if (params.useLowReasoning) {
    body.reasoning = { enabled: false };
  }

  return fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
      "HTTP-Referer": params.siteUrl,
      "X-Title": params.siteName,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
}

function buildSystemPrompt(): string {
  const deptCodes = CATALOG_INDEX.departments.map((d) => d.code).join(", ");
  const reqList = CATALOG_INDEX.requirementsList.join(" | ");
  const levelList = CATALOG_INDEX.levelsList.join(" | ");

  return [
    "You are the AI Course Search assistant for PlanPlayground (CUHK-SZ).",
    "Given a student's natural-language query (in English or Chinese) and the complete course catalog for the selected semester, find and rank the best matching courses.",
    "",
    "Domain guidance:",
    "- Understand student shorthand in both English and Chinese:",
    "  * 'no 8 AM' / '无早八' / '晚点上课': exclude classes starting at 8:00-9:30 AM (prefer >= 10:00 AM).",
    "  * 'afternoon' / '下午': classes starting at or after 12:00 PM / 1:00 PM.",
    "  * 'high GPA' / 'easy' / '高分' / '水课': prioritize higher GPA (e.g. >= 3.60).",
    "  * 'open seats' / '有空位': prioritize courses where open seats > 0 (enrollment < 100%).",
    "  * 'no final exam' / '无期末考': prioritize Exam:N or Exam:A.",
    "  * 'recorded' / '录播': prioritize Rec:Y.",
    "  * 'GE' / '通识课': courses with GEA, GEB, GEC, or GED requirements.",
    "- Match BOTH semantic topic relevance (title + description) AND explicit constraints (time, days, GPA, units, open seats, requirements, level, department).",
    "- NEVER invent or modify courseId values. Every courseId MUST appear verbatim in the provided catalog.",
    "- Return up to 20 best matches ordered from most relevant to least relevant. Return [] if nothing genuinely fits.",
    "- Write `summary`, `reason`, and `tags` in the SAME language as the user's query (Chinese if query is Chinese, English if English).",
    "",
    "Valid filter values (only include in suggestedFilters when the user explicitly asks for them):",
    `- department: one of [${deptCodes}]`,
    `- requirements: subset of [${reqList}]`,
    `- levels: subset of [${levelList}]`,
    "- unitsMin / unitsMax: integers 0..5",
    "- days: array of integers 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun",
    '- startTime / endTime: HH:MM:00 in 30-min increments from "08:00:00" to "21:00:00"',
    '- sortBy: one of "relevance", "units", "average_grade", "open_seats"',
    "",
    "Return ONLY a valid JSON object matching this schema:",
    "{",
    '  "summary": "1-2 concise sentences summarizing what you understood and found",',
    '  "suggestedFilters": { ...optional filter fields only if explicitly requested... },',
    '  "results": [',
    "    {",
    '      "courseId": "exact id from catalog",',
    '      "score": 95,',
    '      "reason": "1 concise sentence explaining why this course fits the query",',
    '      "tags": ["short tag 1", "short tag 2"]',
    "    }",
    "  ]",
    "}",
  ].join("\n");
}

const SYSTEM_PROMPT = buildSystemPrompt();

export async function POST(req: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY ?? "";
  if (isPlaceholderKey(apiKey)) {
    return jsonError(
      503,
      "OPENROUTER_NOT_CONFIGURED",
      "OpenRouter API key is not configured yet. Add OPENROUTER_API_KEY in ai-website-cloner-template/.env.local and restart the dev server."
    );
  }

  let body: AiSearchRequest;
  try {
    body = (await req.json()) as AiSearchRequest;
  } catch {
    return jsonError(400, "INVALID_REQUEST", "Invalid JSON request body.");
  }

  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (!query) {
    return jsonError(400, "INVALID_REQUEST", "Please enter a search query.");
  }
  if (query.length > 500) {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Query is too long (maximum 500 characters)."
    );
  }

  const semester =
    typeof body?.semester === "string" && CATALOG_INDEX.semesters.includes(body.semester)
      ? body.semester
      : "Fall 2026";

  const { digest, ids: validIds, count: totalCandidates } = getTermDigest(semester);

  const model = (process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini").trim();
  const baseUrl = (
    process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1"
  ).trim();
  const siteUrl = (process.env.OPENROUTER_SITE_URL ?? "http://localhost:3000").trim();
  const siteName = (
    process.env.OPENROUTER_SITE_NAME ?? "PlanPlayground CUHK-SZ"
  ).trim();

  const contextLines: string[] = [
    `Semester: ${semester}`,
    `User query: ${query}`,
  ];

  if (body.currentFilters) {
    const activeEntries = Object.entries(body.currentFilters).filter(([, v]) => {
      if (v === null || v === undefined) return false;
      if (Array.isArray(v)) return v.length > 0;
      return true;
    });
    if (activeEntries.length > 0) {
      contextLines.push(
        `User's currently active sidebar filters (for context): ${JSON.stringify(
          Object.fromEntries(activeEntries)
        )}`
      );
    }
  }

  if (Array.isArray(body.lockedCourseCodes) && body.lockedCourseCodes.length > 0) {
    contextLines.push(
      `User's locked compulsory courses in active schedule: ${body.lockedCourseCodes
        .slice(0, 10)
        .join(", ")}`
    );
  }

  const userPrompt = [
    ...contextLines,
    "",
    `Catalog (${totalCandidates} courses, format: id | code | title | units | level | requirements | GPA | seats | time | exam | recording | description):`,
    digest,
  ].join("\n");

  let response: Response;
  try {
    response = await callOpenRouter({
      baseUrl,
      apiKey: apiKey.trim(),
      model,
      siteUrl,
      siteName,
      systemPrompt: SYSTEM_PROMPT,
      userPrompt,
      useJsonFormat: true,
      useLowReasoning: true,
    });

    // Fallback for models on OpenRouter that don't support response_format or reasoning params
    if (response.status === 400) {
      const errText = await response.text().catch(() => "");
      if (/response_format|json_object|reasoning/i.test(errText)) {
        response = await callOpenRouter({
          baseUrl,
          apiKey: apiKey.trim(),
          model,
          siteUrl,
          siteName,
          systemPrompt: SYSTEM_PROMPT,
          userPrompt,
          useJsonFormat: !/response_format|json_object/i.test(errText),
          useLowReasoning: !/reasoning/i.test(errText),
        });
      } else {
        return jsonError(
          502,
          "OPENROUTER_UPSTREAM_ERROR",
          `OpenRouter rejected the request (${response.status}): ${errText.slice(0, 200) || "Bad request"}`
        );
      }
    }
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    if (isTimeout) {
      return jsonError(
        504,
        "OPENROUTER_TIMEOUT",
        "AI search timed out while waiting for OpenRouter. Please try again."
      );
    }
    return jsonError(
      502,
      "OPENROUTER_UPSTREAM_ERROR",
      "Could not reach OpenRouter API. Check your network connection and OPENROUTER_BASE_URL."
    );
  }

  if (!response.ok) {
    const errPayload = (await response.json().catch(() => null)) as
      | OpenRouterCompletion
      | null;
    const detail = errPayload?.error?.message;

    if (response.status === 401 || response.status === 403) {
      return jsonError(
        401,
        "OPENROUTER_AUTH_ERROR",
        detail ||
          "OpenRouter API key was rejected. Please verify OPENROUTER_API_KEY in .env.local."
      );
    }
    if (response.status === 402) {
      return jsonError(
        402,
        "OPENROUTER_INSUFFICIENT_CREDITS",
        detail || "Insufficient OpenRouter credits for the configured model."
      );
    }
    if (response.status === 429) {
      return jsonError(
        429,
        "OPENROUTER_RATE_LIMITED",
        detail || "OpenRouter rate limit reached. Please wait a moment and try again."
      );
    }
    return jsonError(
      502,
      "OPENROUTER_UPSTREAM_ERROR",
      detail || `OpenRouter API returned HTTP ${response.status}.`
    );
  }

  let data: OpenRouterCompletion;
  try {
    data = (await response.json()) as OpenRouterCompletion;
  } catch {
    return jsonError(
      502,
      "INVALID_AI_RESPONSE",
      "OpenRouter returned a malformed response."
    );
  }

  const content = extractMessageText(data.choices?.[0]?.message?.content);
  if (!content.trim()) {
    return jsonError(
      502,
      "INVALID_AI_RESPONSE",
      "OpenRouter returned an empty completion. Try again or switch to a faster non-reasoning model."
    );
  }

  let parsed: Record<string, unknown>;
  try {
    const obj = extractJsonObject(content);
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      throw new Error("Parsed result is not a JSON object");
    }
    parsed = obj as Record<string, unknown>;
  } catch {
    return jsonError(
      502,
      "INVALID_AI_RESPONSE",
      "AI response could not be parsed as structured search results. Please try again."
    );
  }

  const results = sanitizeAiMatches(parsed.results, validIds, 25);
  const suggestedFilters = sanitizeSuggestedFilters(
    parsed.suggestedFilters,
    VALID_FILTERS
  );

  const summary =
    typeof parsed.summary === "string" && parsed.summary.trim().length > 0
      ? parsed.summary.trim().slice(0, 320)
      : results.length > 0
        ? `Found ${results.length} matching ${semester} courses for "${query}".`
        : `No ${semester} courses closely matched "${query}".`;

  return NextResponse.json<AiSearchResponse>({
    query,
    semester,
    summary,
    results,
    suggestedFilters,
    model: data.model ?? model,
    totalCandidates,
  });
}
