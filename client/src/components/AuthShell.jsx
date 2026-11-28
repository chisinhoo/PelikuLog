import Logo from "./Logo";

// The split screen used by Log in and Create account
export default function AuthShell({ title, children }) {
  return (
    <div className="grid min-h-screen grid-cols-2">
      <section className="flex flex-col justify-center bg-navy px-20">
        <Logo />
        <p className="mt-6 max-w-xs font-display text-4xl font-semibold leading-tight">
          Keep a diary of everything you watch.
        </p>
      </section>

      <section className="flex items-center justify-center bg-night px-20">
        <div className="w-full max-w-sm">
          <h1 className="mb-6 font-display text-3xl font-semibold">{title}</h1>
          {children}
        </div>
      </section>
    </div>
  );
}
