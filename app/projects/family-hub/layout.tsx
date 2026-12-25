import { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://tyler-grant.com';

const description =
  'Family Hub is a self-hosted family display I designed and built: calendar, chores, meals, lists and photos on a kitchen touchscreen and every phone, with commands understood by a local LLM.';

export const metadata: Metadata = {
  title: 'Family Hub',
  description,
  alternates: {
    canonical: `${siteUrl}/projects/family-hub`,
  },
  openGraph: {
    title: 'Family Hub | Tyler Grant',
    description,
    url: `${siteUrl}/projects/family-hub`,
    images: [{ url: '/family-hub/og.png', width: 1200, height: 630 }],
    type: 'article',
  },
};

export default function FamilyHubLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
