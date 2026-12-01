import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/context/theme-context";
import { AuthProvider } from "@/context/auth-context";

export const metadata: Metadata = {
  title: "Acadnix — Your Personal Academic Operating System",
  description:
    "The all-in-one platform for college academics, AI study assistant, GATE preparation, DSA tracker, quiz games, and placement preparation.",
  icons: {
    icon: "/acadnix-logo.jpg",
    apple: "/acadnix-logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="font-sans antialiased min-h-screen bg-background text-foreground"
      >
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
