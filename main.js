try {
    const {app, BrowserWindow, Menu} = require('electron');
    const config = require('./config');

    let win;

    async function createWindow() {
        win = new BrowserWindow(config.browser);

        if (config.removeMenu)
            win.removeMenu();

        win.loadFile(config.filepath)
        // win.loadURL(config.urlPath)
            .catch(console.error);

        if (config.openDevTools)
            win.webContents.openDevTools();

        win.webContents.on('console-message', event =>
            console.log(`Renderer [${event.level}] (${event.sourceId}:${event.lineNumber}): ${event.message}`)
        );

        win.on('closed', () => win = null);

        Menu.setApplicationMenu(
            Menu.buildFromTemplate(
                config.menu(win.webContents)
            )
        );
    }

    app.whenReady()
        .then(() =>
            createWindow()
                .catch(console.error))
        .catch(console.error);

    app.on('window-all-closed', function on_window_all_closed() {
        if (process.platform !== 'darwin') app.quit();
    });

    app.on('activate', function onactivate() {
        if (BrowserWindow.getAllWindows().length === 0)
            createWindow()
                .catch(console.error);
    });
}
catch (err) { console.error(err); }
