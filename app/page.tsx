import { BRAND_NAME } from "@/lib/constants";
import Link from "next/link";

const DASHBOARD_PREVIEW_SRC =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAGzclGnXeWg53TWoWGuDdUyXsInnVOSzjH_Lnn25jvu_pgtoEJFR8m9d80E_dqPXWcZQ2ELb6O0rmiDa4GQj1nuLkyNSDwVSws4L0g2WL2NwtF0aHEDYv5B6wPNL8OROTi8rra5gyq4W7iprBvPLgjT9QGttw2sncWR54SK1zce4VoyGXD-ZRriCc4CTxvthbqkYmcI3Xq01QsPr2-m41d8ipgTsI0TzGgseXuFpTjUl1b4vM8gMB83EhjwgvK8GjZB2j9CHAQFiI";

const FEATURES = [
  {
    icon: "shield_person",
    title: "Role-based access",
    description:
      "Granular permissions for principals, teachers, and staff to ensure secure and appropriate data visibility across your institution.",
  },
  {
    icon: "person_add",
    title: "Simple onboarding",
    description:
      "Invite staff and parents rapidly with secure, limited-use codes. Reduce administrative overhead during enrollment periods.",
  },
  {
    icon: "groups",
    title: "Student management",
    description:
      "Keep enrollment, academic records, and family communications organized in one centralized, easily searchable directory.",
  },
] as const;

function MaterialIcon({
  name,
  size = 24,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`material-symbols-outlined ${className ?? ""}`}
      style={{ fontSize: size }}
      aria-hidden
    >
      {name}
    </span>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-surface text-on-surface antialiased">
      <header className="sticky top-0 z-50 flex h-16 w-full items-center justify-between bg-tertiary-container px-container-padding">
        <Link
          href="/"
          className="text-xl font-semibold tracking-tight text-primary-fixed"
        >
          {BRAND_NAME}
        </Link>

        <nav className="hidden items-center gap-element-gap-md md:flex">
          <Link
            href="/platform-admin"
            className="text-sm text-primary-fixed transition-colors hover:text-white"
          >
            Platform admin
          </Link>
          <Link
            href="/login"
            className="text-sm text-outline transition-colors hover:text-white"
          >
            Sign in
          </Link>
          <Link
            href="/register-school"
            className="ml-4 rounded border border-outline-variant/30 bg-primary-container px-4 py-2 text-xs font-semibold tracking-wide text-white shadow-sm transition-colors hover:bg-tertiary"
          >
            Get started
          </Link>
        </nav>

        <div className="flex items-center gap-3 md:hidden">
          <Link
            href="/login"
            className="text-sm text-outline transition-colors hover:text-white"
          >
            Sign in
          </Link>
          <Link
            href="/register-school"
            className="rounded border border-outline-variant/30 bg-primary-container px-3 py-1.5 text-xs font-semibold tracking-wide text-white shadow-sm transition-colors hover:bg-tertiary"
          >
            Get started
          </Link>
        </div>
      </header>

      <main>
        <section className="bg-surface-container-low px-container-padding pb-32 pt-24 text-center">
          <div className="mx-auto flex max-w-4xl flex-col items-center">
            <h1 className="mb-6 text-4xl font-bold leading-tight tracking-tight text-on-surface">
              Streamline your{" "}
              <span className="text-primary-container">school</span> operations
            </h1>
            <p className="mx-auto mb-10 max-w-2xl text-base leading-6 text-on-surface-variant">
              Roles, invites, student records, and approvals — built for
              principals, staff, and families on one secure workspace.
            </p>
            <div className="flex w-full flex-col items-center justify-center gap-4 sm:w-auto sm:flex-row">
              <Link
                href="/register-school"
                className="landing-cta landing-cta--primary flex w-full items-center justify-center gap-2 rounded px-6 py-3 text-xs font-semibold tracking-wide shadow-sm transition-colors sm:w-auto"
              >
                <MaterialIcon name="bolt" size={18} className="text-inherit" />
                Register your school
              </Link>
              <Link
                href="/register-with-code"
                className="landing-cta landing-cta--secondary flex w-full items-center justify-center gap-2 rounded px-6 py-3 text-xs font-semibold tracking-wide shadow-sm transition-colors sm:w-auto"
              >
                <MaterialIcon name="search" size={18} className="text-inherit" />
                Have an invite code?
              </Link>
            </div>
          </div>
        </section>

        <section className="bg-surface px-container-padding py-24">
          <div className="mx-auto max-w-6xl">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              {FEATURES.map((feature) => (
                <article
                  key={feature.title}
                  className="rounded border border-outline-variant bg-surface-container-lowest p-8 transition-shadow hover:shadow-md"
                >
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded bg-surface-container">
                    <MaterialIcon
                      name={feature.icon}
                      className="text-on-surface"
                    />
                  </div>
                  <h3 className="mb-3 text-xl font-semibold text-on-surface">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-5 text-on-surface-variant">
                    {feature.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-surface px-container-padding pb-24">
          <div className="mx-auto max-w-5xl overflow-hidden rounded-xl border border-outline-variant shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt="SchoolHub Dashboard Preview"
              className="h-auto w-full object-cover"
              src={DASHBOARD_PREVIEW_SRC}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
