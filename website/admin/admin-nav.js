(() => {
  const sidebar = document.querySelector('.sidebar');
  sidebar.innerHTML = `
        <a class="brand" href="/" aria-label="Scrappy Verwaltung">
          <span class="brand-mark" aria-hidden="true">
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
              <path d="M5 14a4.5 4.5 0 0 1 1-9 6.7 6.7 0 0 1 12 0 4.5 4.5 0 0 1 1 9v7H5zM5 17h14"/>
            </svg>
          </span>
          <span>Scrappy</span>
        </a>
        <nav class="admin-nav" aria-label="Verwaltung" hidden>
          <a id="recipes-link" href="/admin/rezepte/" hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>
            Rezeptredaktion
          </a>
          <a id="staff-nav-link" href="/admin/mitarbeiter/" hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5a3.5 3.5 0 0 1 0 6.5M18 15q4 1 4 5"/></svg>
            Mitarbeiter
          </a>
          <a id="usage-link" href="/admin/" hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v18h18M8 16v-6m5 6V4m5 12V8"/></svg>
            KI-Nutzung
          </a>
        </nav>
        <div class="account-role" hidden>
          Angemeldet als
          <strong></strong>
          <button type="button" class="button-quiet">Abmelden</button>
        </div>`;
  const nav = sidebar.querySelector('nav');
  const account = sidebar.querySelector('.account-role');
  const label = account.querySelector('strong');
  const logout = account.querySelector('button');
  for (const link of nav.querySelectorAll('a')) {
    if (link.pathname === window.location.pathname) link.setAttribute('aria-current', 'page');
  }
  function show({ recipeRole, platformRole }, signOut) {
    const superAdmin = platformRole === 'supa-admin';
    nav.querySelector('#recipes-link').hidden = !recipeRole;
    nav.querySelector('#staff-nav-link').hidden = recipeRole !== 'admin';
    nav.querySelector('#usage-link').hidden = !superAdmin;
    const roles = { admin: 'Rezeptadministration', editor: 'Redaktion', reviewer: 'Prüfung' };
    label.textContent = superAdmin ? 'Super-Admin' : roles[recipeRole];
    logout.onclick = signOut;
    nav.hidden = false;
    account.hidden = false;
  }
  function hide() {
    nav.hidden = true;
    account.hidden = true;
    logout.onclick = null;
    label.textContent = '';
  }
  // Nach „Zurück“ kann der Browser die Ansicht einer früheren Sitzung wiederherstellen.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
  });
  window.ScrappyAdminNav = { show, hide };
})();
