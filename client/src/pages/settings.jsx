import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Camera, Pencil, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Avatar,
  EmptyState,
  ErrorNote,
  Field,
  PageHeader,
  Panel,
  SearchField,
  Segments,
  SkeletonRows,
} from "@/components/common";
import OfficeSelect from "@/components/officeSelect";
import { api, clearCache, useResource } from "@/lib/api";
import { useAuth } from "@/lib/authContext";
import { useFeedback } from "@/lib/feedbackContext";
import { plural } from "@/lib/format";
import { officeName, officeShort } from "@/lib/offices";

const EMPTY = [];

// Crop to a centered square and shrink to 256px so the upload stays small.
const resizeImage = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const min = Math.min(img.width, img.height);
      canvas
        .getContext("2d")
        .drawImage(img, (img.width - min) / 2, (img.height - min) / 2, min, min, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("That image couldn’t be read. Try a JPG or PNG."));
    img.src = url;
  });

function ProfilePanel() {
  const { user, setUser } = useAuth();
  const { toast } = useFeedback();

  const savePicture = async (getPicture, message) => {
    try {
      const data = await api("/api/auth/picture", { method: "POST", body: { picture: await getPicture() } });
      setUser((u) => ({ ...u, ...data }));
      toast(message);
    } catch (err) {
      toast(err.message, "error");
    }
  };

  return (
    <Panel className="p-6">
      <h2 className="font-display text-lg font-semibold">Profile</h2>
      <div className="mt-5 flex flex-wrap items-center gap-5">
        <Avatar name={user.name || user.email} src={user.picture} className="size-20 text-2xl" />
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <label className="cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-ring">
              <Camera /> {user.hasCustomPicture ? "Change photo" : "Add photo"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files[0];
                  e.target.value = "";
                  if (file) savePicture(() => resizeImage(file), "Photo saved");
                }}
              />
            </label>
          </Button>
          {user.hasCustomPicture ? (
            <Button variant="ghost" onClick={() => savePicture(() => "", "Photo removed")}>
              Remove photo
            </Button>
          ) : null}
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-[6rem_1fr] gap-y-3 border-t pt-5 text-sm">
        <dt className="text-muted-foreground">Name</dt>
        <dd className="wrap-break-word">{user.name || "Not set"}</dd>
        <dt className="text-muted-foreground">Email</dt>
        <dd className="wrap-anywhere">{user.email}</dd>
        <dt className="text-muted-foreground">Office</dt>
        <dd>{officeName(user.office) || "Not set"}</dd>
        <dt className="text-muted-foreground">Role</dt>
        <dd className="capitalize">{user.role}</dd>
      </dl>
      <p className="mt-5 text-sm text-muted-foreground">An admin can change your name, office and role.</p>
    </Panel>
  );
}

function PasswordPanel() {
  const { toast } = useFeedback();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const field = (name, autoComplete) => ({
    id: name,
    name,
    autoComplete,
    type: show ? "text" : "password",
    value: form[name],
    onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
  });

  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) return setError("The two new passwords don’t match.");
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/password", {
        method: "POST",
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      toast("Password saved. Sign in again with the new one.");
      clearCache();
      window.setTimeout(() => {
        window.location.href = "/";
      }, 1500);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Panel className="p-6">
      <h2 className="font-display text-lg font-semibold">Password</h2>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <ErrorNote error={error} />
        <Field label="Current password" htmlFor="currentPassword" hint="Leave blank if you’ve only used Google to sign in.">
          <Input {...field("currentPassword", "current-password")} />
        </Field>
        <Field label="New password" htmlFor="newPassword" hint="At least 8 characters.">
          <Input {...field("newPassword", "new-password")} required minLength={8} />
        </Field>
        <Field label="Repeat new password" htmlFor="confirm">
          <Input {...field("confirm", "new-password")} required />
        </Field>
        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={show}
            onChange={(e) => setShow(e.target.checked)}
            className="size-4 accent-[var(--color-primary)]"
          />
          Show passwords
        </label>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save password"}
        </Button>
      </form>
    </Panel>
  );
}

