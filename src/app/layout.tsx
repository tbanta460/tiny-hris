import type { Metadata } from "next";
import guildMark from "../../public/brand/guild-manager-mark.png";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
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

const guildSerif = localFont({
  src: "./fonts/guild-serif.ttf",
  variable: "--font-guild-serif",
  weight: "400 700",
  display: "swap",
});

const sourceSans = localFont({
  src: "./fonts/source-sans-3.ttf",
  variable: "--font-source-sans",
  weight: "200 900",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Guild Manager",
  icons: {
    icon: guildMark.src,
    apple: guildMark.src,
  },
  description:
    "Manage an adventurers’ guild, build your teams, and shape their journeys through every decision.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${guildSerif.variable} ${sourceSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Main>{children}</Main>
      </body>
    </html>
  );
}
