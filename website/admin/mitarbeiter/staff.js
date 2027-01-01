const {
  ApiError,
  authenticatedGet,
  authenticatedPost,
  authenticatedPut,
  clearSession,
  getGeneration,
  readSession,
  request,
} = window.ScrappyAdminAuth;
const elements = {
  emptyState: document.getElementById('staff-empty'),
  inviteEmail: document.getElementById('staff-email'),
  staffInviteButton: document.getElementById('staff-invite-button'),
  staffFeedback: document.getElementById('staff-feedback'),
  staffForm: document.getElementById('staff-invite-form'),
  staffList: document.getElementById('staff-list'),
  staffPanel: document.getElementById('staff-panel'),
  staffRefreshButton: document.getElementById('staff-refresh'),
  staffRole: document.getElementById('staff-role'),
  status: document.getElementById('staff-status'),
};
let staffRequestId = 0;

function setFeedback(element, message, kind = 'info') {
  element.textContent = message;
  element.dataset.kind = kind;
  element.hidden = !message;
}

function clearStaff() {
  staffRequestId += 1;
  elements.staffPanel.hidden = true;
  elements.staffList.replaceChildren();
  elements.staffForm.reset();
  window.ScrappyAdminNav.hide();
}
function returnToLogin() {
  clearStaff();
  window.location.replace('/admin/?bereich=mitarbeiter');
}
function handleAccessError(error) {
  if (!(error instanceof ApiError) || ![401, 403].includes(error.status)) return false;
  clearSession();
  returnToLogin();
  return true;
}
async function signOut() {
  const session = readSession();
  clearSession();
  clearStaff();
  if (session) {
    try {
      await request('/api/admin/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
    } catch {
      // Die Sitzung in diesem Tab ist bereits beendet.
    }
  }
  returnToLogin();
}

async function openStaff() {
  if (!readSession()) return returnToLogin();
  const generation = getGeneration();
  try {
    const session = await authenticatedGet('/api/admin/auth/session');
    if (generation !== getGeneration()) return;
    if (session?.recipeRole !== 'admin') {
      clearStaff();
      window.location.replace('/admin/rezepte/');
      return;
    }
    window.ScrappyAdminNav.show(session, signOut);
    elements.status.hidden = true;
    elements.staffPanel.hidden = false;
    await loadStaff();
  } catch (error) {
    if (!readSession()) return returnToLogin();
    if (generation !== getGeneration() || handleAccessError(error)) return;
    clearStaff();
    setFeedback(
      elements.status,
      'Der Zugang konnte nicht geprüft werden. Lade die Seite erneut.',
      'error',
    );
  }
}
function renderStaffMember(member) {
  const row = document.createElement('li');
  row.className = 'staff-row';

  const person = document.createElement('div');
  person.className = 'staff-person';
  const email = document.createElement('strong');
  email.textContent = member.email || 'E-Mail unbekannt';
  person.append(email);

  if (member.platformAdmin === true) {
    const label = document.createElement('span');
    label.textContent = 'Administration über Super-Admin';
    row.append(person, label);
    return row;
  }

  const controls = document.createElement('div');
  controls.className = 'staff-controls';
  const select = document.createElement('select');
  select.setAttribute('aria-label', `Rolle für ${member.email || member.id}`);
  for (const [value, label] of [
    ['editor', 'Redaktion'],
    ['reviewer', 'Prüfung'],
    ['admin', 'Administration'],
    ['', member.role === null ? 'Kein Zugriff' : 'Zugriff entziehen'],
  ]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.append(option);
  }
  select.value = member.role ?? '';
  const saveButton = document.createElement('button');
  saveButton.className = 'button-quiet';
  saveButton.type = 'button';
  saveButton.textContent = 'Speichern';
  saveButton.addEventListener('click', () => saveStaffRole(member, select, saveButton));
  controls.append(select, saveButton);
  row.append(person, controls);
  return row;
}

async function loadStaff() {
  if (elements.staffPanel.hidden) return;
  const generation = getGeneration();
  const requestId = ++staffRequestId;
  elements.staffList.setAttribute('aria-busy', 'true');
  elements.staffRefreshButton.disabled = true;
  try {
    const result = await authenticatedGet('/api/admin/recipes/staff');
    if (generation !== getGeneration() || requestId !== staffRequestId) return;
    const members = Array.isArray(result?.staff) ? result.staff : [];
    elements.staffList.replaceChildren(...members.map(renderStaffMember));
    elements.emptyState.hidden = members.length > 0;
  } catch (error) {
    if (generation !== getGeneration() || requestId !== staffRequestId) {
      if (generation !== getGeneration() && !readSession() && !elements.staffPanel.hidden) {
        returnToLogin();
      }
      return;
    }
    if (!handleAccessError(error)) {
      setFeedback(
        elements.staffFeedback,
        'Die Mitarbeiterliste konnte nicht geladen werden.',
        'error',
      );
    }
  } finally {
    if (generation === getGeneration() && requestId === staffRequestId) {
      elements.staffList.setAttribute('aria-busy', 'false');
      elements.staffRefreshButton.disabled = false;
    }
  }
}

async function saveStaffRole(member, select, button) {
  const generation = getGeneration();
  const role = select.value || null;
  button.disabled = true;
  try {
    await authenticatedPut(`/api/admin/recipes/staff/${encodeURIComponent(member.id)}`, { role });
    if (generation !== getGeneration()) return;
    setFeedback(elements.staffFeedback, 'Rolle gespeichert.');
    await openStaff();
  } catch (error) {
    if (generation !== getGeneration()) {
      if (!readSession() && !elements.staffPanel.hidden) returnToLogin();
      return;
    }
    if (
      error instanceof ApiError &&
      error.code === 'platform_admin_recipe_role_cannot_be_lowered'
    ) {
      await loadStaff();
      if (generation === getGeneration()) {
        setFeedback(elements.staffFeedback, 'Super-Admins behalten alle Rezeptrechte.', 'error');
      }
    } else if (!handleAccessError(error)) {
      setFeedback(elements.staffFeedback, 'Die Rolle konnte nicht gespeichert werden.', 'error');
    }
  } finally {
    if (generation === getGeneration()) button.disabled = false;
  }
}

async function inviteStaff(event) {
  event.preventDefault();
  const generation = getGeneration();
  setFeedback(elements.staffFeedback, 'Einladung wird gesendet.');
  elements.staffInviteButton.disabled = true;
  try {
    await authenticatedPost('/api/admin/recipes/staff/invite', {
      email: elements.inviteEmail.value,
      role: elements.staffRole.value,
    });
    if (generation !== getGeneration()) return;
    elements.staffForm.reset();
    setFeedback(elements.staffFeedback, 'Einladung gesendet.');
    await loadStaff();
  } catch (error) {
    if (generation !== getGeneration()) {
      if (!readSession() && !elements.staffPanel.hidden) returnToLogin();
      return;
    }
    if (handleAccessError(error)) return;
    if (
      error instanceof ApiError &&
      error.code === 'platform_admin_recipe_role_cannot_be_lowered'
    ) {
      await loadStaff();
      if (generation === getGeneration()) {
        setFeedback(
          elements.staffFeedback,
          'Einladung gesendet. Super-Admins behalten alle Rezeptrechte.',
        );
      }
      return;
    }
    if (error instanceof ApiError && error.code === 'invite_role_assignment_failed') {
      setFeedback(
        elements.staffFeedback,
        `Die Einladung wurde gesendet. Die Rolle fehlt noch. Nutzer-ID: ${error.payload?.userId ?? 'unbekannt'}`,
        'error',
      );
      return;
    }
    setFeedback(elements.staffFeedback, 'Die Einladung konnte nicht gesendet werden.', 'error');
  } finally {
    if (generation === getGeneration()) elements.staffInviteButton.disabled = false;
  }
}

elements.staffForm.addEventListener('submit', inviteStaff);
elements.staffRefreshButton.addEventListener('click', loadStaff);
window.addEventListener('scrappy-admin-session-lost', returnToLogin);
void openStaff();
