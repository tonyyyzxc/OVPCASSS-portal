import { useState } from "react";
import { Pencil } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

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
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pictureError, setPictureError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const token = localStorage.getItem("token");
  const initials = (user.name || user.email || "?")[0].toUpperCase();
  // True only for a photo the user uploaded (not the Google fallback).
  // Older saved sessions don't have the flag, so fall back to "has a picture".
  const hasCustom = user.hasCustomPicture ?? !!user.picture;

  // Save the new picture state and tell the rest of the app (top bar) without a page reload.
  const applyPicture = (data) => {
    const next = {
      ...user,
      picture: data.picture,
      hasCustomPicture: data.hasCustomPicture,
    };
    localStorage.setItem("user", JSON.stringify(next));
    setUser(next);
    window.dispatchEvent(new Event("user-updated"));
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
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ picture }),
      });
      const data = await res.json();

      if (!res.ok) {
        setPictureError(data.error || "Could not update picture");
        return;
      }

      applyPicture(data);
      setMenuOpen(false);
    } catch (err) {
      console.error(err);
      setPictureError("Could not read that image. Try another file.");
    } finally {
      input.value = ""; // allow picking the same file again
    }
  };

  const handleRemove = async () => {
    setMenuOpen(false);
    setPictureError("");

    try {
      const res = await fetch(`${API_URL}/api/auth/picture`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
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
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not update password");
        return;
      }

      setMessage("Password updated. You can now log in with it.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Try again.");
    }
  };

  const inputClass =
    "w-full border border-black/10 dark:border-white/10 rounded-lg px-3 h-10 text-sm mb-4 bg-white dark:bg-neutral-900 text-black dark:text-white outline-none";
  const labelClass =
    "block text-sm font-medium text-black dark:text-white mb-1";
  const cardClass =
    "bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 rounded-xl p-6 mb-6";

  return (
    <div className="max-w-2xl">
      <div className={cardClass}>
        <h1 className="text-lg font-semibold text-black dark:text-white mb-4">
          Profile
        </h1>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Photo (left, vertically centered) */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="relative w-24 h-24 rounded-full bg-yellow-400 flex items-center justify-center overflow-hidden cursor-pointer"
            >
              {user.picture ? (
                <img
                  src={user.picture}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-black text-3xl font-semibold">
                  {initials}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white dark:bg-neutral-800 border border-black/10 dark:border-white/10 flex items-center justify-center text-black dark:text-white cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>

            {menuOpen && (
              <div
                className="fixed inset-0"
                onClick={() => setMenuOpen(false)}
              />
            )}

            {menuOpen && (
              <div className="absolute left-0 top-full mt-2 z-10 w-40 rounded-lg bg-white dark:bg-neutral-900 border border-black/10 dark:border-white/10 shadow-lg py-1 text-sm text-black dark:text-white">
                <label className="block px-3 py-2 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10">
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
                    className="block w-full text-left px-3 py-2 text-red-600 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            )}
            {pictureError && (
              <p className="text-sm text-red-600 mt-2 max-w-40">
                {pictureError}
              </p>
            )}
          </div>

          {/* Credentials (right) */}
          <dl className="text-sm text-black dark:text-white">
            <dt className="text-black/50 dark:text-white/50">Name</dt>
            <dd className="mb-3">{user.name || "—"}</dd>
            <dt className="text-black/50 dark:text-white/50">Email</dt>
            <dd className="mb-3">{user.email}</dd>
            <dt className="text-black/50 dark:text-white/50">Role</dt>
            <dd className="mb-3">{user.role}</dd>
            <dt className="text-black/50 dark:text-white/50">Office</dt>
            <dd>{user.office || "—"}</dd>
          </dl>
        </div>

        {/* Password (same card) */}
        <hr className="border-black/10 dark:border-white/10 my-6" />
        <h2 className="text-lg font-semibold text-black dark:text-white mb-4">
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
          <label className={labelClass}>
            Current password (leave blank if you've never set one)
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className={inputClass}
          />

          <label className={labelClass}>New password (min. 8 characters)</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            className={inputClass}
          />

          <label className={labelClass}>Confirm new password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className={inputClass}
          />

          <button
            type="submit"
            className="bg-black text-white text-sm font-medium h-10 px-4 rounded-lg hover:bg-neutral-800"
          >
            Save password
          </button>
        </form>
      </div>
    </div>
  );
}
