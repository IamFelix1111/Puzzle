const { app, BrowserWindow } = require('electron');

// const filepath = 'index.html';
const url = 'http://localhost:63342/puzzle/index.html?_ijt=87kuega2bqnfd2maqqcfq4q28k&_ij_reload=RELOAD_ON_SAVE';

function createWindow() {
  const win = new BrowserWindow({
    width: 600,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  Promise.try(win.removeMenu).catch(console.error);

  // win.loadFile(filepath)
  //     .then(() => console.log('Window loaded successfully.'))
  //     .catch(console.error);

  win.loadURL(url)
      .then(() => console.log('Window loaded successfully.'))
      .catch(console.error);
}

app.on('ready', createWindow);

app.on('window-all-closed', function on_window_all_closed() {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', function onactivate() {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
