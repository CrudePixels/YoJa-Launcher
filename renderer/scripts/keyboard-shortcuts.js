// Keyboard Shortcuts Handler
(function() {
    'use strict';

    document.addEventListener('keydown', function(e) {
        // ESC to close modals
        if (e.key === 'Escape') {
            const modals = document.querySelectorAll('.modal-overlay:not(.hidden)');
            modals.forEach(modal => {
                modal.classList.add('hidden');
            });
        }
        
        // Ctrl+Shift+I to toggle devtools
        if (e.ctrlKey && e.shiftKey && e.key === 'I') {
            if (typeof require !== 'undefined') {
                const { ipcRenderer } = require('electron');
                ipcRenderer.send('toggle-devtools');
            }
        }
    });
})();
