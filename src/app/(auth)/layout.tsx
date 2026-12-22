import Link from "next/link";
import { BrandLockup } from "@/components/brand";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* left — brand / story */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[oklch(0.21_0.008_70)] p-10 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, var(--color-primary) 0, transparent 40%), radial-gradient(circle at 80% 70%, var(--color-info) 0, transparent 45%)",
          }}
        />
        <Link href="/login" className="relative">
          <BrandLockup />
        </Link>

        <div className="relative max-w-md space-y-6">
          <h1 className="font-heading text-4xl font-semibold leading-tight tracking-tight">
            Every lead, scored and routed the moment it lands.
          </h1>
          <p className="text-base/relaxed text-white/70">
            Lancemart Reality unifies 99acres, MagicBricks, Meta and your website
            into one pipeline — with AI scoring, smart assignment and compliance
            built in.
          </p>
          <div className="flex gap-8 pt-2">
            {[
              { k: "< 60s", v: "Speed to lead" },
              { k: "7 sources", v: "Unified inbox" },
              { k: "100%", v: "Consent logged" },
            ].map((s) => (
              <div key={s.v}>
                <div className="font-heading text-2xl font-semibold text-primary">
                  {s.k}
                </div>
                <div className="text-xs text-white/55">{s.v}</div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-white/45">
          © {new Date().getFullYear()} Lancemart Reality. Built for Indian real
          estate.
        </p>
      </div>

      {/* right — form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <BrandLockup />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
