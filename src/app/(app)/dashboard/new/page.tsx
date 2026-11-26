import { redirect } from "next/navigation";

// Old "List your firm" entry point; the listing wizard replaced the inline form.
export default function NewFirm() {
  redirect("/list-your-firm");
}
