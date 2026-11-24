import { useState, useEffect, useRef } from "react";
import {
  Camera,
  Trash2,
  Lock,
  Eye,
  EyeOff,
  User,
  Users,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Skeleton, StreakBar } from "../components/loading";
import { useAuth } from "../lib/authContext";

const API_URL = import.meta.env.VITE_API_URL;

const officeOptions = [
  {
    acronym: "OVPCASSS",
    name: "Office of the Vice President for Culture, Arts, Sports, and Student Services",
    value: "OVPCASSS",
  },
  {
    acronym: "CASDevU",
    name: "Culture and the Arts, Sports Development Unit (CASDevU)",
  },
  {
    acronym: "ISPS",
    name: "Institutional Student Programs and Services (ISPS)",
  },
  {
    acronym: "SLeDevU",
    name: "Student Leadership and Development Unit (SLeDevU)",
  },
  {
    acronym: "SWEU",
    name: "Student Welfare and Engagement Unit (SWEU)",
  },
  { acronym: "MU", name: "Medical Unit" },
  { acronym: "DU", name: "Dental Unit" },
  { acronym: "DORM", name: "Dormitory" },
];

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
      const sx = (img.width - min) / 2;
      const sy = (img.height - min) / 2;
      canvas
        .getContext("2d")
        .drawImage(img, sx, sy, min, min, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = reject;
    img.src = url;
  });

