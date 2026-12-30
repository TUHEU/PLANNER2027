// Petit client pour l'API Flask. Les cookies de session sont envoyés automatiquement (même origine).
export class ApiError extends Error {
  constructor(status, code) {
    super(code || `http_${status}`);
    this.status = status;
    this.code = code || `http_${status}`;
  }
}

let fallbackDeviceId;
function deviceId() {
  const key = "planner_device_id";
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    fallbackDeviceId ||= globalThis.crypto?.randomUUID?.() || `temporary-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return fallbackDeviceId;
  }
}

export async function api(path, method = "GET", body) {
  let r;
  try {
    r = await fetch("/api" + path, {
      method,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-Device-ID": deviceId() },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network");
  }
  let data = null;
  try {
    data = await r.json();
  } catch {
    /* réponse sans JSON */
  }
  if (!r.ok) throw new ApiError(r.status, data && data.code);
  return data;
}
