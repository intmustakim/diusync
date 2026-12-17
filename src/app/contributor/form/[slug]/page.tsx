import type { Metadata } from "next";
import { rtdbGet } from "@/lib/server-admin";
import { isValidFormSlug, normalizeFormSlug } from "@/lib/contributor-forms";
import { buildDynamicOgUrl } from "@/lib/og-banner";
import type { ContributorForm } from "@/lib/types";
import { PublicFormClient } from "./PublicFormClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = normalizeFormSlug(rawSlug);
  if (!isValidFormSlug(slug)) {
    return {
      title: "Contributor Form — DIU Sync",
      description: "Apply to join the DIU Sync contributor community.",
    };
  }

  try {
    const map = (await rtdbGet("contributorForms")) as Record<
      string,
      ContributorForm
    > | null;
    const form = map
      ? Object.values(map).find(
          (item) => item && normalizeFormSlug(item.slug || "") === slug
        )
      : null;

    if (!form || form.status === "draft") {
      return {
        title: "Contributor Form — DIU Sync",
        description: "DIU Sync contributor and community form.",
      };
    }

    const title = `${form.title} — DIU Sync`;
    const description =
      (form.description || "").replace(/\s+/g, " ").trim().slice(0, 180) ||
      "Submit your application or response on DIU Sync.";
    const ogImageUrl = buildDynamicOgUrl({
      page: "contributor-form",
      title: form.title || "Join DIU Sync",
      highlight: "apply.",
      description,
      badge: form.badgeLabel || "DIUSync Form",
      path: `/contributor/form/${slug}`,
    });

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `https://www.diusync.com/contributor/form/${slug}`,
        siteName: "DIU Sync",
        images: [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            alt: form.title || "Contributor Form — DIU Sync",
          },
        ],
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImageUrl],
      },
    };
  } catch {
    return {
      title: "Contributor Form — DIU Sync",
      description: "DIU Sync contributor and community form.",
    };
  }
}

export default function ContributorFormPage() {
  return <PublicFormClient />;
}
