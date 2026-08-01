try {
    const {app, BrowserWindow, Menu} = require('electron');
    const config = require('./config');

    let win;

    async function createWindow() {
        win = new BrowserWindow(config.browser);

        if (config.removeMenu)
            try {
                win.removeMenu.bind(win);
            }
            catch (err) {
                console.error(err);
            }

        win.loadFile(config.filepath)
            .then(() => console.log('File loaded successfully.'))
            .catch(console.error);

        if (config.openDevTools)
            win.webContents.openDevTools();

        win.webContents.on('console-message', (event) => {
            console.log(`Renderer [${event.level}] (${event.sourceId}:${event.lineNumber}): ${event.message}`);
        });

        win.on('closed', () => win = null);
    }

    function createMenu() {
        const template = [
            {
                label: 'Regenerate',
                click() {
                    win.webContents.send('regenerate');
                },
            },
            {
                label: 'Swap',
                click() {
                    win.webContents.send('swap');
                },
            },
        ];
        Menu.setApplicationMenu(Menu.buildFromTemplate(template));
    }

    app.whenReady()
        .then(() =>
            createWindow()
                .then(createMenu)
                .catch(console.error))
        .catch(console.error);

    app.on('window-all-closed', function on_window_all_closed() {
        if (process.platform !== 'darwin') app.quit();
    });

    app.on('activate', function onactivate() {
        if (BrowserWindow.getAllWindows().length === 0)
            createWindow()
                .then(createMenu)
                .catch(console.error);
    });
}
catch (err) { console.error(err); }
