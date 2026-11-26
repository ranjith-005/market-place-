import { NextResponse } from "next/server";
import { extractFromFile, extractFromUrl } from "@/lib/extract-project";
import { getUser } from "@/lib/supabase/server";

const MAX = 25 * 1024 * 1024;

export async function POST(req: Request) {
  const { user } = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  try {
    const form = await req.formData();
    const url = form.get("url");
    const file = form.get("file");
    if (typeof url === "string" && url.trim()) return NextResponse.json(await extractFromUrl(url.trim()));
    if (file instanceof File) {
      if (file.size > MAX) return NextResponse.json({ error: "That file is over 25 MB." }, { status: 413 });
      return NextResponse.json(await extractFromFile(file.name, Buffer.from(await file.arrayBuffer())));
    }
    return NextResponse.json({ error: "Add a link or a file." }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "We couldn't read that." }, { status: 422 });
  }
}
