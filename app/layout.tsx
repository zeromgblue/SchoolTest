import type { Metadata } from "next";
import { Noto_Sans_Thai, Kanit } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const noto = Noto_Sans_Thai({
  variable: "--font-noto",
  subsets: ["thai", "latin"],
  display: "swap",
});

const kanit = Kanit({
  variable: "--font-kanit",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ระบบจัดการโรงเรียน",
  description: "ระบบจัดการข้อมูลนักเรียน ครู และการเรียนการสอน",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${noto.variable} ${kanit.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
