import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Order Entry Data Viewer",
  description: "View Postgres and Redis synced data",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>        
        <div className="min-h-screen flex">
          <aside className="w-64 shrink-0 border-r border-neutral-200 dark:border-neutral-800 p-4 space-y-4">
            <div className="text-xl font-semibold">Order Entry</div>
            <nav className="flex flex-col gap-2">
              <Link className="px-3 py-2 rounded hover:bg-neutral-100 dark:hover:bg-neutral-900" href="/connections">Connections</Link>
              <Link className="px-3 py-2 rounded hover:bg-neutral-100 dark:hover:bg-neutral-900" href="/viewer">Data Viewer</Link>
            </nav>
          </aside>
          <main className="flex-1 p-6">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
