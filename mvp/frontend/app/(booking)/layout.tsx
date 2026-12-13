import { MobileTabs, Sidebar, TopBar } from "@/components/AppNav";

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app min-h-screen bg-arctic text-navy lg:pl-64">
      <Sidebar />
      <TopBar />
      <main className="mx-auto w-full max-w-6xl px-5 pb-28 pt-8 sm:px-8 lg:pb-16 lg:pt-10">{children}</main>
      <MobileTabs />
    </div>
  );
}
