try {
    const {app, BrowserWindow, Menu} = require('electron');
    const config = require('./config');

    let win;

    async function createWindow() {
        win = new BrowserWindow(config.browser);

        if (config.removeMenu)
            Promise.try(win.removeMenu.bind(win))
                .catch(console.error);

        win.loadFile(config.filepath)
            .then(() => console.log('File loaded successfully.'))
            .catch(console.error);

        if (config.openDevTools)
            win.webContents.openDevTools();

        win.webContents.on('console-message', (event, level, message, line, sourceId) => {
            if (level && typeof level === 'object') {
                console.log(`Renderer [${level.level}]: ${level.message} (${level.sourceId}:${level.lineNumber})`);
            } else {
                console.log(`Renderer [${level}]: ${message} (${sourceId}:${line})`);
            }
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
