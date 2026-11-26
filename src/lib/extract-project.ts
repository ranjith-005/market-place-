import "server-only";
import { inflateRawSync } from "node:zlib";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { MODEL, ai, aiEnabled } from "@/lib/ai";

export const Extracted = z.object({
  title: z.string(),
  client_name: z.string(),
  client_website: z.string(),
  client_industry: z.string(),
  started: z.string().describe("YYYY-MM or empty"),
  ended: z.string().describe("YYYY-MM, or empty if ongoing or unknown"),
  budget: z.number().nullable().describe("Total project cost in USD, or null if not stated"),
  background: z.string(),
  challenge: z.string(),
  solution: z.string(),
  results: z.string(),
});
export type ExtractedProject = z.infer<typeof Extracted>;

const EMPTY: ExtractedProject = { title: "", client_name: "", client_website: "", client_industry: "", started: "", ended: "", budget: null, background: "", challenge: "", solution: "", results: "" };

// ---------- reading sources ----------

// A minimal ZIP reader (stored and deflate entries) for DOCX and PPTX, so no extra dependency is needed.
function unzip(buf: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("This file isn't a valid DOCX or PPTX.");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;
    if (!/^(word\/document\.xml|ppt\/slides\/slide\d+\.xml)$/.test(name)) continue;
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    out.set(name, method === 0 ? data : inflateRawSync(data));
  }
  return out;
}

const xmlText = (xml: string, para: RegExp) =>
  xml.replace(para, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\n{2,}/g, "\n").trim();

export function officeText(buf: Buffer) {
  const files = unzip(buf);
  const doc = files.get("word/document.xml");
  if (doc) return xmlText(doc.toString("utf8"), /<\/w:p>/g);
  const slides = [...files.entries()].filter(([k]) => k.startsWith("ppt/")).sort(([a], [b]) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
  if (slides.length) return slides.map(([, v]) => xmlText(v.toString("utf8"), /<\/a:p>/g)).join("\n");
  throw new Error("No text found in this file.");
}

// Fetch one public web page as text. Refuses private and local addresses.
export async function pageText(raw: string) {
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error("That doesn't look like a web address."); }
  if (!/^https?:$/.test(url.protocol)) throw new Error("Use an http or https link.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length) throw new Error("We couldn't find that website.");
  const isPrivate = (a: string) => /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd]|fe80)/i.test(a) || a === "localhost";
  if (host === "localhost" || addrs.some((a) => isPrivate(a.address))) throw new Error("That address isn't a public website.");
  const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(10000), headers: { "User-Agent": "VettdProjectImporter/1.0", Accept: "text/html" } });
  if (!res.ok) throw new Error(`The page answered with an error (${res.status}).`);
  const html = (await res.text()).slice(0, 600_000);
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? "";
  const body = html
    .replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|h[1-6]|li|div|section|br)>/gi, "\n").replace(/<h([1-6])[^>]*>/gi, "\n## ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
  return { title, text: body.slice(0, 40_000) };
}

// ---------- turning text into fields ----------

// Without AI: split the text under headings that look like Challenge / Solution / Results.
export function heuristic(text: string, title = ""): ExtractedProject {
  const lines = text.split("\n").map((l) => l.replace(/^#+\s*/, "").trim()).filter(Boolean);
  const buckets: Record<"background" | "challenge" | "solution" | "results", string[]> = { background: [], challenge: [], solution: [], results: [] };
  let cur: keyof typeof buckets = "background";
  const heads: [RegExp, keyof typeof buckets][] = [
    [/^(the )?(challenge|problem|brief|situation|objective|goal)s?\b/i, "challenge"],
    [/^(the )?(solution|approach|what we did|deliverables?|our work|process)\b/i, "solution"],
    [/^(the )?(results?|outcomes?|impact|metrics)\b/i, "results"],
    [/^(the )?(client|background|about|overview|context)\b/i, "background"],
  ];
  for (const l of lines) {
    const h = l.length < 60 ? heads.find(([re]) => re.test(l)) : undefined;
    if (h) { cur = h[1]; continue; }
    if (l.length > 30) buckets[cur].push(l);
  }
  const cut = (a: string[]) => a.join(" ").slice(0, 1000);
  const money = text.match(/\$\s?([\d,.]+)\s*(k|m|million|thousand)?/i);
  const budget = money ? Math.round(Number(money[1].replace(/,/g, "")) * (/^(k|thousand)$/i.test(money[2] ?? "") ? 1e3 : /^(m|million)$/i.test(money[2] ?? "") ? 1e6 : 1)) : null;
  return { ...EMPTY, title: (title || lines[0] || "").replace(/\s*[|–-].*$/, "").slice(0, 140), background: cut(buckets.background), challenge: cut(buckets.challenge), solution: cut(buckets.solution), results: cut(buckets.results), budget: budget && budget > 0 ? budget : null };
}

const SYSTEM =
  "You read a B2B service firm's case study or contract and extract the facts for one client project. " +
  "Use only what the source says; leave a field empty (or budget null) when it isn't stated. Never invent numbers, names or dates. " +
  "Write background, challenge, solution and results as short plain paragraphs in the firm's voice, under 120 words each.";

async function withAi(content: Parameters<ReturnType<typeof ai>["messages"]["parse"]>[0]["messages"][number]["content"]) {
  const res = await ai().messages.parse({
    model: MODEL, max_tokens: 3000,
    output_config: { effort: "low", format: zodOutputFormat(Extracted) },
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) throw new Error("We couldn't read project details from this source.");
  return res.parsed_output;
}

export async function extractFromUrl(url: string): Promise<{ data: ExtractedProject; used: "ai" | "basic" }> {
  const { title, text } = await pageText(url);
  if (text.length < 200) throw new Error("That page has too little text. Link to a single case study page.");
  if (aiEnabled()) return { data: await withAi(`<page url="${url}" title="${title}">\n${text}\n</page>`), used: "ai" };
  return { data: heuristic(text, title), used: "basic" };
}

export async function extractFromFile(name: string, buf: Buffer): Promise<{ data: ExtractedProject; used: "ai" | "basic" }> {
  const ext = name.toLowerCase().split(".").pop();
  if (ext === "pdf") {
    if (!aiEnabled()) throw new Error("Reading PDFs needs the AI key on this server. Upload a DOCX or PPTX, or enter the project manually.");
    return { data: await withAi([{ type: "document", source: { type: "base64", media_type: "application/pdf", data: buf.toString("base64") } }, { type: "text", text: "Extract the project from this document." }]), used: "ai" };
  }
  if (ext !== "docx" && ext !== "pptx") throw new Error("Upload a PDF, DOCX or PPTX file.");
  const text = officeText(buf);
  if (aiEnabled()) return { data: await withAi(`<document name="${name}">\n${text.slice(0, 40_000)}\n</document>`), used: "ai" };
  return { data: heuristic(text), used: "basic" };
}
