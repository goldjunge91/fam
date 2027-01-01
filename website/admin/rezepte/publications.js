(() => {
  const auth = window.ScrappyAdminAuth;
  const editor = window.ScrappyRecipeEditor;
  const publicationDomain = window.ScrappyPublicationDomain;
  const reviewModule = window.ScrappyRecipeReviews;
  const root = document.getElementById('recipe-publication-content');
  const statusLabels = {
    unpublished: 'Nicht veröffentlicht',
    published: 'Veröffentlicht',
    withdrawn: 'Zurückgezogen',
    archived: 'Archiviert',
  };
  const actionLabels = {
    edit: 'Bearbeitung',
    requestCooking: 'Kochprüfung angefordert',
    passCooking: 'Kochprüfung bestanden',
    requestLanguage: 'Sprachprüfung angefordert',
    passLanguage: 'Sprachprüfung bestanden',
    return: 'Mit Rückfrage zurückgegeben',
    cancel: 'Anforderung zurückgenommen',
    reopenCooking: 'Kochprüfung erneut geöffnet',
    reopenLanguage: 'Sprachprüfung erneut geöffnet',
    publish: 'Veröffentlicht',
    withdraw: 'Zurückgezogen',
    withdrawEnglish: 'Englisch zurückgezogen',
    archive: 'Archiviert',
    unarchive: 'Archivierung aufgehoben',
    restore: 'Als Entwurf wiederhergestellt',
  };
  let context = null;
  let message = '';
  let messageKind = 'info';
  let busy = false;
  let history = null;
  let historyError = '';
  let historyLoading = false;
  let historyCursor = null;
  let historySequence = 0;
  let historySignature = '';
  let selectedLanguages = new Set();
  let compareResult = null;
  let compareLoadingVersion = null;
  let conflictDetail = null;

  function node(tag, className = '', text = '') {
    const value = document.createElement(tag);
    if (className) value.className = className;
    if (text !== '') value.textContent = text;
    return value;
  }

  function button(label, handler, className = 'button-quiet') {
    const value = node('button', className, label);
    value.type = 'button';
    value.addEventListener('click', handler);
    return value;
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.valueOf())
      ? 'Zeit unbekannt'
      : new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  function clear() {
    historySequence += 1;
    context = null;
    history = null;
    historyError = '';
    historyLoading = false;
    historyCursor = null;
    historySignature = '';
    selectedLanguages = new Set();
    compareResult = null;
    compareLoadingVersion = null;
    conflictDetail = null;
    busy = false;
    message = '';
    document.getElementById('publication-tab').hidden = false;
    document.getElementById('publication-panel').hidden = true;
    root.replaceChildren();
  }

  function canReadHistory(current) {
    return current.role === 'editor' || current.role === 'admin';
  }

  function render(nextContext) {
    if (!nextContext) {
      clear();
      return;
    }
    const isNewRecipe =
      !context ||
      context.id !== nextContext.id ||
      context.token.generation !== nextContext.token.generation;
    const versionChanged = Boolean(context && context.version !== nextContext.version);
    const signature = [
      nextContext.id,
      nextContext.version,
      nextContext.review.stage,
      nextContext.publication.status,
      nextContext.publication.publishedVersion ?? '',
    ].join(':');
    if (isNewRecipe) {
      history = null;
      historyError = '';
      historyCursor = null;
      selectedLanguages = new Set();
      compareResult = null;
      conflictDetail = null;
      message = '';
    } else if (signature !== historySignature) {
      historySequence += 1;
      historyLoading = false;
      history = null;
      historyError = '';
      historyCursor = null;
      compareResult = null;
      if (versionChanged) {
        selectedLanguages = new Set();
        if (messageKind === 'success') message = '';
      }
    }
    historySignature = signature;
    context = nextContext;
    renderPanel();
    if (canReadHistory(context) && history === null && !historyLoading) void loadHistory(context);
  }

  function renderPanel() {
    if (!context) return;
    const publicationTab = document.getElementById('publication-tab');
    const publicationPanel = document.getElementById('publication-panel');
    publicationTab.hidden = context.role === 'reviewer';
    if (publicationTab.hidden) {
      publicationPanel.hidden = true;
      if (publicationTab.getAttribute('aria-selected') === 'true') {
        document.getElementById('review-tab').click();
      }
    }
    root.replaceChildren();
    const heading = node('header', 'publication-heading');
    heading.append(node('h3', '', 'Freigabe und Verlauf'));
    heading.append(
      node(
        'span',
        'publication-status',
        statusLabels[context.publication.status] ?? 'Status unbekannt',
      ),
    );
    root.append(heading);

    const summary = node('dl', 'publication-summary');
    summary.append(summaryRow('Aktuelle Rezeptfassung', String(context.version)));
    if (context.publication.publishedVersion !== null) {
      summary.append(
        summaryRow('Letzte Live-Fassung', String(context.publication.publishedVersion)),
      );
    }
    const languages = context.publication.languages.length
      ? context.publication.languages
          .map((language) => (language === 'de' ? 'Deutsch' : 'English'))
          .join(' · ')
      : 'Keine';
    summary.append(summaryRow('Live-Sprachen', languages));
    root.append(summary);

    if (message) {
      const notice = node('p', 'publication-message', message);
      notice.dataset.kind = messageKind;
      root.append(notice);
    }
    if (conflictDetail) renderConflict();
    if (context.role === 'admin') renderAdminActions();
    else if (context.role === 'reviewer') {
      root.append(
        node(
          'p',
          'publication-meta',
          'Veröffentlichung und Verlauf sind nur für Redaktion und Administration verfügbar.',
        ),
      );
    }
    if (canReadHistory(context)) renderHistory();
  }

  function summaryRow(label, value) {
    const row = node('div', 'publication-summary-row');
    row.append(node('dt', '', label), node('dd', '', value));
    return row;
  }

  function renderAdminActions() {
    const current = context;
    const hasOpenReview = ['cooking', 'language'].includes(current.review.stage);
    if (current.publication.status === 'archived') {
      const section = node('section', 'publication-action-section');
      section.append(node('h4', '', 'Archiviert'));
      section.append(
        node(
          'p',
          '',
          'Das Archiv sperrt Bearbeitung und Prüfaktionen. Entarchivieren veröffentlicht nichts und setzt die Prüfung zurück.',
        ),
      );
      const unarchive = button(
        'Entarchivieren',
        () => void performAction('unarchive'),
        'button-primary',
      );
      unarchive.disabled = busy || hasOpenReview;
      section.append(unarchive);
      root.append(section);
      return;
    }

    renderPublishSection(current, hasOpenReview);
    if (current.publication.status === 'published') renderWithdrawSection(current);
    renderArchiveSection(current, hasOpenReview);
  }

  function renderPublishSection(current, hasOpenReview) {
    const section = node('section', 'publication-action-section');
    section.append(node('h4', '', 'Veröffentlichen'));
    section.append(node('p', '', 'Wähle die freigegebenen Sprachen für diese Rezeptfassung.'));
    const available = publicationDomain.allowedLanguages(current.review);
    const missing = publicationDomain.missingWeights(current.draft);
    if (hasOpenReview) {
      section.append(
        node(
          'p',
          'publication-blocker',
          'Schließe die laufende Prüfanforderung ab oder nimm sie zurück.',
        ),
      );
    }
    if (!available.includes('de')) {
      section.append(
        node('p', 'publication-blocker', 'Die deutsche Kochprüfung ist noch nicht bestanden.'),
      );
    }
    if (missing.length) {
      const blocker = node('div', 'publication-blocker');
      blocker.append(node('p', '', 'Für die Veröffentlichung fehlen Gesamtgewichte in Gramm:'));
      const list = node('ul');
      for (const item of missing) list.append(node('li', '', item.label));
      blocker.append(list);
      section.append(blocker);
    }

    const choices = node('div', 'publication-language-choices');
    const deLabel = languageChoice('Deutsch', 'de', available.includes('de'));
    const enLabel = languageChoice('English', 'en', available.includes('en'));
    choices.append(deLabel.label, enLabel.label);
    const publish = button(
      'Veröffentlichen',
      () => {
        const languages = ['de', ...(selectedLanguages.has('en') ? ['en'] : [])];
        void performAction('publish', { languages });
      },
      'button-primary',
    );
    publish.disabled =
      busy || !selectedLanguages.has('de') || !publicationDomain.canPerform('publish', current);
    section.append(choices, publish);
    root.append(section);

    function updateButton() {
      publish.disabled =
        busy || !selectedLanguages.has('de') || !publicationDomain.canPerform('publish', current);
      enLabel.input.disabled = busy || !available.includes('en') || !selectedLanguages.has('de');
    }

    deLabel.input.checked = selectedLanguages.has('de');
    enLabel.input.checked = selectedLanguages.has('en');
    deLabel.input.disabled = busy || !available.includes('de');
    updateButton();
    deLabel.input.addEventListener('change', () => {
      if (deLabel.input.checked) selectedLanguages.add('de');
      else {
        selectedLanguages.delete('de');
        selectedLanguages.delete('en');
        enLabel.input.checked = false;
      }
      updateButton();
    });
    enLabel.input.addEventListener('change', () => {
      if (enLabel.input.checked) selectedLanguages.add('en');
      else selectedLanguages.delete('en');
      updateButton();
    });
  }

  function languageChoice(text, language, available) {
    const label = node('label', 'publication-language-choice');
    const input = node('input');
    input.type = 'checkbox';
    input.value = language;
    input.disabled = !available;
    label.append(input, node('span', '', text));
    if (!available) label.append(node('small', '', 'Freigabe fehlt'));
    return { label, input };
  }

  function renderWithdrawSection(current) {
    const section = node('section', 'publication-action-section');
    section.append(node('h4', '', 'Veröffentlichung zurückziehen'));
    section.append(node('p', '', 'Der Rückzug bleibt auch bei einer offenen Prüfung verfügbar.'));
    const actions = node('div', 'publication-actions');
    const withdraw = button('Alle Live-Sprachen zurückziehen', () => {
      void performAction('withdraw');
    });
    withdraw.disabled = busy || !publicationDomain.canPerform('withdraw', current);
    actions.append(withdraw);
    if (current.publication.languages.includes('en')) {
      const withdrawEnglish = button('Nur Englisch zurückziehen', () => {
        void performAction('withdrawEnglish');
      });
      withdrawEnglish.disabled = busy || !publicationDomain.canPerform('withdrawEnglish', current);
      actions.append(withdrawEnglish);
    }
    section.append(actions);
    root.append(section);
  }

  function renderArchiveSection(current, hasOpenReview) {
    const section = node('section', 'publication-action-section');
    section.append(node('h4', '', 'Archiv'));
    section.append(
      node(
        'p',
        '',
        'Das Archiv sperrt die Rezeptbearbeitung. Eine vorhandene Live-Fassung wird beim Archivieren entfernt.',
      ),
    );
    if (hasOpenReview) {
      section.append(
        node(
          'p',
          'publication-blocker',
          'Schließe die laufende Prüfanforderung ab oder nimm sie zurück.',
        ),
      );
    }
    const archive = button('Rezept archivieren', () => {
      void performAction('archive');
    });
    archive.disabled = busy || !publicationDomain.canPerform('archive', current);
    section.append(archive);
    root.append(section);
  }

  function renderHistory() {
    const section = node('section', 'publication-history');
    section.append(node('h4', '', 'Verlauf'));
    if (context.role === 'editor') {
      section.append(
        node('p', 'publication-meta', 'Der Verlauf zeigt die eigenen Rezeptfassungen.'),
      );
    }
    if (historyLoading && !history?.length) {
      section.append(node('p', 'publication-meta', 'Verlauf wird geladen …'));
    } else if (historyError) {
      section.append(node('p', 'publication-blocker', historyError));
      section.append(button('Erneut laden', () => void loadHistory(context)));
    } else if (!history?.length) {
      section.append(node('p', 'publication-meta', 'Noch keine gespeicherten Fassungen.'));
    }
    if (context.publication.publishedVersion !== null) {
      const compareLabel =
        context.publication.status === 'published'
          ? 'Mit der Live-Fassung vergleichen'
          : 'Mit der zuletzt veröffentlichten Fassung vergleichen';
      const compareLive = button(compareLabel, () => {
        const label =
          context.publication.status === 'published'
            ? `Live-Fassung ${context.publication.publishedVersion}`
            : `Zuletzt veröffentlichte Fassung ${context.publication.publishedVersion}`;
        void compareVersion(context.publication.publishedVersion, label);
      });
      compareLive.disabled = busy || compareLoadingVersion !== null;
      section.append(compareLive);
    }
    if (compareLoadingVersion !== null) {
      section.append(
        node('p', 'publication-meta', `Fassung ${compareLoadingVersion} wird geladen …`),
      );
    } else if (compareResult) {
      renderComparison(section);
    }
    if (history?.length) {
      const list = node('ol', 'publication-history-list');
      for (const entry of history) {
        const row = node('li', 'publication-history-row');
        const detail = node('div', 'publication-history-detail');
        detail.append(
          node('strong', '', `Fassung ${entry.version} · ${entry.title || 'Ohne Titel'}`),
        );
        const authorId = String(entry.authorId ?? 'unbekannt');
        const shortAuthor = authorId.length > 8 ? authorId.slice(0, 8) : authorId;
        const metadata = node(
          'span',
          'publication-history-meta',
          `${formatDate(entry.createdAt)} · ${actionLabels[entry.action] ?? entry.action} · Person ${shortAuthor}`,
        );
        metadata.title = authorId;
        detail.append(metadata);
        const actions = node('div', 'publication-actions');
        if (entry.version !== context.version) {
          const compare = button('Vergleichen', () => {
            void compareVersion(entry.version, `Fassung ${entry.version}`);
          });
          compare.title = `Fassung ${entry.version} mit dem aktuellen Entwurf vergleichen`;
          compare.disabled = busy || compareLoadingVersion !== null;
          actions.append(compare);
        }
        if (publicationDomain.canPerform('restore', context) && entry.version !== context.version) {
          const restore = button('Wiederherstellen', () => {
            void performAction('restore', { sourceVersion: entry.version });
          });
          restore.title = `Fassung ${entry.version} als neuen Entwurf wiederherstellen`;
          restore.disabled = busy || hasOpenReview(context);
          actions.append(restore);
        }
        row.append(detail, actions);
        list.append(row);
      }
      section.append(list);
    }
    if (historyCursor !== null && !historyError) {
      const more = button(
        historyLoading ? 'Lädt …' : 'Ältere Fassungen laden',
        () => void loadHistory(context, historyCursor),
      );
      more.disabled = busy || historyLoading;
      section.append(more);
    }
    root.append(section);
  }

  function hasOpenReview(current) {
    return ['cooking', 'language'].includes(current.review.stage);
  }

  function renderComparison(parent) {
    const section = node('section', 'publication-comparison');
    section.append(node('h5', '', `${compareResult.label} · aktueller Entwurf ${context.version}`));
    if (
      compareResult.label.startsWith('Live-Fassung') &&
      !publicationDomain.isLiveEnglishPublished(context.publication)
    ) {
      section.append(
        node(
          'p',
          'publication-meta',
          'Live veröffentlicht ist nur Deutsch. Die englischen Texte im Vergleich stammen aus dem aktuellen Entwurf und sind nicht im Katalog sichtbar.',
        ),
      );
    }
    if (!compareResult.differences.length) {
      section.append(node('p', '', 'Die Fassungen enthalten dieselben Daten.'));
    } else {
      const list = node('ol', 'publication-difference-list');
      for (const difference of compareResult.differences) {
        const item = node('li', 'publication-difference');
        item.append(node('strong', '', difference.label));
        item.append(node('p', '', `Vorher: ${difference.before}`));
        item.append(node('p', '', `Jetzt: ${difference.after}`));
        list.append(item);
      }
      section.append(list);
    }
    parent.append(section);
  }

  async function loadHistory(current, before = null) {
    if (!current || !canReadHistory(current)) return;
    const sequence = ++historySequence;
    const token = current.token;
    historyLoading = true;
    historyError = '';
    renderPanel();
    const query = before === null ? '' : `?before=${encodeURIComponent(before)}`;
    try {
      const result = await auth.authenticatedGet(
        `/api/admin/recipes/${encodeURIComponent(current.id)}/history${query}`,
      );
      if (sequence !== historySequence || !editor.isPublicationContextCurrent(token)) return;
      if (
        !Array.isArray(result?.versions) ||
        (result.nextBefore !== null &&
          result.nextBefore !== undefined &&
          !Number.isInteger(result.nextBefore))
      ) {
        throw new Error('invalid_history_response');
      }
      const existing = before === null ? [] : (history ?? []);
      const versions = new Map(existing.map((entry) => [entry.version, entry]));
      for (const entry of result.versions) {
        if (
          !Number.isInteger(entry.version) ||
          typeof entry.createdAt !== 'string' ||
          typeof entry.action !== 'string'
        ) {
          throw new Error('invalid_history_entry');
        }
        versions.set(entry.version, entry);
      }
      history = [...versions.values()].sort((left, right) => right.version - left.version);
      historyCursor = Number.isInteger(result.nextBefore) ? result.nextBefore : null;
    } catch (error) {
      if (sessionLost(token)) return;
      if (error instanceof auth.ApiError && error.status === 404) {
        await editor.returnAfterReview(token);
        return;
      }
      if (sequence === historySequence && editor.isPublicationContextCurrent(token)) {
        historyError = errorMessage(error, 'Der Verlauf konnte nicht geladen werden.');
      }
    } finally {
      if (sequence === historySequence) {
        historyLoading = false;
        if (editor.isPublicationContextCurrent(token)) renderPanel();
      }
    }
  }

  async function compareVersion(version, label) {
    const current = editor.getReviewContext();
    if (!current || !Number.isInteger(version)) return;
    const token = current.token;
    compareLoadingVersion = version;
    compareResult = null;
    renderPanel();
    try {
      let beforeDraft;
      if (version === current.version) {
        beforeDraft = current.draft;
      } else {
        const result = await auth.authenticatedGet(
          `/api/admin/recipes/${encodeURIComponent(current.id)}/history/${encodeURIComponent(version)}`,
        );
        if (!editor.isPublicationContextCurrent(token)) return;
        if (result?.version !== version || !result?.draft)
          throw new Error('invalid_history_version');
        beforeDraft = result.draft;
      }
      if (!editor.isPublicationContextCurrent(token)) return;
      compareResult = {
        label,
        differences: publicationDomain.compareDrafts(beforeDraft, current.draft),
      };
    } catch (error) {
      if (sessionLost(token)) return;
      if (error instanceof auth.ApiError && error.status === 404) {
        await editor.returnAfterReview(token);
        return;
      }
      message = errorMessage(error, 'Die Fassung konnte nicht verglichen werden.');
      messageKind = 'error';
    } finally {
      if (editor.isPublicationContextCurrent(token)) {
        compareLoadingVersion = null;
        renderPanel();
      }
    }
  }

  async function performAction(action, extra = {}) {
    const initial = editor.getReviewContext();
    if (!initial || !publicationDomain.canPerform(action, initial)) {
      showMessage('Diese Aktion ist für Rolle oder Prüfstatus nicht verfügbar.', 'error');
      return;
    }
    if (reviewModule?.hasUnsaved?.() && !reviewModule.confirmLeave()) return;
    const discardReviewInputs = Boolean(reviewModule?.hasUnsaved?.());
    busy = true;
    message = '';
    editor.setPublicationBusy(true);
    renderPanel();
    try {
      const saved = await editor.saveBeforeReview();
      if (!saved) {
        showMessage(
          'Der Entwurf ist nicht gespeichert. Die Aktion wurde nicht ausgeführt.',
          'error',
        );
        return;
      }
      const current = editor.getReviewContext();
      if (!current || !editor.isPublicationContextCurrent(initial.token)) return;
      if (!publicationDomain.canPerform(action, current)) {
        showMessage('Rolle oder Prüfstatus hat sich geändert. Lade die aktuelle Fassung.', 'error');
        return;
      }
      if (action === 'publish') {
        selectedLanguages = new Set(extra.languages);
        renderPanel();
      }
      if (!confirmAction(action, current, extra)) return;
      const body = { expectedVersion: current.version, action, ...extra };
      const result = await auth.authenticatedPost(
        `/api/admin/recipes/${encodeURIComponent(current.id)}/publication`,
        body,
      );
      if (!editor.isPublicationContextCurrent(current.token)) return;
      if (!isPublicationDetail(result, current.id)) throw new Error('invalid_publication_response');
      if (discardReviewInputs) reviewModule?.clear();
      const applied = await editor.applyPublicationDetail(result, current.token);
      if (!applied) return;
      context = editor.getReviewContext();
      history = null;
      historyCursor = null;
      historyError = '';
      conflictDetail = null;
      message = successMessage(action, extra.sourceVersion, current);
      messageKind = 'success';
      if (context) render(context);
      return true;
    } catch (error) {
      if (sessionLost(initial.token)) return;
      if (error instanceof auth.ApiError && error.status === 404) {
        await editor.returnAfterReview(initial.token);
        return;
      }
      if (
        error instanceof auth.ApiError &&
        error.status === 409 &&
        isPublicationDetail(error.payload?.current, initial.id)
      ) {
        conflictDetail = error.payload.current;
        showMessage(
          'Die Rezeptfassung hat sich geändert. Lade die Serverfassung vor der nächsten Aktion.',
          'error',
        );
      } else {
        showMessage(errorMessage(error, 'Die Aktion konnte nicht gespeichert werden.'), 'error');
      }
    } finally {
      busy = false;
      editor.setPublicationBusy(false);
      if (context && editor.isPublicationContextCurrent(context.token)) renderPanel();
    }
  }

  function renderConflict() {
    const section = node('section', 'publication-conflict');
    section.append(node('h4', '', `Serverfassung ${conflictDetail.version}`));
    section.append(
      node(
        'p',
        '',
        'Deine gespeicherten Eingaben bleiben offen. Lade die Serverfassung nur, wenn du den lokalen Stand ersetzen möchtest.',
      ),
    );
    const load = button('Serverfassung laden', () => {
      if (!context || !conflictDetail) return;
      if (!window.confirm('Den aktuellen Entwurf durch die Serverfassung ersetzen?')) return;
      const current = context;
      const detail = conflictDetail;
      conflictDetail = null;
      void editor.applyPublicationDetail(detail, current.token).then((applied) => {
        if (!applied) return;
        context = editor.getReviewContext();
        history = null;
        historyCursor = null;
        message = 'Serverfassung geladen.';
        messageKind = 'info';
        if (context) render(context);
      });
    });
    section.append(load);
    root.append(section);
  }

  function isPublicationDetail(result, id) {
    return Boolean(
      result &&
        result.id === id &&
        Number.isInteger(result.version) &&
        result.draft &&
        result.publication &&
        ['unpublished', 'published', 'withdrawn', 'archived'].includes(result.publication.status) &&
        Array.isArray(result.publication.languages),
    );
  }

  function successMessage(action, sourceVersion, previousContext) {
    if (action === 'publish') {
      return extraPublicationLanguagesWereReduced(previousContext)
        ? 'Deutsch ist veröffentlicht. Die englische Live-Fassung ist zurückgezogen.'
        : 'Die ausgewählten Sprachen sind veröffentlicht.';
    }
    if (action === 'withdrawEnglish') return 'Die englische Live-Fassung ist zurückgezogen.';
    if (action === 'withdraw') return 'Die Veröffentlichung ist zurückgezogen.';
    if (action === 'archive') return 'Das Rezept ist archiviert.';
    if (action === 'unarchive') return 'Das Rezept ist entarchiviert und bleibt unveröffentlicht.';
    if (action === 'restore')
      return `Fassung ${sourceVersion} ist als neuer Entwurf wiederhergestellt. Die Prüfungen müssen erneut erfolgen.`;
    return 'Die Änderung ist gespeichert.';
  }

  function extraPublicationLanguagesWereReduced(previousContext) {
    return (
      previousContext?.publication.languages.includes('en') &&
      previousContext.publication.status === 'published' &&
      selectedLanguages.has('de') &&
      !selectedLanguages.has('en')
    );
  }

  function confirmAction(action, current, extra) {
    const title = current.draft.base.title || 'dieses Rezept';
    if (action === 'publish') {
      const languages = extra.languages
        .map((language) => (language === 'de' ? 'Deutsch' : 'English'))
        .join(' und ');
      const englishWithdrawal =
        extra.languages.length === 1 && current.publication.languages.includes('en')
          ? ' Die bisherige englische Live-Fassung wird dabei zurückgezogen.'
          : '';
      return window.confirm(
        `„${title}“, Fassung ${current.version}, auf ${languages} veröffentlichen?${englishWithdrawal}`,
      );
    }
    if (action === 'restore') {
      return window.confirm(
        `Fassung ${extra.sourceVersion} als neuen Entwurf wiederherstellen? Aktuelle Arbeitsfassung: ${current.version}. Die Prüfungen beginnen erneut.`,
      );
    }
    if (action === 'archive') {
      return window.confirm(
        `„${title}“, Fassung ${current.version}, archivieren und aus dem Katalog entfernen?`,
      );
    }
    if (action === 'withdrawEnglish') {
      return window.confirm(
        `Die englische Live-Fassung von „${title}“, Fassung ${current.publication.publishedVersion ?? current.version}, zurückziehen?`,
      );
    }
    if (action === 'withdraw') {
      return window.confirm(
        `Die Live-Fassung ${current.publication.publishedVersion ?? current.version} von „${title}“ vollständig zurückziehen?`,
      );
    }
    if (action === 'unarchive') {
      return window.confirm(
        `Archivierung von „${title}“, Fassung ${current.version}, aufheben? Das Rezept bleibt unveröffentlicht.`,
      );
    }
    return true;
  }

  function showMessage(value, kind) {
    message = value;
    messageKind = kind;
    renderPanel();
  }

  function sessionLost(token) {
    if (auth.getGeneration() === token.generation || auth.readSession()) return false;
    window.dispatchEvent(new CustomEvent('scrappy-admin-session-lost'));
    return true;
  }

  function errorMessage(error, fallback) {
    const payload = error?.payload;
    if (typeof payload?.message === 'string' && payload.message.trim()) return payload.message;
    if (Array.isArray(payload?.issues) && payload.issues.length) {
      return payload.issues.filter((issue) => typeof issue === 'string').join(' ');
    }
    return fallback;
  }

  async function unarchive() {
    if (busy) return false;
    const restored = await performAction('unarchive');
    if (!restored && context && messageKind === 'error' && message)
      document.getElementById('publication-tab').click();
    return Boolean(restored);
  }

  window.ScrappyRecipePublication = { clear, render, unarchive };
})();