export default function Settings() {
  const { user: authUser, setUser } = useAuth();
  const user = authUser || {};

  const [activeTab, setActiveTab] = useState("profile");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pictureError, setPictureError] = useState("");
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const usersHasLoadedRef = useRef(false);
  const [usersError, setUsersError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newUser, setNewUser] = useState({
    email: "",
    office: "",
    role: "staff",
  });

  const initials = (user.name || user.email || "?")[0].toUpperCase();
  // True only for a photo the user uploaded (not the Google fallback).
  // Older saved sessions don't have the flag, so fall back to "has a picture".
  const hasCustom = user.hasCustomPicture ?? !!user.picture;
  const isAdmin = user.role === "admin";

  // Load the user list whenever the Users tab is opened.
  useEffect(() => {
    if (activeTab !== "users") return;
    const load = async () => {
      if (!usersHasLoadedRef.current) setUsersLoading(true);
      setUsersError("");
      try {
        const res = await fetch(`${API_URL}/api/users`, {
          credentials: "include",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not load users");
        setUsers(data);
      } catch (err) {
        console.error(err);
        setUsersError(err.message || "Could not load users");
      } finally {
        setUsersLoading(false);
        usersHasLoadedRef.current = true;
        setUsersLoaded(true);
      }
    };
    load();
  }, [activeTab]);

  // Save the new picture state and tell the rest of the app (top bar) without a page reload.
  const applyPicture = (data) => {
    const next = {
      ...user,
      picture: data.picture,
      hasCustomPicture: data.hasCustomPicture,
    };
    setUser(next);
  };

  const handlePicture = async (e) => {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;
    setPictureError("");

    try {
      const picture = await resizeImage(file);
      const res = await fetch(`${API_URL}/api/auth/picture`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ picture }),
      });
      const data = await res.json();

      if (!res.ok) {
        setPictureError(data.error || "Could not update picture");
        return;
      }

      applyPicture(data);
    } catch (err) {
      console.error(err);
      setPictureError("Could not read that image. Try another file.");
    } finally {
      input.value = ""; // allow picking the same file again
    }
  };

  const handleRemove = async () => {
    setPictureError("");

    try {
      const res = await fetch(`${API_URL}/api/auth/picture`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ picture: "" }),
      });
      const data = await res.json();

      if (!res.ok) {
        setPictureError(data.error || "Could not remove picture");
        return;
      }

      // Server returns the Google photo as the fallback (or "" if none)
      applyPicture(data);
    } catch (err) {
      console.error(err);
      setPictureError("Something went wrong. Try again.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/auth/password`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not update password");
        return;
      }

      setMessage("Password updated. Please log in again.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // The server revoked this session; clear the cookie and return to login.
      try {
        await fetch(`${API_URL}/api/auth/logout`, {
          method: "POST",
          credentials: "include",
        });
      } catch (logoutErr) {
        console.error("Logout after password change failed:", logoutErr);
      }

      window.setTimeout(() => {
        setUser(null);
        window.location.href = "/";
      }, 1200);
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Try again.");
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setUsersError("");

    try {
      const res = await fetch(`${API_URL}/api/users`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newUser),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setUsersError(data.error || "Could not add user");
        return;
      }

      setUsers((prev) => [data, ...prev]);
      setNewUser({ email: "", office: "", role: "staff" });
      setShowAddForm(false);
      if (data.emailSent === false) {
        setUsersError("User added, but the invite email couldn't be sent.");
      }
    } catch (err) {
      console.error(err);
      setUsersError("Something went wrong. Try again.");
    }
  };

  const handleRemoveUser = async (u) => {
    if (
      !window.confirm(
        `Remove ${u.name || u.email}? They will no longer be able to log in.`,
      )
    )
      return;

    setUsersError("");
    try {
      const res = await fetch(`${API_URL}/api/users/${u.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setUsersError(data.error || "Could not remove user");
        return;
      }

      setUsers((prev) => prev.filter((x) => x.id !== u.id));
    } catch (err) {
      console.error(err);
      setUsersError("Something went wrong. Try again.");
    }
  };

  const inputClass =
    "w-full border border-black/10 dark:border-white/10 rounded-lg pl-3 pr-10 h-10 text-sm bg-white dark:bg-neutral-900 text-black dark:text-white outline-none focus:border-yellow-400";
  const labelClass =
    "block text-xs font-medium text-black dark:text-white mb-1.5";
  const eyeClass =
    "absolute right-3 top-1/2 -translate-y-1/2 text-black/50 dark:text-white/50 cursor-pointer";
  const photoButtonClass =
    "inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-black/10 dark:border-white/10 text-sm cursor-pointer hover:bg-black/5 dark:hover:bg-white/10";
  // Fixed columns for the Users table: avatar, user, office, role, status, delete.
  const userGrid =
    "grid grid-cols-[36px_minmax(0,1fr)_120px_80px_70px_44px] gap-3 items-center";

  return (
    <MotionConfig reducedMotion="user">
    <motion.div className="max-w-4xl" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      {usersLoading && !usersLoaded && <p role="status" className="sr-only">Loading...</p>}
      {/* Tabs */}
      <div className="flex items-center gap-1 bg-black/5 rounded-lg p-1 w-fit mb-4">
        <button
          onClick={() => setActiveTab("profile")}
          className={cn(
            "flex items-center gap-1.5 px-3 h-8 rounded-md text-sm font-medium transition-colors",
            activeTab === "profile"
              ? "bg-white text-black shadow-sm"
              : "text-black/60 hover:text-black",
          )}
        >
          <User className="w-4 h-4" strokeWidth={1.75} />
          Profile
        </button>
        {isAdmin && (
          <button
            onClick={() => setActiveTab("users")}
            className={cn(
              "flex items-center gap-1.5 px-3 h-8 rounded-md text-sm font-medium transition-colors",
              activeTab === "users"
                ? "bg-white text-black shadow-sm"
                : "text-black/60 hover:text-black",
            )}
          >
            <Users className="w-4 h-4" strokeWidth={1.75} />
            Users
          </button>
        )}
      </div>

      {activeTab === "profile" && (
        <div className="bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 rounded-xl grid md:grid-cols-[1fr_1.2fr]">
          {/* Profile (left) */}
          <div className="flex flex-col items-center text-center p-8 md:border-r border-black/10 dark:border-white/10">
            <div className="w-28 h-28 rounded-full bg-yellow-400 flex items-center justify-center overflow-hidden ring-1 ring-yellow-400/50 ring-offset-4 ring-offset-white dark:ring-offset-neutral-900">
              {user.picture ? (
                <img
                  src={user.picture}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-black text-4xl font-semibold">
                  {initials}
                </span>
              )}
            </div>

            <h1 className="text-lg font-semibold text-black dark:text-white mt-5">
              {user.name || "—"}
            </h1>
            <p className="text-xs text-black/60 dark:text-white/60 mt-1">
              {user.email}
            </p>

            <div className="flex gap-2 mt-3">
              {user.role && (
                <span className="text-xs px-2 py-0.5 rounded-full border border-black/10 dark:border-white/10 text-black dark:text-white">
                  {user.role}
                </span>
              )}
              {user.office && (
                <span className="text-xs px-2 py-0.5 rounded-full border border-yellow-400/40 bg-yellow-400/10 text-yellow-600 dark:text-yellow-400">
                  {user.office}
                </span>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-3 mt-6 text-black dark:text-white">
              <label className={photoButtonClass}>
                <Camera className="w-4 h-4" strokeWidth={1.75} />
                {hasCustom ? "Change photo" : "Add photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePicture}
                />
              </label>
              {hasCustom && (
                <button
                  type="button"
                  onClick={handleRemove}
                  className={`${photoButtonClass} text-red-600`}
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                  Remove photo
                </button>
              )}
            </div>

            {pictureError && (
              <p className="text-sm text-red-600 mt-3">{pictureError}</p>
            )}

            <p className="flex max-w-xs items-center justify-center gap-1.5 border-t border-black/10 dark:border-white/10 pt-5 mt-7 text-xs text-black/50 dark:text-white/50">
              <Lock className="w-3 h-3" strokeWidth={1.75} />
              Name, email, role and office are set by an admin.
            </p>
          </div>

          {/* Password (right) */}
          <div className="p-8 md:p-10">
            <h2 className="text-sm font-semibold text-black dark:text-white mb-6">
              Password
            </h2>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg mb-4">
                {error}
              </p>
            )}
            {message && (
              <p className="text-sm text-green-700 bg-green-50 px-3 py-2 rounded-lg mb-4">
                {message}
              </p>
            )}

            <form onSubmit={handleSubmit}>
              <label className={labelClass}>Current password</label>
              <div className="relative">
                <input
                  type={show.current ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() =>
                    setShow((s) => ({ ...s, current: !s.current }))
                  }
                  className={eyeClass}
                >
                  {show.current ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
              <p className="text-xs text-black/50 dark:text-white/50 mt-1.5 mb-4">
                Leave blank if you have never set one.
              </p>

              <label className={labelClass}>New password</label>
              <div className="relative mb-4">
                <input
                  type={show.new ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => ({ ...s, new: !s.new }))}
                  className={eyeClass}
                >
                  {show.new ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>

              <label className={labelClass}>Confirm new password</label>
              <div className="relative mb-5">
                <input
                  type={show.confirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() =>
                    setShow((s) => ({ ...s, confirm: !s.confirm }))
                  }
                  className={eyeClass}
                >
                  {show.confirm ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>

              <button
                type="submit"
                className="bg-yellow-400 text-black text-sm font-medium h-10 px-4 rounded-lg hover:bg-yellow-300 cursor-pointer"
              >
                Save password
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === "users" && isAdmin && (
        <div className="bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 rounded-xl p-8">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-black dark:text-white">
              Users
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="flex items-center gap-1.5 bg-yellow-400 text-black text-sm font-medium h-9 px-3 rounded-lg hover:bg-yellow-300 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              Add user
            </button>
          </div>

          {usersError && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg mb-4">
              {usersError}
            </p>
          )}

          {showAddForm && (
            <form
              onSubmit={handleAddUser}
              className="grid md:grid-cols-2 gap-4 mb-6 pb-6 border-b border-black/10 dark:border-white/10"
            >
              <div className="md:col-span-2">
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(e) =>
                    setNewUser((p) => ({ ...p, email: e.target.value }))
                  }
                  required
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Office</label>
                <select
                  value={newUser.office}
                  onChange={(e) =>
                    setNewUser((p) => ({ ...p, office: e.target.value }))
                  }
                  required
                  className={inputClass}
                >
                  <option value="" disabled>
                    Select an office
                  </option>
                  {officeOptions.map((office) => (
                    <option key={office.name} value={office.value || office.name}>
                      {office.acronym} — {office.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Role</label>
                <select
                  value={newUser.role}
                  onChange={(e) =>
                    setNewUser((p) => ({ ...p, role: e.target.value }))
                  }
                  className={inputClass}
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="md:col-span-2 flex items-center gap-2">
                <button
                  type="submit"
                  className="bg-yellow-400 text-black text-sm font-medium h-10 px-4 rounded-lg hover:bg-yellow-300 cursor-pointer"
                >
                  Add user
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="h-10 px-4 rounded-lg border border-black/10 dark:border-white/10 text-sm text-black dark:text-white cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                >
                  Cancel
                </button>
              </div>
              <p className="md:col-span-2 text-xs text-black/50 dark:text-white/50">
                They sign in with the Google button using this email. Their name
                is filled in from Google on first sign-in.
              </p>
            </form>
          )}

          {usersLoading && !usersLoaded ? (
            <div className="overflow-x-auto"><div className="min-w-[640px]"><div className={`${userGrid} pb-2`}><span /><span>User</span><span>Office</span><span>Role</span><span>Status</span><span /></div>{Array.from({ length: 5 }, (_, index) => <div key={index} className={`${userGrid} py-3`}><Skeleton className="h-9 w-9 rounded-full" /><Skeleton className="h-5 w-4/5" /><Skeleton className="h-5 w-4/5" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-5 w-5" /></div>)}</div></div>
          ) : users.length === 0 ? (
            <p className="text-sm text-black/50 dark:text-white/50 py-6 text-center">
              No users yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                {/* Column headers */}
                <div
                  className={`${userGrid} pb-2 text-xs font-medium text-black/50 dark:text-white/50 border-b border-black/10 dark:border-white/10`}
                >
                  <span />
                  <span>User</span>
                  <span>Office</span>
                  <span>Role</span>
                  <span>Status</span>
                  <span />
                </div>

                <div className="flex flex-col divide-y divide-black/5 dark:divide-white/10">
                  {users.map((u) => (
                    <div key={u.id} className={`${userGrid} py-3`}>
                      <div className="w-9 h-9 rounded-full bg-yellow-400 flex items-center justify-center overflow-hidden">
                        {u.picture ? (
                          <img
                            src={u.picture}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-black text-sm font-semibold">
                            {(u.name || u.email)[0].toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-medium text-black dark:text-white truncate">
                          {u.name || "—"}
                        </p>
                        <p className="text-xs text-black/60 dark:text-white/60 truncate">
                          {u.email}
                        </p>
                      </div>

                      <div>
                        {u.office && (
                          <span className="inline-block max-w-full truncate align-middle text-xs px-2 py-0.5 rounded-full border border-yellow-400/40 bg-yellow-400/10 text-yellow-600 dark:text-yellow-400">
                            {u.office}
                          </span>
                        )}
                      </div>

                      <div>
                        <span className="text-xs px-2 py-0.5 rounded-full border border-black/10 dark:border-white/10 text-black dark:text-white">
                          {u.role}
                        </span>
                      </div>

                      <span className="inline-flex items-center rounded-full border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 px-2 py-0.5 text-xs font-medium text-black/70 dark:text-white/70">
                        {u.status === "invited" ? "Invited" : "Active"}
                      </span>

                      {u.id !== user.id ? (
                        <div className="flex h-full items-center justify-end border-l border-black/10 dark:border-white/10 pl-3">
                        <button
                          type="button"
                          onClick={() => handleRemoveUser(u)}
                          className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                          aria-label="Remove user"
                          title="Remove user"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        </div>
                      ) : (
                        <div className="h-full border-l border-black/10 dark:border-white/10" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      <AnimatePresence>{activeTab === "users" && usersLoading && !usersLoaded && <StreakBar />}</AnimatePresence>
    </motion.div>
    </MotionConfig>
  );
}
