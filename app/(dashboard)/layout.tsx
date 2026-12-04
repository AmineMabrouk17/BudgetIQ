import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { isAdminSession } from "@/lib/auth/admin-session";
import Navbar from "@/components/Navbar";
import DashboardSidebar from "@/components/DashboardSidebar";
import MobileNav from "@/components/dashboard/MobileNav";
import ChatDrawer from "@/components/ai/ChatDrawer";
import styles from "@/components/dashboard/dashboard.module.css";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getUser();
  if (!user) redirect("/login");

  const isAdmin = await isAdminSession();

  return (
    <>
      {/* The landing page has one of these; the app shell did not, so keyboard
          users tabbed through the navbar and sidebar on every page. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-base-100 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-base-content focus:shadow"
      >
        Skip to content
      </a>
      <div className={styles.topbar}>
        <Navbar />
      </div>
      {/* The drawer wraps the shell, not just the dashboard page, so the
          assistant is reachable from every signed-in screen — including the
          Salary Planner, which the small-screen navigation lists beside it. */}
      <ChatDrawer>
        <div className={`${styles.shell} flex min-h-screen`}>
          <DashboardSidebar isAdmin={isAdmin} />
          <main
            id="main"
            tabIndex={-1}
            className={`${styles.main} min-w-0 flex-1 outline-none`}
          >
            {children}
          </main>
        </div>
        <MobileNav />
      </ChatDrawer>
    </>
  );
}
