try {
    const { contextBridge, ipcRenderer } = require('electron');

    contextBridge.exposeInMainWorld('onRegenerate', callback =>
        ipcRenderer.on('regenerate', (_, data) => callback(data))
    );
}
catch (err) { console.error(err); }
