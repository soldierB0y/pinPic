const { app, BrowserWindow, ipcMain, dialog, globalShortcut } = require('electron');
const path = require('path');

let mainWindow;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 350,
    height: 220,
    minWidth: 320,
    minHeight: 180,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    }
  });

  mainWindow.loadFile('renderer/index.html');
}

app.whenReady().then(() => {
  createMainWindow();

  // Register Global Shortcut Alt+L to Unlock All
  globalShortcut.register('Alt+Shift+L', () => {
    BrowserWindow.getAllWindows().forEach(win => {
        win.setIgnoreMouseEvents(false);
        win.webContents.send('force-unlock');
    });
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// IPC for opening files
ipcMain.handle('open-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Images', extensions: ['jpg', 'png', 'gif', 'webp', 'bmp'] }]
  });
  return result.filePaths;
});


// IPC for image gadgets
ipcMain.on('create-gadget', (event, imagePath) => {
  let gadgetWin = new BrowserWindow({
    width: 400,
    height: 400,
    minWidth: 150,
    minHeight: 150,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: true,
    resizable: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    }
  });

  gadgetWin.loadFile('renderer/gadget.html');
  
  gadgetWin.webContents.on('did-finish-load', () => {
    gadgetWin.webContents.send('load-image', imagePath);
  });
});

// Handle generic window controls from renderers
ipcMain.on('toggle-pin-window', (event, isPinned) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) {
        win.setIgnoreMouseEvents(isPinned, { forward: true });
    }
});

ipcMain.on('close-window', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) win.close();
});

ipcMain.on('minimize-window', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) win.minimize();
});

