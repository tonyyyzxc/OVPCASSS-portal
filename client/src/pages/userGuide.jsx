import { useEffect } from "react";
import {
  CalendarDays,
  FileText,
  LockKeyhole,
  Megaphone,
  Settings,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";
import { PageHeader, Panel } from "@/components/common";

const sections = [
  {
    id: "access",
    title: "Access and sign-in",
    icon: LockKeyhole,
    intro: "An administrator must invite your account before you can sign in.",
    steps: [
      "Open the portal address provided by OVPCASSS.",
      "Use Google sign-in with the Google account that belongs to your invited email address.",
      "For password sign-in, enter your invited email and password, then complete reCAPTCHA.",
      "Accounts cannot be created from the sign-in page.",
    ],
  },
  {
    id: "dashboard",
    title: "Dashboard",
    icon: ShieldCheck,
    intro: "The dashboard shows work that may require your attention.",
    steps: [
      "Review document requests, documents waiting for review and office progress.",
      "Open pinned announcements for important office notices.",
      "Use the upcoming-events list to find scheduled work.",
    ],
  },
  {
    id: "documents",
    title: "Documents",
    icon: FileText,
    intro: "The Documents page is the record of uploaded office files.",
    steps: [
      "Search documents and filter by office or status.",
      "Open a document to view its preview, details and comments.",
      "Open the file in Google Drive when full-size access is needed.",
      "Staff can upload files for their own office. Administrators can review documents across offices.",
    ],
  },
  {
    id: "upload",
    title: "Upload a document",
    icon: Upload,
    intro: "Submit a file to a document request or shared office records.",
    steps: [
      "Select Upload document.",
      "Choose the related request when one is available.",
      "Add an optional note describing the file.",
      "Select the file and confirm the upload.",
      "Keep files at 25 MB or less.",
    ],
  },
  {
    id: "review",
    title: "Review a document",
    icon: ShieldCheck,
    intro: "Administrators decide whether a submitted document is approved or needs revision.",
    steps: [
      "Open the document from the Documents page.",
      "Read the preview and any comments.",
      "Choose Approve, Reject or Return to Pending.",
      "Add a comment when revision details need to be communicated.",
      "Review actions record the reviewer and review date.",
    ],
  },
  {
    id: "announcements",
    title: "Announcements",
    icon: Megaphone,
    intro: "Announcements share news and notices across the portal.",
    steps: [
      "Search announcements or filter them by office.",
      "Select New announcement to write a post.",
      "Add rich text and up to five file attachments.",
      "Administrators can pin important announcements.",
      "Authors and administrators can edit or delete eligible announcements.",
    ],
  },
  {
    id: "schedule",
    title: "Schedule",
    icon: CalendarDays,
    intro: "Use the schedule to coordinate office events.",
    steps: [
      "Switch between month, week, day and list views.",
      "Select Add event and enter the title, office, time and optional description.",
      "Choose a color and add tags when needed.",
      "Staff can edit or delete events they created for their own office.",
      "Administrators can manage portal events.",
    ],
  },
  {
    id: "settings",
    title: "Profile and password",
    icon: Settings,
    intro: "Your profile and sign-in settings are available from Settings.",
    steps: [
      "Add or replace a profile photo, or remove a custom photo.",
      "Review your name, email, office and role.",
      "Change a password using the current password.",
      "Google-only accounts may leave the current-password field blank.",
      "Saving a new password signs the account out for a fresh sign-in.",
    ],
  },
  {
    id: "users",
    title: "Manage users",
    icon: Users,
    intro: "User administration is available to administrators.",
    steps: [
      "Open Settings and choose Add user.",
      "Enter the invited Google email address.",
      "Choose the office and Staff or Admin role.",
      "Edit a user's name, office or role from the user list.",
      "Review record ownership before removing a user.",
      "Administrators cannot remove their own account.",
    ],
  },
];

export default function UserGuide() {
  useEffect(() => {
    document.title = "User guide | OVPCASSS";
  }, []);

  return (
    <div className="guide-page">
      <PageHeader
        title="User guide"
        description="How to sign in and use documents, requests, announcements, schedules and account settings."
      />

      <div className="guide-layout">
        <nav aria-label="User guide sections" className="guide-toc">
          <p>Guide contents</p>
          {sections.map((section) => (
            <a key={section.id} href={`#${section.id}`}>
              {section.title}
            </a>
          ))}
        </nav>

        <div className="guide-content">
          {sections.map(({ id, title, icon: Icon, intro, steps }) => (
            <section id={id} key={id} className="guide-section">
              <div className="guide-heading">
                <Icon aria-hidden="true" />
                <h2>{title}</h2>
              </div>
              <p className="guide-intro">{intro}</p>
              <ol className="guide-steps">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          ))}

          <Panel className="guide-support">
            <ShieldCheck aria-hidden="true" />
            <div>
              <h2>Report account or security problems</h2>
              <p>
                Contact the OVPCASSS system administrator for a lost account, suspected unauthorized
                access or exposed records.
              </p>
            </div>
          </Panel>
        </div>
      </div>

      <style>{`
        .guide-layout {
          display: grid;
          grid-template-columns: 180px minmax(0, 1fr);
          gap: 28px;
          align-items: start;
        }
        .guide-toc {
          position: sticky;
          top: 8px;
          display: flex;
          flex-direction: column;
          border-left: 1px solid var(--color-border);
          padding-left: 16px;
        }
        .guide-toc p {
          margin: 0 0 8px;
          color: var(--color-muted-foreground);
          font-size: 12px;
          font-weight: 700;
          letter-spacing: .08em;
          text-transform: uppercase;
        }
        .guide-toc a {
          min-height: 38px;
          display: flex;
          align-items: center;
          color: var(--color-muted-foreground);
          font-size: 13px;
        }
        .guide-toc a:hover { color: var(--color-rust); }
        .guide-content { display: grid; gap: 12px; min-width: 0; }
        .guide-section {
          scroll-margin-top: 24px;
          border: 1px solid var(--color-border);
          border-radius: 8px;
          background: var(--color-card);
          padding: 22px 24px;
        }
        .guide-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          color: var(--color-rust);
        }
        .guide-heading svg { width: 19px; height: 19px; }
        .guide-heading h2 {
          margin: 0;
          color: var(--color-foreground);
          font-family: var(--font-display);
          font-size: 21px;
        }
        .guide-intro {
          margin: 10px 0 0;
          color: var(--color-muted-foreground);
          line-height: 1.65;
        }
        .guide-steps {
          margin: 14px 0 0 20px;
          padding: 0;
          line-height: 1.7;
        }
        .guide-steps li { padding: 2px 0; }
        .guide-support {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          padding: 20px 24px;
        }
        .guide-support > svg {
          width: 20px;
          height: 20px;
          flex: 0 0 auto;
          color: var(--color-rust);
        }
        .guide-support h2 {
          margin: 0;
          font-family: var(--font-display);
          font-size: 18px;
        }
        .guide-support p {
          margin: 5px 0 0;
          color: var(--color-muted-foreground);
          font-size: 14px;
          line-height: 1.6;
        }
        @media (max-width: 800px) {
          .guide-layout { grid-template-columns: 1fr; }
          .guide-toc { display: none; }
        }
        @media (max-width: 640px) {
          .guide-section { padding: 18px 16px; }
          .guide-steps { margin-left: 18px; }
        }
      `}</style>
    </div>
  );
}
