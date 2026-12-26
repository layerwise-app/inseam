import { Footer, Wordmark } from './Shell';

/** The sheet that sign-in, sign-up, and password pages are written on. */
export function AuthCard({ title, intro, children }: { title: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mat on-mat flex min-h-dvh flex-col">
      <header className="px-4 py-4 sm:px-6"><Wordmark /></header>
      <main className="grid flex-1 place-items-center px-4 pb-16 pt-6">
        <div className="slip on-paper w-full max-w-[26rem] p-6 sm:p-9">
          <h1 className="text-[26px] font-semibold leading-[1.12] tracking-[-0.01em]">{title}</h1>
          <div className="mt-2 text-[15px] leading-[1.5] text-thread-soft">{intro}</div>
          <div className="mt-6">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function Input({ label, hint, error, ...rest }: { label: string; hint?: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block"><span className="block text-[14px] font-medium">{label}</span>
      <input className="field text-[16px]" aria-invalid={error ? true : undefined} {...rest} />
      {error ? <span role="alert" className="mt-1 block text-[13px] text-warn">{error}</span> : hint ? <span className="mt-1 block text-[13px] text-thread-soft">{hint}</span> : null}</label>
  );
}
export const Problem = ({ children }: { children: React.ReactNode }) => children ? <p role="alert" className="border-l-2 border-warn pl-3 text-[15px] leading-[1.45] text-warn">{children}</p> : null;
