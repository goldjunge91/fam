const {
  ApiError,
  authenticatedGet,
  authenticatedPost,
  clearSession,
  consumeInviteRedirect,
  getGeneration,
  readSession,
  request: apiRequest,
  startSession,
} = window.ScrappyAdminAuth;

const elements = {
  checkAccessButton: document.getElementById('recipe-check-access'),
  acceptInviteButton: document.getElementById('recipe-invite-button'),
  inviteError: document.getElementById('recipe-invite-error'),
  inviteForm: document.getElementById('recipe-invite-form'),
  invitePanel: document.getElementById('recipe-invite-panel'),
  invitePassword: document.getElementById('recipe-invite-password'),
  invitePasswordConfirm: document.getElementById('recipe-invite-password-confirm'),
  loginButton: document.getElementById('recipe-login-button'),
  loginError: document.getElementById('recipe-login-error'),
  loginForm: document.getElementById('recipe-login-form'),
  loginPanel: document.getElementById('recipe-login-panel'),
  page: document.getElementById('recipe-panel'),
};

function setFeedback(element, message, kind = 'info') {
  element.textContent = message;
  element.dataset.kind = kind;
  element.hidden = !message;
}

function clearProtectedState() {
  window.ScrappyRecipeEditor?.clear();
  elements.loginForm.reset();
  elements.inviteForm.reset();
  elements.acceptInviteButton.disabled = false;
  elements.page.hidden = true;
  window.ScrappyAdminNav.hide();
}

function showLogin(message = '') {
  clearProtectedState();
  elements.loginPanel.hidden = false;
  elements.invitePanel.hidden = true;
  elements.loginError.textContent = message;
  elements.loginError.hidden = !message;
}

function showInvite(message = '', valid = true) {
  clearProtectedState();
  elements.loginPanel.hidden = true;
  elements.invitePanel.hidden = false;
  elements.inviteForm.hidden = !valid;
  elements.inviteError.textContent = message;
  elements.inviteError.hidden = !message;
}

function showRecipeArea(value) {
  if (!value || typeof value.userId !== 'string' || !value.recipeRole) {
    throw new ApiError(403, 'recipe_access_required');
  }
  elements.loginPanel.hidden = true;
  elements.invitePanel.hidden = true;
  elements.page.hidden = false;
  window.ScrappyAdminNav.show(value, signOut);
  void window.ScrappyRecipeEditor.open(value);
}

function handleAccessError(error, invite = false) {
  if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
    clearSession();
    if (invite) {
      showInvite(
        'Der Einladungslink ist abgelaufen oder dieses Konto hat keine Rezeptfreigabe.',
        false,
      );
    } else {
      showLogin('Dieses Konto hat keine aktive Rezeptfreigabe.');
    }
    return true;
  }
  return false;
}

async function openRecipeArea({ replace = false, invite = false } = {}) {
  const generation = getGeneration();
  try {
    const value = await authenticatedGet('/api/admin/auth/session');
    if (generation !== getGeneration()) return;
    showRecipeArea(value);
    if (replace) window.history.replaceState(null, '', '/admin/rezepte/');
  } catch (error) {
    if (generation !== getGeneration()) {
      if (!readSession()) {
        if (invite && !elements.invitePanel.hidden) {
          showInvite(
            'Der Einladungslink ist abgelaufen oder dieses Konto hat keine Rezeptfreigabe.',
            false,
          );
        } else if (!elements.page.hidden) {
          showLogin('Dieses Konto hat keine aktive Rezeptfreigabe.');
        }
      }
      return;
    }
    if (handleAccessError(error, invite)) return;
    if (invite) {
      setFeedback(
        elements.inviteError,
        'Die Einladung konnte nicht geprüft werden. Versuch es erneut.',
        'error',
      );
    } else {
      elements.loginError.textContent =
        'Der Rezeptzugang konnte nicht geprüft werden. Versuch es erneut.';
      elements.loginError.hidden = false;
    }
  }
}

async function submitLogin(event) {
  event.preventDefault();
  elements.loginError.textContent = '';
  elements.loginError.hidden = true;
  elements.loginButton.disabled = true;
  try {
    const form = new FormData(elements.loginForm);
    const session = await apiRequest('/api/admin/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
      }),
    });
    startSession(session);
    document.getElementById('recipe-password').value = '';
    await openRecipeArea();
  } catch (error) {
    clearSession();
    elements.loginError.textContent =
      error instanceof ApiError && error.status === 403
        ? 'Dieses Konto hat keine aktive Rezeptfreigabe.'
        : 'Anmeldung fehlgeschlagen. Prüfe deine Zugangsdaten und versuche es erneut.';
    elements.loginError.hidden = false;
  } finally {
    elements.loginButton.disabled = false;
  }
}

async function submitInvite(event) {
  event.preventDefault();
  elements.inviteError.textContent = '';
  elements.inviteError.hidden = true;
  if (elements.invitePassword.value !== elements.invitePasswordConfirm.value) {
    elements.inviteError.textContent = 'Die Passwörter stimmen nicht überein.';
    elements.inviteError.hidden = false;
    return;
  }
  const generation = getGeneration();
  elements.acceptInviteButton.disabled = true;
  try {
    await authenticatedPost('/api/admin/auth/accept-invite', {
      password: elements.invitePassword.value,
    });
    elements.inviteForm.reset();
    await openRecipeArea({ invite: true });
  } catch (error) {
    if (generation !== getGeneration()) {
      if (!readSession() && !elements.invitePanel.hidden) {
        showInvite(
          'Der Einladungslink ist abgelaufen oder dieses Konto hat keine Rezeptfreigabe.',
          false,
        );
      }
      return;
    }
    handleAccessError(error, true);
    if (!(error instanceof ApiError && (error.status === 401 || error.status === 403))) {
      setFeedback(
        elements.inviteError,
        'Das Passwort konnte nicht gespeichert werden. Versuch es erneut.',
        'error',
      );
    }
  } finally {
    if (generation === getGeneration()) elements.acceptInviteButton.disabled = false;
  }
}

async function signOut() {
  if (window.ScrappyRecipeEditor && !window.ScrappyRecipeEditor.confirmLeave()) return;
  const session = readSession();
  clearSession();
  showLogin();
  if (session) {
    try {
      await apiRequest('/api/admin/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
    } catch {
      // Clearing this tab's session ends access from this page.
    }
  }
}

elements.loginForm.addEventListener('submit', submitLogin);
elements.inviteForm.addEventListener('submit', submitInvite);
elements.checkAccessButton.addEventListener('click', () => openRecipeArea());
window.addEventListener('scrappy-admin-session-lost', () =>
  showLogin('Dieses Konto hat keine aktive Rezeptfreigabe.'),
);

const inviteRedirect = consumeInviteRedirect();
if (inviteRedirect.recognized) {
  showInvite(
    inviteRedirect.valid
      ? ''
      : 'Der Einladungslink ist ungültig oder abgelaufen. Bitte lass eine neue Einladung senden.',
    inviteRedirect.valid,
  );
} else if (readSession()) {
  openRecipeArea({ replace: true });
} else {
  showLogin();
}
