// Session bearer token held strictly in JavaScript memory (never written to localStorage/sessionStorage)
let sessionToken = '';

export function setSessionToken(token) {
  sessionToken = typeof token === 'string' ? token : '';
}

export function getSessionToken() {
  return sessionToken;
}

export function clearSessionToken() {
  sessionToken = '';
}

async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {
    Accept: 'application/json',
    'X-Anchor-Client': '1',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth && sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }

  const res = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// --- Auth ---
export async function fetchCurrentSession() {
  try {
    const data = await apiRequest('/api/auth/me');
    return data?.user || null;
  } catch (err) {
    if (err?.status === 401) return null;
    throw err;
  }
}

export async function registerAccount({ displayName, email, password }) {
  const data = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: { displayName, email, password },
    auth: false,
  });
  if (data.token) setSessionToken(data.token);
  return data;
}

export async function loginAccount({ email, password }) {
  const data = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
  if (data.token) setSessionToken(data.token);
  return data;
}

export async function logoutAccount() {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } finally {
    clearSessionToken();
  }
}

// --- Personal Workspace ---
export function fetchWorkspace() {
  return apiRequest('/api/workspace');
}

export function replaceWorkspaceApi(data) {
  return apiRequest('/api/workspace/replace', {
    method: 'POST',
    body: data,
  });
}

export function createWinApi(win) {
  return apiRequest('/api/wins', {
    method: 'POST',
    body: win,
  });
}

export function updateWinApi(winId, updates) {
  return apiRequest(`/api/wins/${encodeURIComponent(winId)}`, {
    method: 'PATCH',
    body: updates,
  });
}

export function toggleWinPinApi(winId) {
  return apiRequest(`/api/wins/${encodeURIComponent(winId)}/toggle-pin`, {
    method: 'POST',
  });
}

export function deleteWinApi(winId) {
  return apiRequest(`/api/wins/${encodeURIComponent(winId)}`, {
    method: 'DELETE',
  });
}

export function createTaskApi(task) {
  return apiRequest('/api/tasks', {
    method: 'POST',
    body: task,
  });
}

export function updateTaskApi(taskId, updates) {
  return apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    body: updates,
  });
}

export function deleteTaskApi(taskId) {
  return apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
  });
}

export function createCheckInApi(checkIn) {
  return apiRequest('/api/checkins', {
    method: 'POST',
    body: checkIn,
  });
}

// --- Shared Partner Spaces ---
export function fetchCurrentSpaceApi() {
  return apiRequest('/api/spaces/current');
}

export function createSharedSpaceApi({ name, displayName }) {
  return apiRequest('/api/spaces', {
    method: 'POST',
    body: { name, displayName },
  });
}

export function joinSharedSpaceApi({ inviteCode, displayName }) {
  return apiRequest('/api/spaces/join', {
    method: 'POST',
    body: { inviteCode, displayName },
  });
}

export function updateSharedSpaceApi(updates) {
  return apiRequest('/api/spaces/current', {
    method: 'PATCH',
    body: updates,
  });
}

export function leaveSharedSpaceApi() {
  return apiRequest('/api/spaces/current/leave', {
    method: 'POST',
  });
}

export function createLifePlanApi(plan) {
  return apiRequest('/api/spaces/current/plans', {
    method: 'POST',
    body: plan,
  });
}

export function updateLifePlanApi(planId, updates) {
  return apiRequest(`/api/spaces/current/plans/${encodeURIComponent(planId)}`, {
    method: 'PATCH',
    body: updates,
  });
}

export function deleteLifePlanApi(planId) {
  return apiRequest(`/api/spaces/current/plans/${encodeURIComponent(planId)}`, {
    method: 'DELETE',
  });
}
