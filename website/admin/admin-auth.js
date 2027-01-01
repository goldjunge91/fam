(() => {
  const SESSION_KEY = 'fam-admin-session';
  let generation = 0;

  class ApiError extends Error {
    constructor(status, code, payload = null) {
      super(code);
      this.status = status;
      this.code = code;
      this.payload = payload;
    }
  }

  function readSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (
        typeof session.accessToken !== 'string' ||
        typeof session.refreshToken !== 'string' ||
        typeof session.expiresAt !== 'number' ||
        !Number.isFinite(session.expiresAt)
      ) {
        clearSession();
        return null;
      }
      return session;
    } catch {
      clearSession();
      return null;
    }
  }

  function saveSession(value) {
    if (
      typeof value?.access_token !== 'string' ||
      typeof value?.refresh_token !== 'string' ||
      typeof value?.expires_in !== 'number' ||
      !Number.isFinite(value.expires_in) ||
      value.expires_in <= 0
    ) {
      throw new ApiError(502, 'invalid_session');
    }
    const session = {
      accessToken: value.access_token,
      refreshToken: value.refresh_token,
      expiresAt: Date.now() + value.expires_in * 1000,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  function startSession(value) {
    generation += 1;
    return saveSession(value);
  }

  function clearSession() {
    generation += 1;
    sessionStorage.removeItem(SESSION_KEY);
  }

  function consumeInviteRedirect() {
    const params = new URLSearchParams(window.location.hash.slice(1));
    if (params.get('type') !== 'invite') return { recognized: false, valid: false };
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    clearSession();
    try {
      saveSession({
        access_token: params.get('access_token'),
        refresh_token: params.get('refresh_token'),
        expires_in: Number(params.get('expires_in')),
      });
      return { recognized: true, valid: true };
    } catch {
      clearSession();
      return { recognized: true, valid: false };
    }
  }

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(path, {
        cache: 'no-store',
        ...options,
        headers: { Accept: 'application/json', ...options.headers },
      });
    } catch {
      throw new ApiError(0, 'network_error');
    }
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok)
      throw new ApiError(response.status, payload?.error ?? 'request_failed', payload);
    return payload;
  }

  let refreshing = null;

  function refreshSession(session) {
    const current = readSession();
    if (!current) throw new ApiError(401, 'session_expired');
    if (current.accessToken !== session.accessToken) return current;
    if (refreshing?.generation === generation) return refreshing.promise;
    const pending = { generation, promise: renewSession(session) };
    refreshing = pending;
    return pending.promise.finally(() => {
      if (refreshing === pending) refreshing = null;
    });
  }

  async function renewSession(session) {
    const requestGeneration = generation;
    try {
      const payload = await request('/api/admin/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.refreshToken }),
      });
      if (requestGeneration !== generation) throw new ApiError(401, 'session_changed');
      return saveSession(payload);
    } catch (error) {
      if (requestGeneration === generation) clearSession();
      throw error;
    }
  }

  async function validSession() {
    const session = readSession();
    if (!session) throw new ApiError(401, 'session_expired');
    return session.expiresAt <= Date.now() + 60_000 ? refreshSession(session) : session;
  }

  async function authenticatedResponse(path, options = {}) {
    const requestGeneration = generation;
    let session = await validSession();
    if (requestGeneration !== generation) throw new ApiError(401, 'session_changed');
    const send = (accessToken) =>
      fetch(path, {
        cache: 'no-store',
        ...options,
        headers: { ...options.headers, Authorization: `Bearer ${accessToken}` },
      });

    let response;
    try {
      response = await send(session.accessToken);
    } catch {
      throw new ApiError(0, 'network_error');
    }
    if (response.status === 401) {
      if (requestGeneration !== generation) throw new ApiError(401, 'session_changed');
      session = await refreshSession(session);
      if (requestGeneration !== generation) throw new ApiError(401, 'session_changed');
      try {
        response = await send(session.accessToken);
      } catch {
        throw new ApiError(0, 'network_error');
      }
    }
    if (requestGeneration !== generation) throw new ApiError(401, 'session_changed');

    if (!response.ok) {
      let payload = null;
      try {
        payload = await response.clone().json();
      } catch {
        payload = null;
      }
      if (
        (response.status === 401 || response.status === 403) &&
        requestGeneration === generation
      ) {
        clearSession();
      }
      throw new ApiError(response.status, payload?.error ?? 'request_failed', payload);
    }
    return response;
  }

  async function authenticatedRequest(path, options = {}) {
    const response = await authenticatedResponse(path, options);
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  function authenticatedGet(path) {
    return authenticatedRequest(path);
  }

  function authenticatedPost(path, body) {
    return authenticatedRequest(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  function authenticatedPut(path, body) {
    return authenticatedRequest(path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  window.ScrappyAdminAuth = {
    ApiError,
    authenticatedGet,
    authenticatedPost,
    authenticatedPut,
    authenticatedResponse,
    clearSession,
    consumeInviteRedirect,
    getGeneration: () => generation,
    readSession,
    request,
    startSession,
  };
})();
