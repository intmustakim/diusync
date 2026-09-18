import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ dept: string, batch: string, slug: string[] }> }): Promise<Metadata> {
  const unwrappedParams = await params;
  const dept = unwrappedParams.dept.toUpperCase();
  const batch = unwrappedParams.batch;
  const slug = unwrappedParams.slug.map((s) => s.toUpperCase());
  
  let section = "";
  if (slug.length >= 2) {
    section = `${slug[0]}-${slug[1]}`; // e.g. CS-A
  } else {
    section = slug[0]; // e.g. A
  }

  const title = `${dept} Batch ${batch} Section ${section} Routine - DIUSync`;
  const description = `View the live class routine and schedule for ${dept} Batch ${batch} Section ${section} at Daffodil International University.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
    },
    twitter: {
      title,
      description,
    }
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
