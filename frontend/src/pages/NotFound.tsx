import { ArrowLeft, MessageCircle, Search } from "lucide-react";
import { Link } from "react-router";
import { homePath } from "../paths";

export default function NotFound() {
  return (
    <main className="relative z-10 w-full max-w-3xl px-4 py-12 sm:px-8">
      <section
        aria-labelledby="not-found-title"
        className="relative overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900/80 p-8 text-center shadow-2xl shadow-black/30 backdrop-blur-md sm:p-12"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-8 flex size-20 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300"
        >
          <div className="relative">
            <MessageCircle className="size-10" strokeWidth={1.5} />
            <Search className="absolute -bottom-2 -right-3 size-5 rounded-full bg-slate-900" strokeWidth={2} />
          </div>
        </div>

        <p className="mb-3 text-sm font-semibold tracking-widest text-cyan-300">
          ERROR 404
        </p>
        <h1
          id="not-found-title"
          className="text-balance text-3xl font-semibold text-slate-100 sm:text-4xl"
        >
          This page is out of the conversation
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-pretty text-base leading-7 text-slate-400">
          The link may be incorrect, or this page may have moved. Head back to
          Talksy and pick up where you left off.
        </p>

        <Link
          to={homePath()}
          className="mt-8 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition duration-300 hover:bg-cyan-400 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to Talksy
        </Link>
      </section>
    </main>
  );
}
