import {
  CalendarDays,
  Cookie,
  Database,
  FileText,
  LockKeyhole,
  Megaphone,
  Scale,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader, Panel } from "@/components/common";
import packageJson from "../../package.json";

const features = [
  {
    icon: FileText,
    title: "Documents",
    description: "Upload, preview, review and track office documents in Google Drive.",
  },
  {
    icon: CalendarDays,
    title: "Schedules",
    description: "Create office events and connect Google Calendar for event synchronization.",
  },
  {
    icon: Megaphone,
    title: "Announcements",
    description: "Publish office news, reminders and files for the portal community.",
  },
];

const stack = [
  ["Frontend", "React, Vite and React Router"],
  ["Interface", "Tailwind CSS and Radix UI"],
  ["Backend", "Node.js and Express"],
  ["Database", "MongoDB and Mongoose"],
  ["Integrations", "Google Drive and Google Calendar"],
];

const policies = [
  {
    icon: LockKeyhole,
    title: "Privacy notice",
    description:
      "The portal processes account details, office information, profile photos, documents, comments and activity needed to provide its services. Personal information may be handled by the authorized OVPCASSS office and university administrators.",
  },
  {
    icon: Scale,
    title: "Terms of use",
    description:
      "Use the portal only for authorized OVPCASSS work. Users are responsible for their account, submitted documents and actions performed under their session. Do not upload confidential material without approval or use the portal for unrelated, unlawful or deceptive activity.",
  },
  {
    icon: Cookie,
    title: "Cookie and session policy",
    description:
      "The portal uses a strictly necessary HttpOnly session cookie to keep users signed in and protect portal requests. Google authentication and reCAPTCHA may set or process third-party cookies or security identifiers.",
  },
  {
    icon: Database,
    title: "Data retention",
    description:
      "Approved and rejected documents, comments, requests and account records may be retained for university records and operational review. Retention periods and removal requests should follow OVPCASSS and BukSU information-management policies.",
  },
  {
    icon: ShieldCheck,
    title: "Security reporting",
    description:
      "Report suspected unauthorized access, lost accounts or exposed records to the OVPCASSS system administrator immediately. Do not test security controls beyond an authorized test or share sensitive records through unapproved channels.",
  },
  {
    icon: UserRoundCheck,
    title: "Account responsibility",
    description:
      "Administrators may manage names, offices and roles. Keep sign-in details secure, sign out on shared devices and report account changes or misuse. Role permissions do not grant authority to copy, disclose or delete records outside assigned duties.",
  },
  {
    icon: Scale,
    title: "License",
    description:
      "Copyright (c) 2026 Bukidnon State University / OVPCASSS. All rights reserved. The OVPCASSS Portal and source code are proprietary and may be used only by authorized OVPCASSS and BukSU personnel. Copying, modification, distribution, publication, sublicensing, sale or hosting requires prior written authorization. Third-party dependencies remain subject to their respective licenses.",
  },
];

export default function About() {
  return (
    <>
      <PageHeader
        title="About"
        description="One connected workspace for OVPCASSS offices and their document, schedule and announcement workflows."
      />

      <Panel className="overflow-hidden">
        <div className="grid gap-6 p-6 md:grid-cols-[1fr_12rem] md:p-8">
          <div>
            <p className="text-sm font-semibold tracking-wide text-rust uppercase">OVPCASSS Portal</p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-semibold leading-tight sm:text-3xl">
              One place for office work and shared records
            </h2>
            <p className="mt-4 max-w-[68ch] leading-7 text-muted-foreground">
              The portal brings common office tasks into one system for the Office of the Vice President for
              Culture, Arts, Sports and Student Services at Bukidnon State University. It reduces the need
              to move between separate document storage, messaging and calendar tools.
            </p>
          </div>
          <div className="rounded-lg border bg-muted/40 p-5">
            <p className="text-sm text-muted-foreground">Application version</p>
            <p className="mt-1 font-display text-2xl font-semibold">{packageJson.version}</p>
            <div className="mt-4 flex flex-col items-start gap-2 text-sm font-medium">
              <Link to="/guide" className="text-rust hover:underline">Open user guide</Link>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Active development</p>
          </div>
        </div>
      </Panel>

      <section aria-labelledby="features-heading">
        <h2 id="features-heading" className="mb-4 font-display text-xl font-semibold">
          Portal features
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <Panel key={title} className="p-5 transition-transform hover:-translate-y-0.5">
              <Icon aria-hidden="true" strokeWidth={1.7} className="size-6 text-rust" />
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </Panel>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel className="p-6">
          <h2 className="font-display text-lg font-semibold">Technology</h2>
          <dl className="mt-5 divide-y">
            {stack.map(([area, value]) => (
              <div key={area} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[8rem_1fr]">
                <dt className="text-sm text-muted-foreground">{area}</dt>
                <dd className="text-sm font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel className="p-6">
          <ShieldCheck aria-hidden="true" strokeWidth={1.7} className="size-6 text-rust" />
          <h2 className="mt-4 font-display text-lg font-semibold">Development status</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Core workflows are available. Authentication and role-based access controls exist, but security
            implementation and hardening are not complete. Remaining safeguards are needed before production
            use with sensitive information.
          </p>
          <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">
            Student-developed with BukSU OVPCASSS, with students contributing to design and development
            and the office providing the service context.
          </p>
        </Panel>
      </div>

      <section aria-labelledby="policies-heading">
        <h2 id="policies-heading" className="mb-4 font-display text-xl font-semibold">
          Privacy and use policies
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {policies.map(({ icon: Icon, title, description }) => (
            <Panel key={title} className="p-5">
              <div className="flex gap-3">
                <Icon aria-hidden="true" strokeWidth={1.7} className="mt-0.5 size-5 shrink-0 text-rust" />
                <div>
                  <h3 className="font-display text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
                </div>
              </div>
            </Panel>
          ))}
        </div>
      </section>
    </>
  );
}
