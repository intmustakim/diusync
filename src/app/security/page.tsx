import { redirect } from "next/navigation";

export default function SecurityRedirectPage() {
  redirect("/main/system/security");
}
