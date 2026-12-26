import type { Metadata } from "next";
import { isSessionAuthenticated } from "@/lib/adminAuth";
import { AdminDashboard } from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin — Sayandh Raj",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isSessionAuthenticated();
  return <AdminDashboard initialAuthenticated={authenticated} />;
}
