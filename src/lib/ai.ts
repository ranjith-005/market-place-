import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

export const MODEL = "claude-opus-5-5";

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;
export function ai() {
  if (!aiEnabled()) throw new Error("AI is not configured: add ANTHROPIC_API_KEY to .env.local");
  client ??= new Anthropic();
  return client;
}

/** Throws a readable error when the model declined, so callers can fall back to rules. */
function assertAnswered(res: { stop_reason: string | null }) {
  if (res.stop_reason === "refusal") throw new Error("The AI declined this request.");
  if (res.stop_reason === "max_tokens") throw new Error("The AI answer was cut off.");
}

// ---------------------------------------------------------------- SmartMatch
export type Candidate = {
  id: string;
  name: string;
  tagline: string | null;
  hourly_rate: string | null;
  min_project: number | null;
  team_size: string | null;
  hq: string;
  services: string;
  avg_rating: number;
  review_count: number;
  rank_score: number;
};

const MatchSchema = z.object({
  matches: z
    .array(
      z.object({
        provider_id: z.string(),
        score: z.number().int().min(0).max(100),
        reason: z.string().describe("One sentence, under 30 words, citing the firm's facts that fit the brief."),
      }),
    )
    .max(5),
});

export async function matchFirms(
  project: { title: string; description: string; budget: string | null; timeline: string | null; service: string | null },
  candidates: Candidate[],
) {
  const res = await ai().messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "low", format: zodOutputFormat(MatchSchema) },
    system:
      "You match a buyer's project brief to B2B service firms in a directory. Pick at most 5 firms from the candidate list " +
      "that best fit the service, budget (compare with each firm's minimum project and hourly rate) and scope. " +
      "Use only provider_id values from the list. Never invent facts about a firm; base each reason on the listed fields.",
    messages: [
      {
        role: "user",
        content: `<brief>\n${JSON.stringify(project)}\n</brief>\n<candidates>\n${JSON.stringify(candidates)}\n</candidates>`,
      },
    ],
  });
  assertAnswered(res);
  const ids = new Set(candidates.map((c) => c.id));
  return (res.parsed_output?.matches ?? []).filter((m) => ids.has(m.provider_id));
}

// ---------------------------------------------------------------- review summaries
const SummarySchema = z.object({
  headline: z.string().describe("One sentence on what clients say overall."),
  strengths: z.array(z.string()).max(3),
  watch_outs: z.array(z.string()).max(3),
});
export type ReviewSummary = z.infer<typeof SummarySchema>;

export async function summarizeReviews(firm: string, reviews: { overall: number; background: string; outcome: string }[]) {
  const res = await ai().messages.parse({
    model: MODEL,
    max_tokens: 2000,
    output_config: { effort: "low", format: zodOutputFormat(SummarySchema) },
    system:
      "Summarise published client reviews of one firm for buyers. Be specific and even-handed; only use what the reviews say. " +
      "Strengths and watch-outs are short phrases (under 12 words). If reviews mention no problems, return an empty watch_outs list.",
    messages: [{ role: "user", content: `Firm: ${firm}\n<reviews>\n${JSON.stringify(reviews)}\n</reviews>` }],
  });
  assertAnswered(res);
  return res.parsed_output;
}

// ---------------------------------------------------------------- review interview (chat-style review)
const InterviewSchema = z.object({
  done: z.boolean().describe("true once you have everything needed for the review"),
  question: z.string().describe("The next single question to ask; empty when done"),
  review: z
    .object({
      project_title: z.string(),
      background: z.string().describe("What they needed and why they picked the firm, in the client's words, 40+ characters"),
      outcome: z.string().describe("How it went, results, what worked and what didn't, 40+ characters"),
      rating_quality: z.number().int().min(1).max(5),
      rating_schedule: z.number().int().min(1).max(5),
      rating_cost: z.number().int().min(1).max(5),
      rating_refer: z.number().int().min(1).max(5),
      project_budget: z.number().int().nullable(),
      project_months: z.number().int().nullable(),
    })
    .nullable(),
});
export type InterviewTurn = z.infer<typeof InterviewSchema>;

export async function interviewStep(firm: string, transcript: { role: "user" | "assistant"; content: string }[]) {
  const res = await ai().messages.parse({
    model: MODEL,
    max_tokens: 3000,
    output_config: { effort: "low", format: zodOutputFormat(InterviewSchema) },
    system:
      `You interview a client about a project they did with ${firm}, to write a structured review. ` +
      "Ask one short, friendly question at a time: the project and its budget and length, why they chose the firm, " +
      "how delivery went, then ask them to rate quality, schedule, value for cost and how likely they are to refer (1-5 each). " +
      "Keep it under 7 questions. Never put words in their mouth: background and outcome must paraphrase only what they said. " +
      "When you have every field, set done=true and fill review; until then review is null.",
    messages: transcript.length ? transcript : [{ role: "user", content: "I'm ready to review." }],
  });
  assertAnswered(res);
  return res.parsed_output;
}
