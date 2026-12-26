import { Link } from '@tanstack/react-router';
import { Wordmark } from './Shell';

export function NotFound() {
  return (
    <div className="mat on-mat flex min-h-dvh flex-col">
      <header className="px-4 py-4 sm:px-6"><Wordmark /></header>
      <main className="grid flex-1 place-items-center px-4 pb-20">
        <div className="slip on-paper w-full max-w-md p-8"><h1 className="text-[26px] font-semibold leading-tight">Nothing is at this address</h1><p className="mt-3 text-[16px] leading-[1.5]">It may be spelled another way, or the page may be turned off.</p><Link to="/" className="btn btn-main mt-6">Go to the table</Link></div>
      </main>
    </div>
  );
}
