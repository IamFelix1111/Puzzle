const { app, BrowserWindow, Menu } = require('electron');
const config = require('./config');

let win;

async function createWindow() {
  win = new BrowserWindow(config.browser);

  win.webContents.once('did-finish-load', () =>
    win.webContents.send('init-config', config.renderer)
  );

  // Promise.try(win.removeMenu.bind(win)).catch(console.error);

  win.loadFile(config.filepath)
      .then(() => console.log('File loaded successfully.'))
      .catch(console.error);
  // win.loadURL(url)
  //     .then(() => console.log('URL loaded successfully.'))
  //     .catch(console.error);

  if (config.openDevTools)
    win.webContents.openDevTools();

  win.webContents.debugger.attach('1.3');
  await win.webContents.debugger.sendCommand('Runtime.enable');
  win.webContents.debugger.on('message', (event, method, params) => {
    if (method === 'Runtime.consoleAPICalled') {
      console.log('Renderer: %s: ', params.type);
      console.log(...(params.args.map(a => a.value)));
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
  template[0].click = template[0].click.bind(template[0]);
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady()
    .then(() => createWindow()
        .then(createMenu)
        .then(() => console.log('Window created successfully.'))
        .catch(console.error))
    .catch(console.error);

app.on('window-all-closed', function on_window_all_closed() {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', function onactivate() {
  if (BrowserWindow.getAllWindows().length === 0)
    createWindow()
        .then(createMenu)
        .then(() => console.log('Window created successfully.'))
        .catch(console.error);
});
