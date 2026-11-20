import { redirect } from "next/navigation";

export default function PsSecurityRedirect() {
  redirect("/main/system/security");
}
