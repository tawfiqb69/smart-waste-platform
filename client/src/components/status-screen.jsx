// Shared layout for error screens and payment results
export default function StatusScreen({ code, icon: Icon, success, spin, title, message, children }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center">
        {code && <p className="font-heading text-6xl font-bold text-primary">{code}</p>}
        {Icon && (
          <span
            className={`mx-auto flex size-16 items-center justify-center rounded-full ${
              success ? "bg-success/10 text-success" : "bg-primary/10 text-primary"
            }`}
          >
            <Icon className={`size-8 ${spin ? "animate-spin" : ""}`} />
          </span>
        )}
        <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
        <p role="status" className="mt-2 break-words text-muted-foreground">{message}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </main>
  );
}