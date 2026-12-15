import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Landmark,
  LockKeyhole,
  Menu,
  SearchCheck,
  ShieldCheck,
  UserRound,
  Workflow,
  X,
  Zap,
} from "lucide-react";

type Navigate = (path: string, replace?: boolean) => void;

const NAV_ITEMS = [
  ["Home", "home"],
  ["About", "about"],
  ["Schemes", "schemes"],
  ["Features", "features"],
  ["Contact", "contact"],
] as const;

const SCHEMES = [
  {
    title: "Post-Matric SC Scholarship",
    description:
      "A structured application journey for eligible students pursuing post-matric education with document and institute verification.",
    tags: ["Student support", "Document review", "Institute verification"],
  },
  {
    title: "PM-KISAN",
    description:
      "A clearer application and review workflow for eligible farmers, with status visibility and accountable processing.",
    tags: ["Farmer support", "Eligibility review", "Application tracking"],
  },
] as const;

const PROCESS_STEPS = [
  {
    number: "01",
    title: "Create or access application",
    description: "Citizens start from the Citizen Portal and submit the required scheme information.",
  },
  {
    number: "02",
    title: "Complete eligibility checks",
    description: "Required documents and scheme criteria are assessed through guided, trackable steps.",
  },
  {
    number: "03",
    title: "Track application progress",
    description: "Applicants can follow processing stages and understand when additional action is required.",
  },
  {
    number: "04",
    title: "Resolve and escalate",
    description: "Officers identify recurring issues, manage escalations and maintain a clear audit trail.",
  },
] as const;

const FEATURES = [
  {
    icon: SearchCheck,
    title: "Eligibility assessment",
    description: "Structured checks help applicants understand required criteria and missing information.",
  },
  {
    icon: FileCheck2,
    title: "Application tracking",
    description: "Visible processing stages make progress easier to follow and reduce avoidable uncertainty.",
  },
  {
    icon: BarChart3,
    title: "Root cause analysis",
    description: "Recurring return reasons can be grouped to identify operational bottlenecks and repeat issues.",
  },
  {
    icon: Zap,
    title: "Escalation management",
    description: "Delayed cases and unresolved exceptions can be surfaced for focused officer attention.",
  },
] as const;

const FAQS = [
  {
    question: "What is Scheme Sahayak?",
    answer:
      "Scheme Sahayak is a welfare application assistance and management platform designed to make application processing clearer, more accountable and easier to track.",
  },
  {
    question: "Which schemes are represented on this website?",
    answer:
      "The current officer portal supports Post-Matric SC Scholarship and PM-KISAN workflows. The public website is informational and does not replace official scheme portals.",
  },
  {
    question: "How does the platform reduce delays?",
    answer:
      "It brings application status, document checks, recurring return reasons and escalations into a single workflow, helping teams spot bottlenecks earlier.",
  },
  {
    question: "Is this an official government portal?",
    answer:
      "No. Scheme Sahayak is a project implementation. Citizens should verify eligibility and submit applications through the official channels applicable to each scheme.",
  },
] as const;

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-900/20">
        <Landmark size={21} />
      </div>
      <div>
        <p className="text-[15px] font-extrabold tracking-tight text-slate-950">
          Scheme Sahayak
        </p>
        {!compact && (
          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-blue-700">
            Welfare assistance platform
          </p>
        )}
      </div>
    </div>
  );
}

