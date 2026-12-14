/** Fixed, static dot-grid behind the page with one quiet glow at the top. */
export function GridBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <div className="absolute inset-0 dot-grid [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <div className="scanlines absolute inset-0" />
      <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px] dark:bg-primary/15" />
    </div>
  );
}
