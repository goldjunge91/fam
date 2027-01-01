(() => {
  const auth = window.ScrappyAdminAuth;
  const compare = window.ScrappyReviewDomain;
  const editor = window.ScrappyRecipeEditor;
  const reviewRoot = document.getElementById('recipe-review-content');
  const languageRoot = document.getElementById('recipe-language-content');
  const stageNames = {
    draft: 'Entwurf',
    cooking: 'Kochprüfung angefordert',
    translation: 'Kochprüfung bestanden · Übersetzung offen',
    language: 'Sprachprüfung angefordert',
    approved: 'Koch- und Sprachprüfung bestanden',
  };
  const issueNames = {
    missing_translation: 'Englischer Text fehlt',
    missing_original: 'Deutscher Ausgangstext fehlt',
    number_difference: 'Zahlen weichen ab',
    unit_difference: 'Einheiten weichen ab',
    allergen_difference: 'Allergenbezug prüfen',
  };
  const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const maxImageBytes = 5 * 1024 * 1024;
  let context = null;
  let reviewDirty = false;
  let busy = false;
  let message = '';
  let messageKind = 'info';
  let mobileLanguage = 'de';
  let uploadedPhotoKey = null;
  let uploadedFile = null;
  const photoUrls = new Map();

  function node(tag, className = '', text = '') {
    const value = document.createElement(tag);
    if (className) value.className = className;
    if (text !== '') value.textContent = text;
    return value;
  }

  function button(label, onClick, className = 'button-quiet') {
    const value = node('button', className, label);
    value.type = 'button';
    value.dataset.reviewAction = 'true';
    value.addEventListener('click', onClick);
    return value;
  }

  function field(labelText, name, options = {}) {
    const label = node('label', 'review-field');
    label.append(node('span', '', labelText));
    const input = node(options.multiline ? 'textarea' : 'input');
    input.name = name;
    if (!options.multiline && options.type) input.type = options.type;
    if (options.min !== undefined) input.min = String(options.min);
    if (options.step) input.step = options.step;
    if (options.required) input.required = true;
    if (options.autocomplete) input.autocomplete = options.autocomplete;
    if (options.placeholder) input.placeholder = options.placeholder;
    if (options.value !== undefined && options.value !== null) input.value = String(options.value);
    input.dataset.reviewField = 'true';
    input.addEventListener('input', markDirty);
    label.append(input);
    return { label, input };
  }

  function markDirty() {
    reviewDirty = true;
  }

  function clearPhotoUrls() {
    for (const url of photoUrls.values()) URL.revokeObjectURL(url);
    photoUrls.clear();
  }

  function clear() {
    context = null;
    reviewDirty = false;
    busy = false;
    setBusy(false);
    message = '';
    uploadedPhotoKey = null;
    uploadedFile = null;
    clearPhotoUrls();
    reviewRoot.replaceChildren();
    languageRoot.replaceChildren();
  }

  function confirmLeave() {
    if (!reviewDirty) return true;
    return window.confirm('Deine Prüfeingaben sind noch nicht gesendet. Eingaben verwerfen?');
  }

  function render(nextContext) {
    if (!nextContext) {
      clear();
      return;
    }
    const changedAssignment =
      !context ||
      context.id !== nextContext.id ||
      context.token.generation !== nextContext.token.generation ||
      context.token.epoch !== nextContext.token.epoch ||
      context.platformAdmin !== nextContext.platformAdmin ||
      context.review.stage !== nextContext.review.stage ||
      context.review.canDecide !== nextContext.review.canDecide;
    if (changedAssignment) {
      reviewDirty = false;
      uploadedPhotoKey = null;
      uploadedFile = null;
      clearPhotoUrls();
      message = '';
    }
    context = nextContext;
    renderLanguage(context);
    if (!reviewDirty || reviewRoot.querySelector('[name="reviewerEmail"]')) {
      const inputs = reviewDirty ? [...reviewRoot.querySelectorAll('[data-review-field]')] : [];
      const focused = document.activeElement;
      renderReview(context);
      for (const input of inputs) {
        const updated = reviewRoot.querySelector(`[name="${input.name}"]`);
        if (!updated) continue;
        updated.value = input.value;
        if (input === focused && !busy) updated.focus();
      }
    } else showMessage(message, messageKind);
    if (context.review.canDecide && ['cooking', 'language'].includes(context.review.stage)) {
      document.getElementById('review-tab').click();
    }
  }

  function renderReview(current) {
    reviewRoot.replaceChildren();
    const heading = node('header', 'review-heading');
    heading.append(node('h3', '', stageNames[current.review.stage] ?? 'Prüfstatus unbekannt'));
    heading.append(node('span', 'review-version', `Rezeptfassung ${current.version}`));
    reviewRoot.append(heading);
    if (current.review.assignee) {
      reviewRoot.append(node('p', 'review-assignee', `Zugewiesen an ${current.review.assignee}`));
    }
    renderBlockers(current.review.issues);
    renderFeedback(current.review.feedback, current);
    renderCookingRecord(current.review.cooking, current);
    renderLanguageRecord(current.review.language);
    renderReopenActions(current);

    if (current.review.canManage && current.review.stage === 'draft') {
      renderReviewRequest(current, 'requestCooking');
    }
    if (current.review.canManage && ['cooking', 'language'].includes(current.review.stage)) {
      const cancel = button('Anforderung zurücknehmen', () => {
        if (window.confirm('Offene Anforderung wirklich zurücknehmen?'))
          void performAction('cancel');
      });
      cancel.classList.add('review-cancel');
      reviewRoot.append(cancel);
    }
    if (current.review.canDecide && current.review.stage === 'cooking') {
      renderCookingDecision(current);
    }
    if (current.review.canManage && current.review.stage === 'translation') {
      renderReviewRequest(current, 'requestLanguage');
    }
    if (current.review.canDecide && current.review.stage === 'language') {
      renderLanguageDecision(current);
    }
    if (current.review.stage === 'approved') {
      reviewRoot.append(
        node('p', 'review-complete', 'Kochprüfung und Sprachprüfung sind abgeschlossen.'),
      );
    }
    if (message) renderMessage();
    setBusy(busy);
  }

  function renderBlockers(values) {
    const issues = Array.isArray(values)
      ? values.filter((value) => typeof value === 'string' && value.trim())
      : [];
    if (!issues.length) return;
    const section = node('section', 'review-blockers');
    section.append(node('h4', '', 'Noch offene Punkte'));
    const list = node('ul');
    for (const issue of issues) list.append(node('li', '', issue));
    section.append(list);
    reviewRoot.append(section);
  }

  function renderFeedback(feedback, current) {
    if (!feedback) return;
    const section = node('section', 'review-feedback');
    section.append(
      node(
        'h4',
        '',
        feedback.kind === 'language' ? 'Rückfrage zur Sprache' : 'Rückfrage zur Kochprüfung',
      ),
    );
    section.append(node('p', '', feedback.note));
    section.append(node('p', 'review-meta', `Zurückgegeben für Fassung ${feedback.version}`));
    if (feedback.minutes !== undefined || feedback.portions !== undefined) {
      section.append(
        node(
          'p',
          'review-meta',
          `${formatMeasure(feedback.minutes, 'Minute', 'Minuten')} · ${formatMeasure(feedback.portions, 'Portion', 'Portionen')}`,
        ),
      );
    }
    if (feedback.photo)
      appendPhoto(section, feedback.photo, current.token, 'Ergebnisfoto zur Rückfrage');
    reviewRoot.append(section);
  }

  function renderCookingRecord(record, current) {
    if (!record) return;
    const section = node('section', 'review-record');
    section.append(node('h4', '', 'Kochprotokoll'));
    section.append(
      node(
        'p',
        'review-meta',
        `Geprüft an Fassung ${record.version} · ${formatMeasure(record.minutes, 'Minute', 'Minuten')} · ${formatMeasure(record.portions, 'Portion', 'Portionen')}`,
      ),
    );
    if (record.note) section.append(node('p', '', record.note));
    if (record.photo) appendPhoto(section, record.photo, current.token, 'Ergebnis der Kochprüfung');
    reviewRoot.append(section);
  }

  function renderLanguageRecord(record) {
    if (!record) return;
    const section = node('section', 'review-record');
    section.append(node('h4', '', 'Sprachprotokoll'));
    section.append(node('p', 'review-meta', `Geprüft an Fassung ${record.version}`));
    if (record.note) section.append(node('p', '', record.note));
    reviewRoot.append(section);
  }

  function renderReopenActions(current) {
    if (current.role !== 'admin' || !current.review.canManage) return;
    const records = [
      current.review.cooking && {
        action: 'reopenCooking',
        label: 'Kochprüfung erneut öffnen',
        kind: 'Kochprüfung',
      },
      current.review.language && {
        action: 'reopenLanguage',
        label: 'Sprachprüfung erneut öffnen',
        kind: 'Sprachprüfung',
      },
    ].filter(Boolean);
    if (!records.length) return;
    const section = node('section', 'review-reopen-section');
    section.append(node('h4', '', 'Prüfung erneut öffnen'));
    if (['cooking', 'language'].includes(current.review.stage)) {
      section.append(node('p', 'review-meta', 'Nimm zuerst die offene Anforderung zurück.'));
    }
    for (const record of records) {
      const form = node('form', 'review-form review-reopen-form');
      const reason = field(`${record.kind} erneut öffnen · Begründung`, `reason-${record.action}`, {
        multiline: true,
        required: true,
        placeholder: 'Erkläre, warum die Prüfung erneut geöffnet werden muss.',
      });
      const reopen = button(record.label, () => {
        if (!reason.input.reportValidity()) return;
        if (['cooking', 'language'].includes(current.review.stage)) return;
        void performAction(record.action, { note: reason.input.value.trim() });
      });
      reopen.disabled = ['cooking', 'language'].includes(current.review.stage);
      form.append(reason.label, reopen);
      form.addEventListener('submit', (event) => event.preventDefault());
      section.append(form);
    }
    reviewRoot.append(section);
  }

  function renderReviewRequest(current, action) {
    const cooking = action === 'requestCooking';
    const name = cooking ? 'Kochprüfung' : 'Sprachprüfung';
    const blocked = Boolean(current.review.issues?.length);
    const section = node('section', 'review-action-section');
    section.append(node('h4', '', name));
    if (!cooking) {
      section.append(node('p', '', 'Vergleiche die gespeicherten Texte im Tab Sprachen.'));
    }
    const form = node('form', 'review-form');
    if (current.platformAdmin) {
      const self = button(
        'Selbst prüfen',
        () => {
          void performAction(action, { self: true });
        },
        'button-primary',
      );
      self.disabled = blocked;
      form.append(self);
    }
    const email = field(
      current.platformAdmin
        ? 'Oder einer anderen Person zuweisen'
        : 'E-Mail der unabhängigen prüfenden Person',
      'reviewerEmail',
      { type: 'email', autocomplete: 'off', required: true, placeholder: 'name@example.com' },
    );
    const request = button(
      'Zur ' + name + ' senden',
      () => {
        if (!email.input.reportValidity()) return;
        void performAction(action, { reviewerEmail: email.input.value.trim() });
      },
      current.platformAdmin ? 'button-quiet' : 'button-primary',
    );
    request.disabled = blocked;
    form.append(email.label, request);
    form.addEventListener('submit', (event) => event.preventDefault());
    section.append(form);
    reviewRoot.append(section);
  }

  function renderCookingDecision(current) {
    const section = node('section', 'review-action-section');
    section.append(node('h4', '', 'Kochprüfung dokumentieren'));
    const form = node('form', 'review-form review-cooking-form');
    const grid = node('div', 'review-fields-grid');
    const minutes = field('Tatsächliche Dauer · Minuten', 'minutes', {
      type: 'number',
      min: 1,
      step: 1,
      required: true,
    });
    const portions = field('Ergebnis · Portionen', 'portions', {
      type: 'number',
      min: 1,
      step: 1,
      required: true,
    });
    grid.append(minutes.label, portions.label);
    const note = field('Beobachtungen und Abweichungen', 'note', {
      multiline: true,
      placeholder: 'Was wich ab? Was sollte die Redaktion prüfen?',
    });
    const photo = field('Ergebnisfoto · optional', 'photo', { type: 'file' });
    photo.input.accept = 'image/jpeg,image/png,image/webp';
    photo.input.addEventListener('change', () => {
      uploadedPhotoKey = null;
      uploadedFile = photo.input.files?.[0] ?? null;
      markDirty();
    });
    const confirmation = reviewConfirmation(
      'Ich habe diese gespeicherte Fassung selbst gekocht und geprüft.',
    );
    const actions = node('div', 'review-actions');
    const pass = button(
      'Kochprüfung bestanden',
      () => {
        if (!minutes.input.reportValidity() || !portions.input.reportValidity()) return;
        if (!confirmation.input.checked) return showMessage('Bestätige die Kochprüfung.', 'error');
        void submitCookingDecision('passCooking', {
          minutes: numericValue(minutes.input),
          portions: numericValue(portions.input),
          note: note.input.value.trim(),
          confirmed: true,
        });
      },
      'button-primary',
    );
    const sendBack = button('Mit Rückfrage zurückgeben', () => {
      if (!note.input.value.trim())
        return showMessage('Gib für die Rückfrage einen Grund an.', 'error');
      const optionalMinutes = optionalNumericValue(minutes.input);
      const optionalPortions = optionalNumericValue(portions.input);
      if (minutes.input.value.trim() && optionalMinutes === null)
        return showMessage('Die Dauer muss eine ganze Zahl größer als null sein.', 'error');
      if (portions.input.value.trim() && optionalPortions === null)
        return showMessage('Die Portionenzahl muss eine ganze Zahl größer als null sein.', 'error');
      void submitCookingDecision('return', {
        minutes: optionalMinutes,
        portions: optionalPortions,
        note: note.input.value.trim(),
      });
    });
    actions.append(pass, sendBack);
    form.append(grid, note.label, photo.label, confirmation.label, actions);
    form.addEventListener('submit', (event) => event.preventDefault());
    section.append(form);
    reviewRoot.append(section);
    void current;
  }

  function renderLanguageDecision() {
    const section = node('section', 'review-action-section');
    section.append(node('h4', '', 'Sprachprüfung bestätigen'));
    section.append(
      node(
        'p',
        '',
        'Vergleiche Titel, Zutaten, Hinweise, Schritte und Bildbeschreibungen im Tab Sprachen.',
      ),
    );
    const form = node('form', 'review-form');
    const note = field('Prüfnotiz · optional', 'note', { multiline: true });
    const confirmation = reviewConfirmation(
      'Ich habe beide Sprachen verglichen und diese Fassung geprüft.',
    );
    const actions = node('div', 'review-actions');
    const pass = button(
      'Sprachprüfung bestanden',
      () => {
        if (!confirmation.input.checked)
          return showMessage('Bestätige die Sprachprüfung.', 'error');
        void performAction('passLanguage', { note: note.input.value.trim(), confirmed: true });
      },
      'button-primary',
    );
    const sendBack = button('Mit Rückfrage zurückgeben', () => {
      if (!note.input.value.trim())
        return showMessage('Gib für die Rückfrage einen Grund an.', 'error');
      void performAction('return', { note: note.input.value.trim() });
    });
    actions.append(pass, sendBack);
    form.append(note.label, confirmation.label, actions);
    form.addEventListener('submit', (event) => event.preventDefault());
    section.append(form);
    reviewRoot.append(section);
  }

  function reviewConfirmation(text) {
    const label = node('label', 'review-confirmation');
    const input = node('input');
    input.type = 'checkbox';
    input.name = 'confirmed';
    input.dataset.reviewField = 'true';
    input.addEventListener('change', markDirty);
    label.append(input, node('span', '', text));
    return { label, input };
  }

  function numericValue(input) {
    const value = Number(input.value);
    return Number.isInteger(value) && value > 0 ? value : null;
  }

  function optionalNumericValue(input) {
    if (!input.value.trim()) return null;
    return numericValue(input);
  }

  async function submitCookingDecision(actionName, payload) {
    const saved = await editor.saveBeforeReview();
    if (!saved) {
      showMessage(
        'Die Rezeptfassung wurde nicht gespeichert. Die Prüfung wurde nicht gesendet.',
        'error',
      );
      return;
    }
    const current = editor.getReviewContext();
    if (!editor.canPerformReviewAction(actionName, current)) {
      showMessage('Der Prüfstatus hat sich geändert. Lade die aktuelle Fassung.', 'error');
      return;
    }
    if (uploadedFile && !uploadedPhotoKey) {
      const key = await uploadReviewPhoto(uploadedFile);
      if (!key) return;
      uploadedPhotoKey = key;
    }
    void performAction(actionName, { ...payload, photo: uploadedPhotoKey });
  }

  async function uploadReviewPhoto(file) {
    if (!file) return null;
    if (!imageTypes.has(file.type) || file.size > maxImageBytes) {
      showMessage('Nutze JPEG, PNG oder WebP mit höchstens 5 MiB.', 'error');
      return null;
    }
    const current = editor.getReviewContext();
    if (!current) return null;
    busy = true;
    setBusy(true);
    showMessage('Ergebnisfoto wird übertragen.');
    try {
      const response = await auth.authenticatedResponse(
        `/api/admin/recipes/${encodeURIComponent(current.id)}/review-image`,
        { method: 'POST', headers: { 'Content-Type': file.type }, body: file },
      );
      const result = await response.json();
      if (!editor.isReviewContextCurrent(current.token)) return null;
      if (typeof result?.key !== 'string' || !result.key)
        throw new Error('invalid_review_image_response');
      return result.key;
    } catch (error) {
      if (notifySessionLoss()) return null;
      if (error instanceof auth.ApiError && error.status === 404 && current.role === 'reviewer') {
        await editor.returnAfterReview(current.token);
        return null;
      }
      showMessage(
        apiErrorMessage(error, 'Das Ergebnisfoto konnte nicht übertragen werden.'),
        'error',
      );
      return null;
    } finally {
      busy = false;
      setBusy(false);
    }
  }

  async function performAction(actionName, payload = {}) {
    const initial = editor.getReviewContext();
    if (!initial || !editor.canPerformReviewAction(actionName, initial)) {
      showMessage('Diese Prüfaktion passt nicht mehr zum aktuellen Status.', 'error');
      return;
    }
    if (actionName === 'cancel' && reviewDirty && !confirmLeave()) return;
    busy = true;
    message = '';
    setBusy(true);
    try {
      const saved = await editor.saveBeforeReview();
      if (!saved) {
        showMessage(
          'Die Rezeptfassung wurde nicht gespeichert. Die Prüfung wurde nicht gesendet.',
          'error',
        );
        return;
      }
      const current = editor.getReviewContext();
      if (!current || !editor.isReviewContextCurrent(initial.token)) return;
      if (!editor.canPerformReviewAction(actionName, current)) {
        showMessage('Der Prüfstatus hat sich geändert. Lade die aktuelle Fassung.', 'error');
        return;
      }
      const result = await auth.authenticatedPost(
        `/api/admin/recipes/${encodeURIComponent(current.id)}/review`,
        { expectedVersion: current.version, action: actionName, ...payload },
      );
      if (!editor.isReviewContextCurrent(current.token)) return;
      reviewDirty = false;
      uploadedPhotoKey = null;
      uploadedFile = null;
      if (
        (actionName === 'passCooking' ||
          actionName === 'passLanguage' ||
          actionName === 'return') &&
        current.role === 'reviewer' &&
        current.review.canDecide
      ) {
        await editor.returnAfterReview(current.token);
        return;
      }
      const applied = await editor.applyReviewDetail(result, current.token);
      if (!applied) return;
      const updated = editor.getReviewContext();
      if (updated) {
        context = updated;
        message =
          actionName === 'cancel'
            ? 'Die Anforderung wurde zurückgenommen.'
            : actionName === 'return'
              ? 'Die Fassung wurde mit Rückfrage zurückgegeben.'
              : actionName === 'reopenCooking'
                ? 'Die Kochprüfung wurde erneut geöffnet.'
                : actionName === 'reopenLanguage'
                  ? 'Die Sprachprüfung wurde erneut geöffnet.'
                  : actionName === 'passCooking'
                    ? 'Die Kochprüfung wurde gespeichert.'
                    : actionName === 'passLanguage'
                      ? 'Die Sprachprüfung wurde gespeichert.'
                      : payload.self
                        ? 'Du hast die Prüfung übernommen.'
                        : 'Die Prüfung wurde angefordert.';
        messageKind = 'success';
        renderReview(updated);
        renderLanguage(updated);
      }
    } catch (error) {
      if (notifySessionLoss()) return;
      if (
        error instanceof auth.ApiError &&
        error.status === 404 &&
        initial.role === 'reviewer' &&
        initial.review.canDecide
      ) {
        await editor.returnAfterReview(initial.token);
        return;
      }
      if (error instanceof auth.ApiError && error.status === 409 && error.payload?.current) {
        showConflict(error.payload.current, initial.token);
      } else {
        showMessage(
          apiErrorMessage(error, 'Die Prüfaktion konnte nicht gespeichert werden.'),
          'error',
        );
      }
    } finally {
      busy = false;
      setBusy(false);
    }
  }

  function showConflict(current, token) {
    message =
      'Die Rezeptfassung hat sich geändert. Lade die aktuelle Fassung, bevor du fortfährst.';
    messageKind = 'error';
    renderMessage();
    const loadCurrent = button('Aktuelle Fassung laden', async () => {
      if (reviewDirty && !confirmLeave()) return;
      reviewDirty = false;
      const applied = await editor.applyReviewDetail(current, token);
      if (applied) {
        message = 'Die aktuelle Fassung ist geladen.';
        messageKind = 'info';
        const latest = editor.getReviewContext();
        if (latest) render(latest);
      }
    });
    loadCurrent.classList.add('review-conflict-load');
    reviewRoot.append(loadCurrent);
  }

  function apiErrorMessage(error, fallback) {
    const payload = error?.payload;
    if (typeof payload?.message === 'string' && payload.message.trim()) return payload.message;
    if (Array.isArray(payload?.issues) && payload.issues.length) {
      return payload.issues
        .map((issue) => (typeof issue === 'string' ? issue : issue?.message))
        .filter((issue) => typeof issue === 'string')
        .join(' ');
    }
    if (typeof payload?.error === 'string') return payload.error;
    return fallback;
  }

  function notifySessionLoss() {
    if (auth.readSession()) return false;
    window.dispatchEvent(new CustomEvent('scrappy-admin-session-lost'));
    return true;
  }

  function showMessage(text, kind = 'info') {
    message = text;
    messageKind = kind;
    renderMessage();
  }

  function renderMessage() {
    if (!message) return;
    let status = reviewRoot.querySelector('.review-message');
    if (!status) {
      status = node('p', 'review-message');
      status.setAttribute('role', kindRole(messageKind));
      status.setAttribute('aria-live', 'polite');
      reviewRoot.prepend(status);
    }
    status.dataset.kind = messageKind;
    status.textContent = message;
  }

  function kindRole(kind) {
    return kind === 'error' ? 'alert' : 'status';
  }

  function setBusy(value) {
    // Eine Antwort ersetzt die angezeigte Fassung. Bis dahin keine parallelen Änderungen zulassen.
    document.getElementById('recipe-editor-panel').inert = value;
    for (const input of reviewRoot.querySelectorAll('button, input, textarea, select')) {
      if (!input.dataset.reviewInitiallyEnabled) {
        input.dataset.reviewInitiallyEnabled = String(!input.disabled);
      }
      input.disabled = value || input.dataset.reviewInitiallyEnabled !== 'true';
    }
  }

  function renderLanguage(current) {
    languageRoot.replaceChildren();
    const header = node('header', 'language-review-header');
    header.append(node('h3', '', 'Deutsch und Englisch vergleichen'));
    const switcher = node('div', 'language-mobile-switch');
    switcher.setAttribute('role', 'group');
    switcher.setAttribute('aria-label', 'Vergleichssprache');
    for (const [language, label] of [
      ['de', 'Deutsch'],
      ['en', 'English'],
    ]) {
      const toggle = button(label, () => {
        mobileLanguage = language;
        comparison.dataset.language = language;
        for (const candidate of switcher.querySelectorAll('button')) {
          candidate.setAttribute('aria-pressed', String(candidate.dataset.language === language));
        }
      });
      toggle.dataset.language = language;
      toggle.setAttribute('aria-pressed', String(language === mobileLanguage));
      switcher.append(toggle);
    }
    header.append(switcher);
    const comparison = node('div', 'language-comparison');
    comparison.dataset.language = mobileLanguage;
    const textSection = node('section', 'language-text-section');
    textSection.append(node('h4', '', 'Textfelder'));
    const textRows = compare.translationRows(current.draft).filter((row) => {
      if (!row.key.endsWith('.note')) return true;
      return Boolean(String(row.de ?? '').trim() || String(row.en ?? '').trim());
    });
    if (!textRows.length)
      textSection.append(node('p', 'language-empty', 'Es gibt noch keine Texte.'));
    for (const row of textRows) {
      const item = node('article', 'language-row');
      const label = node('h5', '', row.label);
      const columns = node('div', 'language-columns');
      const german = languageColumn('de', 'Deutsch', row.de, row.en);
      const english = languageColumn('en', 'English', row.en, row.de);
      columns.append(german, english);
      const flags = compare.compareText(row.de, row.en);
      const warnings = node('ul', 'language-warnings');
      for (const issue of flags)
        warnings.append(node('li', `language-warning ${issue}`, issueNames[issue]));
      item.append(label, columns);
      if (flags.length) item.append(warnings);
      textSection.append(item);
    }
    const shared = node('section', 'shared-values-section');
    shared.append(node('h4', '', 'Gemeinsame Werte'));
    const sharedList = node('dl', 'shared-values-list');
    for (const row of compare.sharedRows(current.draft)) {
      const wrapper = node('div', 'shared-value-row');
      wrapper.append(node('dt', '', row.label));
      const hasValue = row.value !== null && row.value !== undefined && String(row.value) !== '';
      const value = hasValue ? String(row.value) : 'Nicht erfasst';
      wrapper.append(node('dd', '', hasValue && row.unit ? `${value} ${row.unit}` : value));
      sharedList.append(wrapper);
    }
    shared.append(sharedList);
    languageRoot.append(header, comparison);
    comparison.append(textSection, shared);
    if (current.review.feedback?.kind === 'language') {
      languageRoot.append(
        node('p', 'language-feedback', `Rückfrage: ${current.review.feedback.note}`),
      );
    }
  }

  function languageColumn(language, label, value, counterpart) {
    const column = node('div', `language-column language-${language}`);
    column.append(node('span', 'language-column-label', label));
    if (!String(value ?? '').trim() && String(counterpart ?? '').trim()) {
      column.append(
        node(
          'p',
          'language-missing',
          language === 'en' ? 'Übersetzung fehlt' : 'Ausgangstext fehlt',
        ),
      );
    } else {
      column.append(node('p', '', String(value ?? '').trim() || 'Keine Angabe'));
    }
    return column;
  }

  function formatMeasure(value, singular, plural) {
    if (value === null || value === undefined || value === '') return 'Nicht erfasst';
    return `${value} ${Number(value) === 1 ? singular : plural}`;
  }

  function appendPhoto(parent, key, token, alt) {
    const slot = node('div', 'review-photo-slot');
    slot.dataset.reviewPhotoKey = key;
    const cached = photoUrls.get(key);
    if (cached) {
      const image = node('img', 'review-photo', '');
      image.src = cached;
      image.alt = alt;
      slot.append(image);
    } else {
      slot.append(node('p', 'review-photo-status', 'Ergebnisfoto wird geladen …'));
    }
    parent.append(slot);
    if (!cached) void loadPhoto(key, token, alt);
  }

  async function loadPhoto(key, token, alt) {
    if (photoUrls.has(key) || !editor.isReviewContextCurrent(token)) return;
    try {
      const current = editor.getReviewContext();
      if (!current || current.token.id !== token.id) return;
      const response = await auth.authenticatedResponse(
        `/api/admin/recipes/${encodeURIComponent(current.id)}/review-image/${encodeURIComponent(key)}`,
      );
      const blob = await response.blob();
      if (!editor.isReviewContextCurrent(token)) return;
      const url = URL.createObjectURL(blob);
      photoUrls.set(key, url);
      for (const slot of reviewRoot.querySelectorAll(
        `[data-review-photo-key="${CSS.escape(key)}"]`,
      )) {
        const image = node('img', 'review-photo');
        image.src = url;
        image.alt = alt;
        slot.replaceChildren(image);
      }
    } catch (error) {
      if (notifySessionLoss()) return;
      if (
        error instanceof auth.ApiError &&
        error.status === 404 &&
        context?.role === 'reviewer' &&
        context.review.canDecide
      ) {
        await editor.returnAfterReview(token);
        return;
      }
      const slot = reviewRoot.querySelector(`[data-review-photo-key="${CSS.escape(key)}"]`);
      if (slot)
        slot.replaceChildren(
          node(
            'p',
            'review-photo-status',
            apiErrorMessage(error, 'Foto konnte nicht geladen werden.'),
          ),
        );
    }
  }

  window.addEventListener('beforeunload', (event) => {
    if (reviewDirty && context && editor.isReviewContextCurrent(context.token)) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  window.ScrappyRecipeReviews = {
    clear,
    confirmLeave,
    hasUnsaved: () => reviewDirty,
    render,
  };
})();
