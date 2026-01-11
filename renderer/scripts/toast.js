// Toast Notification System
class ToastManager {
    constructor() {
        this.container = null;
        this.toasts = [];
        this.init();
    }

    init() {
        // Create toast container if it doesn't exist
        this.container = document.getElementById('toast-container');
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'toast-container';
            this.container.className = 'toast-container';
            document.body.appendChild(this.container);
        }
    }

    show(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const closeBtn = document.createElement('button');
        closeBtn.className = 'toast-close';
        closeBtn.innerHTML = '×';
        closeBtn.onclick = () => this.hide(toast);
        
        const title = document.createElement('div');
        title.className = 'toast-title';
        title.textContent = type.charAt(0).toUpperCase() + type.slice(1);
        
        const msg = document.createElement('div');
        msg.className = 'toast-message';
        msg.textContent = message;
        
        const header = document.createElement('div');
        header.className = 'toast-header';
        header.appendChild(title);
        header.appendChild(closeBtn);
        
        toast.appendChild(header);
        toast.appendChild(msg);
        
        this.container.appendChild(toast);
        this.toasts.push(toast);
        
        // Auto-hide after duration
        if (duration > 0) {
            setTimeout(() => this.hide(toast), duration);
        }
        
        return toast;
    }

    hide(toast) {
        if (toast && toast.parentNode) {
            toast.style.animation = 'slideInRight 0.3s ease-out reverse';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
                const index = this.toasts.indexOf(toast);
                if (index > -1) {
                    this.toasts.splice(index, 1);
                }
            }, 300);
        }
    }

    success(message, duration = 3000) {
        return this.show(message, 'success', duration);
    }

    error(message, duration = 5000) {
        return this.show(message, 'error', duration);
    }

    warning(message, duration = 4000) {
        return this.show(message, 'warning', duration);
    }

    info(message, duration = 3000) {
        return this.show(message, 'info', duration);
    }
}

// Initialize global toast manager
if (typeof window !== 'undefined') {
    window.toastManager = new ToastManager();
    window.ToastManager = ToastManager;
}
