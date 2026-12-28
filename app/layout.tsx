import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";
import Image from "next/image";
import { Suspense } from "react";
import KFL from "./assets/kfl-icon.svg";
import AddGameButton from "./add-game-button";
import Nav from "./nav";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KFL",
  description: "Kensi Foosball League",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Suspense>
          <Nav />
        </Suspense>
        {children}
        {/* mt-auto pushes this to the bottom of the screen on short pages. */}
        <footer className="mt-auto px-5 pt-10">
          <div className="flex flex-col items-center gap-2 border-t border-gray py-8 text-xs text-navy/60">
            <Image
              src={KFL}
              alt=""
              width={49}
              height={20}
              className="opacity-40"
            />
          </div>
        </footer>
        <Suspense>
          <AddGameButton />
        </Suspense>
      </body>
    </html>
  );
}
