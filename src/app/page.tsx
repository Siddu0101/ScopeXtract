import Link from "next/link";
import { BriefReadyApp } from "@/components/BriefReadyApp";
import { MessageWidget } from "@/components/MessageWidget";

export default function Home() {
  return (
    <>
      <div className="ambient" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="relative z-[2] flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 border-b border-gold-300/15 bg-[#0b1623]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <Link href="/" className="focus-gold gold-text rounded font-display text-[30px] font-bold leading-none tracking-tight">
              Welcome Coders
            </Link>
            <span className="gold-text hidden font-display text-[22px] font-bold leading-none tracking-tight md:block">
              Turn ideas into clear, build-ready plans.
            </span>
          </div>
        </header>

        <main className="flex-1">
          <BriefReadyApp />
        </main>

        <footer className="border-t border-gold-300/15 bg-mahogany-950/50 backdrop-blur-md">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-sm leading-relaxed text-ivory-100/70 sm:grid-cols-2">
            <div className="reveal">
              <h2 className="mb-1.5 font-display text-xl font-semibold text-gold-200">How it works</h2>
              <p>
                A hybrid 3-stage pipeline combines <strong className="text-ivory-50">deterministic rules</strong>,{" "}
                <strong className="text-ivory-50">GLiNER2.5</strong> span extraction, and{" "}
                <strong className="text-ivory-50">GPT-OSS 120B</strong> structured reasoning. Every extracted requirement is
                verified against exact client quotes to eliminate hallucinated scope, while exclusions, tentative items,
                conflicts, and vague terms are flagged automatically. Source-coverage scoring surfaces missing decisions as
                prioritised <strong className="text-ivory-50">P1–P3</strong> follow-up questions—with built-in PII masking
                and full English, Hindhi+English, and Hindi support.
              </p>
            </div>
            <div className="reveal">
              <h2 className="mb-1.5 font-display text-xl font-semibold text-gold-200">About</h2>
              <p>
                <strong className="text-ivory-50">Welcome Coders</strong> transforms unstructured client messages into
                verified, build-ready briefs, checklists, and quotes—benchmarked across 32 independent test cases with
                96.9% project-type accuracy and 100% quote fidelity. Built by{" "}
                <strong className="text-ivory-50">Putta Sidhartha</strong> (B.Tech CSE — AI &amp; ML, VBIT Hyderabad).{" "}
                <a
                  className="focus-gold rounded font-semibold text-gold-300 underline underline-offset-2"
                  href="https://github.com/Siddu0101"
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub (@Siddu0101)
                </a>
              </p>
            </div>
          </div>
        </footer>
        <MessageWidget />
      </div>
    </>
  );
}