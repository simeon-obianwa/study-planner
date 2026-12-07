const snapshotSection = document.getElementById('workspace-snapshot');

if (snapshotSection) {
    const triggerButtons = Array.from(
        snapshotSection.querySelectorAll('[data-snapshot-target]')
    );
    const detailsContainer = document.getElementById('snapshot-details');
    const detailPanels = Array.from(
        snapshotSection.querySelectorAll('[data-snapshot-panel]')
    );
    const closeButtons = Array.from(
        snapshotSection.querySelectorAll('[data-snapshot-close]')
    );

    let activeKey = null;

    const closeSnapshotDetails = (restoreFocus = false) => {
        const previousKey = activeKey;
        activeKey = null;

        triggerButtons.forEach((button) => {
            button.classList.remove('is-selected');
            button.setAttribute('aria-expanded', 'false');
            const cue = button.querySelector('.stat-cue');
            if (cue) {
                cue.textContent = 'View details';
            }
        });

        detailPanels.forEach((panel) => {
            panel.hidden = true;
        });

        if (detailsContainer) {
            detailsContainer.hidden = true;
        }

        if (restoreFocus && previousKey) {
            const activeButton = triggerButtons.find(
                (btn) => btn.dataset.snapshotTarget === previousKey
            );
            activeButton?.focus();
        }
    };

    const openSnapshotDetails = (targetKey) => {
        if (activeKey === targetKey) {
            closeSnapshotDetails(false);
            return;
        }

        activeKey = targetKey;

        triggerButtons.forEach((button) => {
            const isSelected = button.dataset.snapshotTarget === targetKey;
            button.classList.toggle('is-selected', isSelected);
            button.setAttribute('aria-expanded', String(isSelected));
            const cue = button.querySelector('.stat-cue');
            if (cue) {
                cue.textContent = isSelected ? 'Hide details' : 'View details';
            }
        });

        detailPanels.forEach((panel) => {
            panel.hidden = panel.dataset.snapshotPanel !== targetKey;
        });

        if (detailsContainer) {
            detailsContainer.hidden = false;
            detailsContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    };

    triggerButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const targetKey = button.dataset.snapshotTarget;
            if (targetKey) {
                openSnapshotDetails(targetKey);
            }
        });
    });

    closeButtons.forEach((button) => {
        button.addEventListener('click', () => closeSnapshotDetails(true));
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && activeKey !== null) {
            closeSnapshotDetails(true);
        }
    });
}