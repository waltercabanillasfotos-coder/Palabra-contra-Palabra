import { BOOK_METADATA } from '../data/bookData';

export function Footer() {
  return (
    <footer className="border-t border-[#E5E2DA] py-12">
      <div className="mx-auto max-w-6xl px-6 lg:px-10 text-left">
        <p className="text-xs sm:text-sm text-[#5C5A56] tabular-nums">
          © 2026 {BOOK_METADATA.author} — {BOOK_METADATA.location}. ISBN {BOOK_METADATA.isbn}.
        </p>
      </div>
    </footer>
  );
}
