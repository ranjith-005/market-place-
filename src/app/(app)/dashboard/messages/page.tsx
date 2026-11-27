import { redirect } from "next/navigation";

// One inbox: firm conversations live at /messages.
export default function DashboardMessages() {
  redirect("/messages");
}
