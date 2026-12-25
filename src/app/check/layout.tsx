import type { Metadata } from "next";

export const metadata: Metadata = { title: "Check a message" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
