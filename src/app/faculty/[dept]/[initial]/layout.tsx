import type { Metadata } from "next";
import { buildDynamicOgUrl } from "@/lib/og-banner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ dept: string; initial: string }>;
}): Promise<Metadata> {
  const unwrappedParams = await params;
  const dept = (unwrappedParams.dept || "").toUpperCase();
  const initialParam = unwrappedParams.initial || "";
  const initial = initialParam.includes("-") ? initialParam.split("-").pop()! : initialParam;

  const title = `${initial} (${dept}) Faculty Profile & Schedule | DIUSync`;
  const description = `View faculty profile, counselling hours, contact details, and class routine for ${initial} in ${dept} department at Daffodil International University.`;
  const canonicalUrl = `https://diusync.com/faculty/${unwrappedParams.dept}/${unwrappedParams.initial}`;
  const ogImageUrl = buildDynamicOgUrl({
    page: "faculty-profile",
    title: `${initial} (${dept}) Faculty Profile`,
    highlight: initial,
    description,
    badge: `${dept} FACULTY`,
    path: `/faculty/${unwrappedParams.dept}/${unwrappedParams.initial}`,
  });

  return {
    title,
    description,
    keywords: [
      `${initial} DIU`,
      `${dept} ${initial} DIU`,
      `DIU faculty ${initial}`,
      `${initial} counselling hours`,
      `${initial} routine`,
      "DIU Faculty Profile",
      "Daffodil International University Faculty",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "DIU Sync",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${initial} (${dept}) Faculty Profile`,
        },
      ],
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default function FacultyProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
