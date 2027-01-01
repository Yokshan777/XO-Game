import DashboardClient from "./_client";

export const metadata = {
  title: "Dashboard — If u can",
  description: "Manage your active rooms, saved matches, and player statistics.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}
