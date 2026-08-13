if (typeof module !== 'undefined') {
    try {
        const {contextBridge, ipcRenderer} = require('electron');

        contextBridge.exposeInMainWorld('regenerateButton', {
            addEventListener(type, listener) {
                switch (type) {
                    case 'click':
                        ipcRenderer.on('regenerate', (_, data) => listener(data))
                        break;
                }
            }
        });
    }
    catch (err) {
        console.error(err);
    }
}
