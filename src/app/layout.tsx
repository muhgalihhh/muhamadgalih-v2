import type { Metadata } from "next";
import { Gabarito, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import PublicLayout from "@/components/ui/PublicLayout";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { getProfile } from "@/lib/data/portfolio";
import { SITE_URL } from "@/lib/siteUrl";

const gabarito = Gabarito({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-gabarito",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

// Name and alias come from the profile row, so renaming in the CMS updates every title.
export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  const name = profile?.name || "Muhamad Galih";
  const site = [name, profile?.alias].filter(Boolean).join(" · ");
  return {
    metadataBase: new URL(SITE_URL),
    alternates: { canonical: "./" }, // every page names its own address
    title: { default: site, template: `%s · ${site}` },
    description: `Portfolio of ${name}: Full-Stack Engineer, UI/UX Designer, Illustrator, and Data Scientist based in Indonesia.`,
    openGraph: { type: "website", siteName: site },
    twitter: { card: "summary_large_image" },
    icons: {
      icon: "/icon",
      shortcut: "/icon",
      apple: "/icon",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const profile = await getProfile();

  return (
    <html lang="en" className={`${gabarito.variable} ${jakarta.variable} h-full`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Before the first paint: the dark class, and no splash when somebody comes back with the Back button */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(!t&&d)){document.documentElement.classList.add('dark');}if(performance.getEntriesByType('navigation')[0].type==='back_forward'){document.documentElement.classList.add('no-intro');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col antialiased">
        <ThemeProvider>
          <PublicLayout musicUrl={profile?.music_url} songTitle={profile?.name ?? undefined} profile={profile} alias={profile?.alias ?? ""}>
            {children}
          </PublicLayout>
        </ThemeProvider>
      </body>
    </html>
  );
}
