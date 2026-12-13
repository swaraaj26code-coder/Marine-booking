// Templates remount on navigation, so every page gets a gentle reveal.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="motion-safe:animate-rise">{children}</div>;
}