// Add a user, or change an existing one's name, office and role.
function UserForm({ person, onClose, onSaved }) {
  const [form, setForm] = useState({
    email: person?.email ?? "",
    name: person?.name ?? "",
    office: person?.office ?? "",
    role: person?.role ?? "staff",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (changes) => setForm((f) => ({ ...f, ...changes }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.office) return setError("Choose an office.");
    setBusy(true);
    setError("");
    try {
      onSaved(
        await api(`/api/users${person ? `/${person.id}` : ""}`, { method: person ? "PATCH" : "POST", body: form }),
      );
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{person ? `Edit ${person.name || person.email}` : "Add user"}</DialogTitle>
        <DialogDescription>
          {person ? person.email : "They’ll get an email invitation and sign in with Google using this address."}
        </DialogDescription>
      </DialogHeader>
      <ErrorNote error={error} />
      {person ? (
        <Field label="Name" htmlFor="user-name">
          <Input id="user-name" autoComplete="off" value={form.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
      ) : (
        <Field label="Google email" htmlFor="user-email">
          <Input
            id="user-email"
            type="email"
            required
            autoComplete="off"
            spellCheck={false}
            placeholder="name@buksu.edu.ph"
            value={form.email}
            onChange={(e) => set({ email: e.target.value })}
          />
        </Field>
      )}
      <Field label="Office" htmlFor="user-office">
        <OfficeSelect id="user-office" value={form.office} onChange={(office) => set({ office })} />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Role</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            ["staff", "Staff", "Sends files and adds events for their office"],
            ["admin", "Admin", "Reviews files, requests documents, manages users"],
          ].map(([value, label, detail]) => (
            <label
              key={value}
              className="flex cursor-pointer gap-3 rounded-md border border-input p-3 text-sm has-checked:border-primary has-checked:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="role"
                value={value}
                checked={form.role === value}
                onChange={() => set({ role: value })}
                className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]"
              />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="text-[13px] text-muted-foreground">{detail}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {person ? (busy ? "Saving…" : "Save changes") : busy ? "Adding…" : "Add user"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function UsersPanel() {
  const { user: me, setUser } = useAuth();
  const { toast, confirm } = useFeedback();
  const { data, loading, error, setData, reload } = useResource("/api/users");
  const [params] = useSearchParams();
  const [search, setSearch] = useState(() => params.get("q") ?? "");
  const [dialog, setDialog] = useState({ open: false, person: null });

  const query = search.trim().toLowerCase();
  const people = (data ?? EMPTY).filter(
    (u) => !query || [u.name, u.email, u.office].some((f) => f?.toLowerCase().includes(query)),
  );

  const remove = async (u) => {
    const ok = await confirm({
      title: `Remove ${u.name || u.email}?`,
      description: "They won’t be able to sign in anymore. Files and announcements they posted stay.",
      action: "Remove user",
    });
    if (!ok) return;
    try {
      await api(`/api/users/${u.id}`, { method: "DELETE" });
      setData((list) => list.filter((x) => x.id !== u.id));
      toast("User removed");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const saved = (row) => {
    if (dialog.person) {
      setData((list) => list.map((x) => (x.id === row.id ? { ...x, ...row } : x)));
      if (row.id === me.id) setUser((u) => ({ ...u, name: row.name, office: row.office, role: row.role }));
      return toast("Changes saved");
    }
    setData((list) => [row, ...(list ?? EMPTY)]);
    if (row.emailSent === false)
      toast("User added, but the invitation email didn’t send. Tell them to sign in with Google.", "error");
    else toast(`Invitation sent to ${row.email}`);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <SearchField label="Search users" value={search} onChange={setSearch} />
        <Button onClick={() => setDialog({ open: true, person: null })}>
          <UserPlus /> Add user
        </Button>
      </div>
      <ErrorNote error={error} onRetry={reload} />
      <Panel>
        {loading ? (
          <SkeletonRows rows={5} />
        ) : people.length === 0 ? (
          <EmptyState title="No users match">Try a name, email or office.</EmptyState>
        ) : (
          <>
            <p className="border-b px-5 py-3 text-sm text-muted-foreground">{plural(people.length, "user")}</p>
            <ul className="divide-y">
              {people.map((u) => (
                <li key={u.id} className="flex items-center gap-4 px-5 py-3">
                  <Avatar name={u.name || u.email} src={u.picture} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {u.name || u.email}
                      {u.id === me.id ? <span className="font-normal text-muted-foreground"> (you)</span> : null}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {u.name ? u.email : "Hasn’t signed in yet"}
                      <span className="sm:hidden">, {officeShort(u.office)}</span>
                    </p>
                  </div>
                  <span className="hidden w-28 text-sm sm:block">{officeShort(u.office)}</span>
                  <span className="hidden w-16 text-sm capitalize sm:block">{u.role}</span>
                  <span className="hidden w-16 text-sm text-muted-foreground md:block">
                    {u.status === "invited" ? "Invited" : "Active"}
                  </span>
                  <div className="flex w-20 justify-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${u.name || u.email}`}
                      onClick={() => setDialog({ open: true, person: u })}
                    >
                      <Pencil />
                    </Button>
                    {u.id !== me.id ? (
                      <Button variant="ghost" size="icon" aria-label={`Remove ${u.name || u.email}`} onClick={() => remove(u)}>
                        <Trash2 />
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>
      <Dialog open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}>
        <DialogContent>
          <UserForm
            person={dialog.person}
            onClose={() => setDialog((d) => ({ ...d, open: false }))}
            onSaved={saved}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";
  const [params, setParams] = useSearchParams();
  const tab = isAdmin && params.get("tab") === "users" ? "users" : "account";

  return (
    <>
      <PageHeader title="Settings" />
      {isAdmin ? (
        <Segments
          label="Settings section"
          className="w-fit"
          value={tab}
          onChange={(value) => setParams(value === "users" ? { tab: value } : {}, { replace: true })}
          options={[
            { value: "account", label: "Your account" },
            { value: "users", label: "Users" },
          ]}
        />
      ) : null}
      {tab === "users" ? (
        <UsersPanel />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <ProfilePanel />
          <PasswordPanel />
        </div>
      )}
    </>
  );
}
