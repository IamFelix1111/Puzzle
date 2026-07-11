const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('onRegenerate', callback =>
    ipcRenderer.on('regenerate', (_, data) => callback(data))
);

contextBridge.exposeInMainWorld('onSwap', callback =>
    ipcRenderer.on('swap', (_, data) => callback(data))
);

contextBridge.exposeInMainWorld('onConfig', callback =>
    ipcRenderer.on('init-config', (_, data) => callback(data))
);
