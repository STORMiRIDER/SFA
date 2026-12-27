import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { auth } from "@/auth";

export const metadata: Metadata = {
  title: "SFA — System Zarządzania",
  description: "Zaawansowany wewnętrzny system zarządzania organizacją SFA",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  return (
    <html lang="pl">
      <body>
        {session?.user ? <AppShell user={session.user}>{children}</AppShell> : children}
      </body>
    </html>
  );
}
