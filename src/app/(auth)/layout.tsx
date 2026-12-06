import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-surface">
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-primary-container p-10 lg:flex xl:p-14">
        <Link href="/" className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-xl font-black text-on-primary shadow-e2">
            7
          </span>
          <span className="text-base font-semibold text-on-primary-container">创客七户社</span>
        </Link>

        <p className="relative text-sm text-on-primary-container/70">
          © {new Date().getFullYear()} 创客七户社
        </p>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-[420px]">
          <Link href="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-lg font-black text-on-primary">
              7
            </span>
            <span className="text-sm font-semibold text-on-surface">创客七户社</span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
