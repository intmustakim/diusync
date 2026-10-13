import { redirect } from "next/navigation";

export default function AdminFeedbackRedirect() {
  redirect("/main/system/feedback");
}
