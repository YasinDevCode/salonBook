import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center px-4 py-20 text-center">
      <p className="font-mono-num text-xs font-medium text-[#69746E]">404</p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-[#161A18]">Page not found</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#4B5650]">
        The page you requested does not exist or may have been moved.
      </p>
      <div className="mt-7 flex items-center gap-3">
        <Link
          to="/"
          className="rounded bg-[#1C3D31] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#142D24]"
        >
          Return Home
        </Link>
        <Link
          to="/services"
          className="rounded border border-[#DFE4E1] bg-white px-5 py-2.5 text-sm font-medium text-[#161A18] transition-colors hover:bg-[#F1F3F2]"
        >
          Browse Services
        </Link>
      </div>
    </div>
  );
}
