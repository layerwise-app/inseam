import type { ErrorComponentProps } from '@tanstack/react-router';

export function DefaultCatchBoundary({ error }: ErrorComponentProps) {
  console.error(error);
  return (
    <div className="mat on-mat grid min-h-dvh place-items-center px-4">
      <main className="slip on-paper w-full max-w-md p-8">
        <h1 className="text-[26px] font-semibold leading-tight">Something came undone</h1>
        <p className="mt-3 text-[16px] leading-[1.5]">What you wrote is still saved in this browser. Load the page again to carry on.</p>
        <div className="mt-6 flex flex-wrap gap-3"><button type="button" className="btn btn-main" onClick={() => window.location.reload()}>Try again</button><a href="/" className="btn btn-line">Go to the table</a></div>
      </main>
    </div>
  );
}
