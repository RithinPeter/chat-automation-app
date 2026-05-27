const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
const isDev = require('electron-is-dev');
const windowStateKeeper = require('electron-window-state');

let mainWindow;

console.log('🚀 [ELECTRON] Starting Electron main process');
console.log('📝 [ELECTRON] isDev:', isDev);
console.log('📝 [ELECTRON] __dirname:', __dirname);

// Create the Electron window
function createWindow() {
  console.log('🔧 [ELECTRON] createWindow() called');
  
  // Load window state from previous session
  let mainWindowState = windowStateKeeper({
    defaultWidth: 1200,
    defaultHeight: 700,
    defaultX: 0,
    defaultY: 0
  });

  console.log('📐 [ELECTRON] Window state loaded');

  const preloadPath = path.join(__dirname, 'preload.js');
  console.log('📝 [ELECTRON] Preload path:', preloadPath);

  mainWindow = new BrowserWindow({
    x: mainWindowState.x,
    y: mainWindowState.y,
    width: mainWindowState.width,
    height: mainWindowState.height,
    minWidth: 800,
    minHeight: 500,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      sandbox: true,
    },
    icon: path.join(__dirname, 'assets/icon.ico'),
  });

  console.log('✅ [ELECTRON] BrowserWindow created');

  // Track window state
  mainWindowState.manage(mainWindow);

  // Load the app
  const startUrl = isDev
    ? 'http://localhost:3000' // React dev server
    : `file://${path.join(__dirname, '../build/index.html')}`; // Production build

  console.log('📝 [ELECTRON] Loading URL:', startUrl);
  mainWindow.loadURL(startUrl);

  console.log('✅ [ELECTRON] URL loaded into window');

  // Open DevTools in development
  if (isDev) {
    console.log('🔍 [ELECTRON] Opening DevTools (development mode)');
    mainWindow.webContents.openDevTools();
  }

  // Log when preload is ready
  mainWindow.webContents.on('preload-error', (event, preloadPath, error) => {
    console.error('❌ [ELECTRON] Preload error:', preloadPath, error);
  });

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('✅ [ELECTRON] Page did-finish-load');
    
    // Log to check if electronAPI is available
    mainWindow.webContents.executeJavaScript(
      `console.log('🔍 [WINDOW] Checking window.electronAPI...'); 
       console.log('🔍 [WINDOW] window.electronAPI:', typeof window.electronAPI); 
       if (window.electronAPI) { 
         console.log('✅ [WINDOW] electronAPI methods:', Object.keys(window.electronAPI)); 
       } else { 
         console.error('❌ [WINDOW] electronAPI is undefined!'); 
       }`
    );
  });

  mainWindow.on('closed', () => {
    console.log('🔒 [ELECTRON] Window closed');
    mainWindow = null;
  });

  console.log('✅ [ELECTRON] createWindow() complete');
}

// App event listeners
app.on('ready', () => {
  console.log('📱 [ELECTRON] App ready event');
  createWindow();
});

app.on('window-all-closed', () => {
  console.log('🔒 [ELECTRON] All windows closed');
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  console.log('✨ [ELECTRON] App activated');
  if (mainWindow === null) {
    createWindow();
  }
});

// Create application menu
const template = [
  {
    label: 'File',
    submenu: [
      {
        label: 'Exit',
        accelerator: 'CmdOrCtrl+Q',
        click: () => app.quit(),
      },
    ],
  },
  {
    label: 'Edit',
    submenu: [
      { role: 'undo' },
      { role: 'redo' },
      { type: 'separator' },
      { role: 'cut' },
      { role: 'copy' },
      { role: 'paste' },
    ],
  },
  {
    label: 'View',
    submenu: [
      { role: 'reload' },
      { role: 'forceReload' },
      { type: 'separator' },
      { role: 'toggleDevTools' },
    ],
  },
  {
    label: 'Help',
    submenu: [
      {
        label: 'About',
        click: () => {
          console.log('ℹ️  [ELECTRON] About clicked');
        },
      },
    ],
  },
];

const menu = Menu.buildFromTemplate(template);
Menu.setApplicationMenu(menu);

console.log('✅ [ELECTRON] Menu created');
console.log('═══════════════════════════════════════════════════════');
console.log('✅ ELECTRON MAIN PROCESS INITIALIZED');
console.log('═══════════════════════════════════════════════════════');