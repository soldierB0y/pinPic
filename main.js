const { app, BrowserWindow, ipcMain, dialog, globalShortcut, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let allGadgets = [];
const configPath = path.join(app.getPath('userData'), 'gadgets.json');
const pastedDir = path.join(app.getPath('userData'), 'pasted_images');

function getAppIconPath() {
  const ico = path.join(__dirname, 'icon.ico');
  const png = path.join(__dirname, 'icon.png');
  const svg = path.join(__dirname, 'icon.svg');
  if (fs.existsSync(ico)) return ico;
  if (fs.existsSync(png)) return png;
  return svg;
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 400,
    height: 320,
    minWidth: 350,
    minHeight: 280,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: true,
    icon: getAppIconPath(),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    }
  });

  mainWindow.loadFile('renderer/index.html');

  // When main window is closed, quit the entire app
  mainWindow.on('closed', () => {
    app.quit();
  });
}

function ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
}

let saveTimeout;
function saveState() {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
        try {
            const gadgetsData = allGadgets.map(gadget => {
                const bounds = gadget.win.getBounds();
                return {
                    bounds: bounds,
                    imagePath: gadget.imagePath,
                    isPinned: gadget.isPinned,
                    opacity: gadget.opacity || 1
                };
            });
            ensureDir(path.dirname(configPath));
            fs.writeFileSync(configPath, JSON.stringify(gadgetsData, null, 2));
        } catch (e) {
            console.error("Failed to save state:", e);
        }
    }, 500); // Debounce to prevent lag during drag/resize
}

function loadState() {
    if (fs.existsSync(configPath)) {
        try {
            const data = fs.readFileSync(configPath, 'utf8');
            const gadgetsData = JSON.parse(data);
            if (Array.isArray(gadgetsData)) {
                gadgetsData.forEach(g => {
                    createGadget(g.imagePath, g.bounds, g.isPinned, g.opacity);
                });
            }
        } catch (e) {
            console.error("Error loading state:", e);
        }
    }
}

function createGadget(imagePath, bounds = null, isPinned = false, opacity = 1) {
  // If it's a data URL, save it as a file to prevent lag in gadgets.json
  if (imagePath.startsWith('data:')) {
    try {
      ensureDir(pastedDir);

      // Supports e.g. image/svg+xml, image/webp, image/gif, etc.
      const base64Match = imagePath.match(/^data:image\/([^;]+);base64,/i);
      const nonBase64Match = imagePath.match(/^data:image\/([^;,]+)(?:;charset=[^;,]+)?[,;]/i);

      const mime = (base64Match?.[1] || nonBase64Match?.[1] || 'png').toLowerCase();
      const ext = mime === 'svg+xml' ? 'svg' : mime;

      const fileName = `pasted_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
      const filePath = path.join(pastedDir, fileName);

      if (base64Match) {
        const base64Data = imagePath.replace(/^data:image\/[^;]+;base64,/i, "");
        fs.writeFileSync(filePath, base64Data, 'base64');
      } else {
        // Non-base64 (common for SVG): data:image/svg+xml,<svg...> (URL-encoded)
        const raw = imagePath.replace(/^data:image\/[^,]+,/i, "");
        fs.writeFileSync(filePath, decodeURIComponent(raw), 'utf8');
      }

      imagePath = filePath;
    } catch (e) {
      console.error("Failed to save pasted image:", e);
    }
  }

  let gadgetWin = new BrowserWindow({
    width: bounds ? bounds.width : 400,
    height: bounds ? bounds.height : 400,
    x: bounds ? bounds.x : undefined,
    y: bounds ? bounds.y : undefined,
    minWidth: 150,
    minHeight: 150,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: true,
    resizable: true,
    icon: getAppIconPath(),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    }
  });

  const gadgetEntry = { win: gadgetWin, imagePath, isPinned, opacity };
  allGadgets.push(gadgetEntry);

  gadgetWin.loadFile('renderer/gadget.html');
  
  gadgetWin.webContents.on('did-finish-load', () => {
    gadgetWin.webContents.send('load-image', imagePath, isPinned, opacity);
    if (isPinned) {
        gadgetWin.setIgnoreMouseEvents(true, { forward: true });
    }
  });

  gadgetWin.on('move', saveState);
  gadgetWin.on('resize', saveState);
  
  gadgetWin.on('closed', () => {
    allGadgets = allGadgets.filter(g => g.win !== gadgetWin);
    if (!app.isQuitting) {
        saveState();
    }
  });

  return gadgetWin;
}


app.whenReady().then(() => {
  // Ensures correct grouping + taskbar icon identity on Windows
  try {
    app.setAppUserModelId('com.antigravity.pinpic');
  } catch {}

  createMainWindow();
  loadState();

  // Register Global Shortcut Alt+L to Unlock All
  globalShortcut.register('Alt+Shift+L', () => {
    allGadgets.forEach(gadget => {
        gadget.win.setIgnoreMouseEvents(false);
        gadget.isPinned = false;
        gadget.win.webContents.send('force-unlock');
    });
    saveState();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('before-quit', () => {
    app.isQuitting = true;
    saveState();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// IPC for opening files
ipcMain.handle('open-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'] }]
  });
  return result.filePaths;
});



// IPC for image gadgets
ipcMain.on('create-gadget', (event, imagePath) => {
    createGadget(imagePath);
});

// Handle generic window controls from renderers
ipcMain.on('toggle-pin-window', (event, isPinned) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const gadget = allGadgets.find(g => g.win === win);
    if (gadget) {
        gadget.isPinned = isPinned;
        win.setIgnoreMouseEvents(isPinned, { forward: true });
        saveState();
    }
});

ipcMain.on('update-opacity', (event, opacity) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const gadget = allGadgets.find(g => g.win === win);
    if (gadget) {
        gadget.opacity = opacity;
        saveState();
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


