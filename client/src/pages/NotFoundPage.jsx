import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center">
      <p className="text-[10px] uppercase tracking-[0.3em] text-[#9A7C45]">Page not found</p>
      <h1 className="mt-3 font-serif text-6xl font-light text-[#121211]">404</h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-[#756F66]">
        This page may have moved. Explore the current Select Dresses collection instead.
      </p>
      <Link
        to="/"
        className="mt-7 bg-[#121211] px-7 py-3.5 text-[10px] uppercase tracking-[0.22em] text-[#FAF8F5] hover:bg-[#9A7C45]"
      >
        Return Home
      </Link>
    </main>
  )
}
