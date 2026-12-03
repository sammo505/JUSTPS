// Re-mounts on every navigation, so each page fades in smoothly.
// Opacity only — a transform here would re-anchor the fixed nav/lightboxes.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
