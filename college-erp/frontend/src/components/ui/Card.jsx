export default function Card({ title, action, children, className = "" }) {
  return (
    <section className={`rounded-xl border border-accent/60 bg-surface p-5 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
