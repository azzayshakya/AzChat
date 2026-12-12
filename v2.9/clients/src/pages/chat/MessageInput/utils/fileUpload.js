import { api } from "../../../../api";

// ─── Centralized Limit ────────────────────────────────────────────────────────
// Can be set via frontend env (e.g. VITE_MAX_FILE_SIZE_MB or REACT_APP_MAX_FILE_SIZE_MB)
export const MAX_FILE_SIZE_MB = 200;

export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export async function sendFile(file, selectedId, isGroup) {
  if (!selectedId) throw new Error("No conversation selected.");

  // Validates up to the new limit (200 MB by default)
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`File too large. Maximum size is ${MAX_FILE_SIZE_MB} MB.`);
  }

  const form = new FormData();
  form.append("file", file);
  if (isGroup) {
    form.append("groupId", selectedId);
  } else {
    form.append("receiverId", selectedId);
  }

  const { data } = await api.post("/messages/file", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return data.data;
}

export async function sendGif(gif, selectedId, isGroup) {
  const res = await fetch(gif.url);
  const blob = await res.blob();
  const file = new File([blob], gif.name, { type: "image/gif" });
  return sendFile(file, selectedId, isGroup);
}
