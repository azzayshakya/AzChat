export const getToken = () => {
  try {
    return JSON.parse(localStorage.getItem("chat_token"));
  } catch {
    return null;
  }
};

export const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem("chat_user"));
  } catch {
    return null;
  }
};

export const clearAuth = () => {
  localStorage.removeItem("chat_user");
  localStorage.removeItem("chat_token");
};
