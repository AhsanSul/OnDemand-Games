import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sidequest — a home for small games",
  description:
    "Discover one-of-a-kind independent games made by small teams and the people who love them.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
