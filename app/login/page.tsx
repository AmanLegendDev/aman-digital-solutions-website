"use client";

import Image from "next/image";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowUpRight, Eye, EyeOff, Loader2, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signIn("credentials", { email: email.trim(), password, redirect: false });
      if (!result || result.error) {
        setError("The email or password doesn't match. Please try again.");
        return;
      }
      router.replace("/admin/dashboard");
      router.refresh();
    } catch {
      setError("We couldn't sign you in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative isolate flex min-h-screen overflow-hidden bg-[#050607] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#FFC400]/[0.07] blur-[150px]" />
        <div className="absolute -bottom-52 -right-32 h-[620px] w-[620px] rounded-full bg-[#1E5A73]/[0.13] blur-[160px]" />
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)", backgroundSize: "64px 64px" }} />
      </div>

      <div className="relative mx-auto grid min-h-screen w-full max-w-[1440px] items-center gap-12 px-5 py-8 sm:px-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-16">
        <section className="hidden max-w-2xl lg:block">
          <Link href="/" className="inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]">
            <Image src="/logo.png" alt="Aman Digital Solutions" width={190} height={58} priority className="h-12 w-auto object-contain" />
          </Link>
          <div className="mt-20 inline-flex items-center gap-2 rounded-full border border-[#FFC400]/20 bg-[#FFC400]/[0.06] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFD65A]">
            <Sparkles size={13} /> Private workspace
          </div>
          <h1 className="mt-7 max-w-xl text-5xl font-semibold leading-[1.02] tracking-[-0.06em] xl:text-6xl">
            Your work.<br /><span className="text-[#FFC400]">Your command.</span>
          </h1>
          <p className="mt-6 max-w-lg text-sm leading-7 text-white/45">
            A focused workspace to manage projects, content and client conversations at Aman Digital Solutions.
          </p>
          <div className="mt-12 flex items-center gap-3 text-xs text-white/40">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.035] text-[#FFC400]"><ShieldCheck size={17} /></span>
            Secure administrator access
          </div>
        </section>

        <section className="mx-auto w-full max-w-[460px]">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Image src="/logo.png" alt="Aman Digital Solutions" width={160} height={48} priority className="h-10 w-auto object-contain" />
            <Link href="/" aria-label="Back to website" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:border-[#FFC400]/40 hover:text-[#FFC400]"><ArrowLeft size={17} /></Link>
          </div>
          <div className="rounded-[30px] border border-white/[0.09] bg-[#0B0D10]/90 p-6 shadow-[0_30px_100px_rgba(0,0,0,0.55)] backdrop-blur-2xl sm:p-9">
            <div className="mb-8">
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl border border-[#FFC400]/25 bg-[#FFC400]/[0.08] text-[#FFC400]"><LockKeyhole size={21} /></div>
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#FFC400]">Aman Digital Solutions</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.045em]">Welcome back.</h2>
              <p className="mt-2 text-sm leading-6 text-white/45">Sign in to continue to your admin workspace.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="mb-2 block text-[11px] font-semibold text-white/70">Email address</label>
                <input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} className="h-12 w-full rounded-xl border border-white/10 bg-black/35 px-4 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-[#FFC400]/55 focus:ring-2 focus:ring-[#FFC400]/10" placeholder="you@company.com" />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between"><label htmlFor="password" className="text-[11px] font-semibold text-white/70">Password</label><span className="text-[10px] text-white/30">Private access</span></div>
                <div className="relative">
                  <input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required className="h-12 w-full rounded-xl border border-white/10 bg-black/35 px-4 pr-12 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-[#FFC400]/55 focus:ring-2 focus:ring-[#FFC400]/10" placeholder="Enter your password" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-white/35 transition hover:text-[#FFC400]"><Eye size={17} className={showPassword ? "hidden" : "block"} /><EyeOff size={17} className={showPassword ? "block" : "hidden"} /></button>
                </div>
              </div>
              {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-xs leading-5 text-red-300">{error}</p>}
              <button type="submit" disabled={loading} className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FFC400] px-5 text-sm font-bold text-[#111] shadow-[0_8px_30px_rgba(255,196,0,0.12)] transition hover:-translate-y-0.5 hover:bg-[#FFD43B] disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? <Loader2 size={17} className="animate-spin" /> : <>Enter workspace <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></>}
              </button>
            </form>
            <div className="mt-7 flex items-center justify-between border-t border-white/[0.07] pt-5 text-[10px] text-white/30">
              <span>Protected administrator sign-in</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Secure</span>
            </div>
          </div>
          <Link href="/" className="mx-auto mt-6 flex w-fit items-center gap-2 text-[11px] text-white/35 transition hover:text-[#FFC400]"><ArrowLeft size={13} /> Back to Aman Digital Solutions</Link>
        </section>
      </div>
    </main>
  );
}
