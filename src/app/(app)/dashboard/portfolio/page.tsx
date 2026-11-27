import { redirect } from "next/navigation";

// Portfolio and case studies were the same thing; they live on one page now.
export default function Portfolio() {
  redirect("/dashboard/projects");
}