export function PublicHomePage({ navigate }: { navigate: Navigate }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const goToSection = (id: string) => {
    setMobileOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-white text-slate-950">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 lg:px-8">
          <button onClick={() => goToSection("home")} aria-label="Go to homepage">
            <Brand />
          </button>
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
            {NAV_ITEMS.map(([label, id]) => (
              <button
                key={id}
                onClick={() => goToSection(id)}
                className="text-sm font-semibold text-slate-600 transition hover:text-blue-700"
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <button
              onClick={() => navigate("/citizen")}
              className="rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-50"
            >
              Citizen Portal
            </button>
            <button
              onClick={() => navigate("/officer/login")}
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
            >
              Officer Login
            </button>
          </div>
          <button
            onClick={() => setMobileOpen((open) => !open)}
            className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 lg:hidden"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-5 py-5 lg:hidden">
            <nav className="grid gap-2" aria-label="Mobile navigation">
              {NAV_ITEMS.map(([label, id]) => (
                <button
                  key={id}
                  onClick={() => goToSection(id)}
                  className="rounded-xl px-4 py-3 text-left text-sm font-semibold text-slate-700 hover:bg-blue-50"
                >
                  {label}
                </button>
              ))}
              <button
                onClick={() => navigate("/citizen")}
                className="mt-2 rounded-xl border border-blue-200 px-4 py-3 text-sm font-bold text-blue-700"
              >
                Citizen Portal
              </button>
              <button
                onClick={() => navigate("/officer/login")}
                className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white"
              >
                Officer Login
              </button>
            </nav>
          </div>
        )}
      </header>

      <main>
        <section id="home" className="relative overflow-hidden bg-[#061a3a] text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(37,99,235,.35),transparent_35%),radial-gradient(circle_at_15%_80%,rgba(14,165,233,.18),transparent_30%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-28">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-400/10 px-3 py-1.5 text-xs font-bold text-blue-100">
                <ShieldCheck size={14} />
                Transparent welfare application assistance
              </div>
              <h1 className="mt-7 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Clearer access to welfare schemes, from application to outcome.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
                Scheme Sahayak helps citizens understand application steps and enables officers
                to manage cases, identify recurring issues and resolve delays with accountability.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => navigate("/citizen")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-950/30 transition hover:bg-blue-500"
                >
                  Explore Citizen Portal <ArrowRight size={17} />
                </button>
                <button
                  onClick={() => navigate("/officer/login")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/15"
                >
                  <LockKeyhole size={17} /> Officer Login
                </button>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-slate-300">
                {["Transparent status visibility", "Accountable officer workflows", "No fabricated official claims"].map(
                  (item) => (
                    <span key={item} className="flex items-center gap-2">
                      <CheckCircle2 size={15} className="text-blue-300" /> {item}
                    </span>
                  ),
                )}
              </div>
            </div>
            <div className="rounded-[28px] border border-white/10 bg-white/[0.07] p-5 shadow-2xl backdrop-blur-sm sm:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-300">
                    Application journey
                  </p>
                  <p className="mt-2 text-xl font-bold">One clear workflow</p>
                </div>
                <Workflow size={28} className="text-blue-300" />
              </div>
              <div className="mt-7 space-y-3">
                {[
                  ["Application received", "Submitted information is ready for review"],
                  ["Eligibility assessment", "Required checks are clearly organized"],
                  ["Officer review", "Decisions and return reasons remain auditable"],
                  ["Status visibility", "Citizens and officers share a clearer view"],
                ].map(([title, description], index) => (
                  <div key={title} className="flex gap-4 rounded-2xl bg-white/[0.07] p-4">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-600 text-xs font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-bold">{title}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-300">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-blue-700">
                About Scheme Sahayak
              </p>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Built to improve clarity, transparency and response.
              </h2>
              <p className="mt-5 text-base leading-7 text-slate-600">
                Welfare applications often involve multiple documents, review stages and
                stakeholders. Scheme Sahayak organizes this journey so citizens receive clearer
                guidance and officers can manage cases with better context.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["Transparent", "Status and reason information is presented in a structured way."],
                ["Faster resolution", "Recurring issues and delayed cases are easier to identify."],
                ["Accountable", "Officer decisions and audit events remain connected to cases."],
                ["Accessible", "Responsive, keyboard-friendly interfaces support wider use."],
              ].map(([title, text]) => (
                <div key={title} className="rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <CheckCircle2 size={20} className="text-blue-600" />
                  <p className="mt-4 font-bold">{title}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="schemes" className="bg-slate-50 py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-blue-700">
                Available welfare schemes
              </p>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Designed around the schemes in the officer workspace.
              </h2>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {SCHEMES.map((scheme) => (
                <article key={scheme.title} className="rounded-[24px] border border-slate-200 bg-white p-7 shadow-sm">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-700">
                    <Landmark size={23} />
                  </div>
                  <h3 className="mt-6 text-xl font-bold">{scheme.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{scheme.description}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {scheme.tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600">
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-blue-700">
              Application process
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              A simple path with clear responsibility.
            </h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((step) => (
              <article key={step.number} className="relative rounded-[22px] border border-slate-200 p-6">
                <span className="text-3xl font-extrabold text-blue-100">{step.number}</span>
                <h3 className="mt-5 font-bold">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="features" className="bg-[#071a39] py-20 text-white lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-blue-300">
                  Platform features
                </p>
                <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Citizen clarity and officer intelligence in one platform.
                </h2>
                <p className="mt-5 text-sm leading-7 text-slate-300">
                  Citizen-facing guidance and officer review tools work toward the same goal:
                  fewer avoidable delays and more transparent application handling.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {FEATURES.map(({ icon: Icon, title, description }) => (
                  <article key={title} className="rounded-[22px] border border-white/10 bg-white/[0.06] p-6">
                    <Icon size={23} className="text-blue-300" />
                    <h3 className="mt-5 font-bold">{title}</h3>
                    <p className="mt-3 text-sm leading-6 text-slate-300">{description}</p>
                  </article>
                ))}
              </div>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              <article className="rounded-[24px] bg-blue-600 p-7">
                <UserRound size={24} />
                <h3 className="mt-5 text-xl font-bold">Citizen Portal</h3>
                <p className="mt-3 text-sm leading-6 text-blue-50">
                  Application guidance, eligibility information, document preparation and status
                  visibility are prepared for integration by the citizen portal team.
                </p>
                <button onClick={() => navigate("/citizen")} className="mt-6 inline-flex items-center gap-2 text-sm font-bold">
                  View citizen navigation <ArrowRight size={16} />
                </button>
              </article>
              <article className="rounded-[24px] border border-white/10 bg-white/[0.06] p-7">
                <LockKeyhole size={24} className="text-blue-300" />
                <h3 className="mt-5 text-xl font-bold">Officer Portal</h3>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Secure, backend-authorized workflows support application review, return reasons,
                  root-cause analysis, escalations and audit history.
                </p>
                <button onClick={() => navigate("/officer/login")} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-blue-300">
                  Open officer login <ArrowRight size={16} />
                </button>
              </article>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20 lg:px-8 lg:py-24">
          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-blue-700">
              Frequently asked questions
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight">What citizens and officers should know.</h2>
          </div>
          <div className="mt-10 space-y-3">
            {FAQS.map((faq) => (
              <details key={faq.question} className="group rounded-2xl border border-slate-200 bg-white p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">
                  {faq.question}
                  <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
                </summary>
                <p className="mt-4 text-sm leading-6 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="contact" className="bg-blue-50 py-16">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-5 lg:flex-row lg:items-center lg:px-8">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-blue-700">Contact</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Need officer access?</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
                Officer authentication is backend-authorized. Use the official officer login supplied
                by your department; demo access is available separately for hackathon demonstrations.
              </p>
            </div>
            <button
              onClick={() => navigate("/officer/login")}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20"
            >
              Go to Officer Login <ArrowRight size={17} />
            </button>
          </div>
        </section>
      </main>

      <footer className="bg-[#061a3a] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-[1fr_auto_auto] lg:px-8">
          <div>
            <Brand compact />
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
              A professional welfare application assistance and officer management platform.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-300">Navigate</p>
            <div className="mt-4 grid gap-3 text-sm text-slate-300">
              {NAV_ITEMS.map(([label, id]) => (
                <button key={id} onClick={() => goToSection(id)} className="text-left hover:text-white">
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-300">Portals</p>
            <div className="mt-4 grid gap-3 text-sm text-slate-300">
              <button onClick={() => navigate("/citizen")} className="text-left hover:text-white">Citizen Portal</button>
              <button onClick={() => navigate("/officer/login")} className="text-left hover:text-white">Officer Login</button>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-slate-500">
          Scheme Sahayak · Project implementation · Official scheme rules and channels remain authoritative.
        </div>
      </footer>
    </div>
  );
}
