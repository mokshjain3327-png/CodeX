import { ArrowLeft, Landmark, UserRound } from "lucide-react";

type Navigate = (path: string, replace?: boolean) => void;

export function CitizenPortalPlaceholderPage({ navigate }: { navigate: Navigate }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#061a3a] px-5 text-white">
      <div className="w-full max-w-xl rounded-[28px] border border-white/10 bg-white/[0.07] p-8 text-center shadow-2xl">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-600">
          <UserRound size={26} />
        </div>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-blue-300">
          Citizen Portal navigation
        </p>
        <h1 className="mt-3 text-3xl font-extrabold">Integration prepared</h1>
        <p className="mt-4 text-sm leading-7 text-slate-300">
          The Citizen Portal is implemented by the other team member. This route is reserved
          for integration and does not claim to provide citizen workflows yet.
        </p>
        <button
          onClick={() => navigate("/")}
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold"
        >
          <ArrowLeft size={16} /> Back to Scheme Sahayak
        </button>
        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Landmark size={14} /> Scheme Sahayak project
        </div>
      </div>
    </main>
  );
}
