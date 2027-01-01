(() => {
  const tabs = [...document.querySelectorAll('.editor-tabs [role="tab"]')];
  const visibleTabs = () => tabs.filter((tab) => !tab.hidden);

  function selectTab(selected) {
    if (selected.hidden) return;
    for (const tab of tabs) {
      const active = selected === tab;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      const currentTabs = visibleTabs();
      const currentIndex = currentTabs.indexOf(tab);
      if (currentIndex < 0) return;
      const next = {
        Home: 0,
        End: currentTabs.length - 1,
        ArrowLeft: (currentIndex + currentTabs.length - 1) % currentTabs.length,
        ArrowRight: (currentIndex + 1) % currentTabs.length,
      }[event.key];
      if (typeof next !== 'number') return;
      event.preventDefault();
      selectTab(currentTabs[next]);
      currentTabs[next].focus();
    });
  }

  document.getElementById('recipe-list-panel').addEventListener('click', (event) => {
    if (event.target.closest('button')) selectTab(tabs[0]);
  });
})();
