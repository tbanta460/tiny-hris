import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Main from "./main";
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
  title: "TinyHRIS — HR Agency Simulator",
  description: "Run your HR agency, manage company contracts, employees, attendance, and payroll.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Main>
          {children}
        </Main>
      </body>
    </html>
  );
}
