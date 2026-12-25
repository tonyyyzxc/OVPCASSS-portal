import { useCallback, useEffect, useState } from "react";

export const API_URL = import.meta.env.VITE_API_URL;

// Last response per path, so going back to a page shows content immediately
// while it refreshes.
const cache = new Map();
export const clearCache = () => cache.clear();

const OFFLINE = "Can't reach the portal server. Check that it's running, then try again.";

const failure = (message, status, code) =>
  Object.assign(new Error(message), { status, code });

// JSON request to the portal API. Throws an Error with a readable message.
export async function api(path, { method = "GET", body, signal } = {}) {
  const isForm = body instanceof FormData;
  let csrfToken = null;
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method.toUpperCase())) {
    csrfToken = document.cookie
      .split("; ")
      .find((row) => row.startsWith("csrf_token="))
      ?.split("=")[1];
    if (!csrfToken) {
      const csrfResponse = await fetch(`${API_URL}/api/auth/csrf`, {
        credentials: "include",
      });
      if (csrfResponse.ok) {
        const csrf = await csrfResponse.json();
        csrfToken = csrf.csrfToken;
      }
    }
  }
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      signal,
      credentials: "include",
      headers: {
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
        ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      },
      body: isForm ? body : body && JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw failure(OFFLINE, 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw failure(data.error || "Something went wrong. Try again.", res.status, data.code);
  return data;
}

// Form upload that reports progress (0-100), which fetch can't do.
export const uploadForm = (path, form, onProgress) =>
  new Promise((resolve, reject) => {
    const getCsrf = async () => {
      let token = document.cookie
        .split("; ")
        .find((row) => row.startsWith("csrf_token="))
        ?.split("=")[1];
      if (!token) {
        const response = await fetch(`${API_URL}/api/auth/csrf`, { credentials: "include" });
        if (response.ok) token = (await response.json()).csrfToken;
      }
      return token;
    };
    getCsrf().then((csrfToken) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}${path}`);
    xhr.withCredentials = true;
    xhr.responseType = "json";
    if (csrfToken) xhr.setRequestHeader("X-CSRF-Token", csrfToken);
    xhr.upload.onprogress = (e) =>
      e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(failure(OFFLINE, 0));
    xhr.onload = () =>
      xhr.status < 300
        ? resolve(xhr.response)
        : reject(
            failure(
              xhr.response?.error || "Upload failed. Files can be up to 25 MB.",
              xhr.status,
              xhr.response?.code,
            ),
          );
    xhr.send(form);
    }).catch(reject);
  });

// Loads a path once per mount. `path` may be null to skip.
export function useResource(path) {
  const [state, setState] = useState(() => ({
    data: cache.get(path),
    error: null,
    loading: !!path && !cache.has(path),
  }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then((data) => {
        cache.set(path, data);
        setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (error.name !== "AbortError")
          setState((s) => ({ ...s, error, loading: false }));
      });
    return () => controller.abort();
  }, [path, attempt]);

  const setData = useCallback(
    (update) =>
      setState((s) => {
        const data = typeof update === "function" ? update(s.data) : update;
        cache.set(path, data);
        return { ...s, data };
      }),
    [path],
  );
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, setData, reload };
}
