#!/usr/bin/env node

/**
 * Diagnostic Script for Chat Automation App
 * This checks if all files are in place and configured correctly
 */

const fs = require('fs');
const path = require('path');

console.log('═════════════════════════════════════════════════════════════');
console.log('🔍 CHAT AUTOMATION APP - DIAGNOSTIC CHECKER');
console.log('═════════════════════════════════════════════════════════════\n');

// Check 1: Preload.js exists and has correct content
console.log('📋 CHECK 1: Preload.js File');
console.log('─────────────────────────────────────────────────────────────');

const preloadPath = path.join(__dirname, 'public', 'preload.js');
console.log('Looking for:', preloadPath);

if (!fs.existsSync(preloadPath)) {
  console.log('❌ FAIL: public/preload.js does NOT exist!\n');
  console.log('📝 FIX: Copy preload_FIXED.js to public/preload.js\n');
} else {
  console.log('✅ PASS: public/preload.js exists\n');
  
  // Check file size
  const stats = fs.statSync(preloadPath);
  console.log(`   File size: ${stats.size} bytes`);
  
  // Check first line
  const content = fs.readFileSync(preloadPath, 'utf-8');
  const firstLine = content.split('\n')[0];
  console.log(`   First line: ${firstLine}\n`);
  
  if (firstLine.includes('contextBridge')) {
    console.log('✅ PASS: First line contains contextBridge\n');
  } else {
    console.log('❌ FAIL: First line does NOT contain contextBridge!\n');
    console.log('📝 FIX: Replace with preload_FIXED.js\n');
  }
  
  // Check for electronAPI exposure
  if (content.includes("exposeInMainWorld('electronAPI'")) {
    console.log('✅ PASS: File exposes electronAPI to window\n');
  } else {
    console.log('❌ FAIL: File does NOT expose electronAPI!\n');
    console.log('📝 FIX: Replace with preload_FIXED.js\n');
  }
  
  // Check for required methods
  const requiredMethods = [
    'checkBackendHealth',
    'sendMessage',
    'getAvailableModels',
    'getSystemInfo',
    'openFile',
    'openExternal'
  ];
  
  console.log('   Checking for required methods:');
  let allMethodsFound = true;
  requiredMethods.forEach(method => {
    if (content.includes(method)) {
      console.log(`   ✅ ${method}`);
    } else {
      console.log(`   ❌ ${method} MISSING`);
      allMethodsFound = false;
    }
  });
  console.log();
  
  if (!allMethodsFound) {
    console.log('📝 FIX: Replace with preload_FIXED.js\n');
  }
}

// Check 2: electron.js exists and has correct content
console.log('📋 CHECK 2: Electron.js File');
console.log('─────────────────────────────────────────────────────────────');

const electronPath = path.join(__dirname, 'public', 'electron.js');
console.log('Looking for:', electronPath);

if (!fs.existsSync(electronPath)) {
  console.log('❌ FAIL: public/electron.js does NOT exist!\n');
  console.log('📝 FIX: Copy electron_COMPLETE.js to public/electron.js\n');
} else {
  console.log('✅ PASS: public/electron.js exists\n');
  
  const electronContent = fs.readFileSync(electronPath, 'utf-8');
  
  // Check for preload path
  if (electronContent.includes("preload: path.join(__dirname, 'preload.js')")) {
    console.log('✅ PASS: Correct preload path found\n');
  } else if (electronContent.includes('preload:')) {
    console.log('⚠️  WARNING: Preload path found but might be wrong\n');
    // Extract and show the path
    const match = electronContent.match(/preload:\s*[^,\n]+/);
    if (match) {
      console.log(`   Current: ${match[0]}\n`);
      console.log(`   Expected: preload: path.join(__dirname, 'preload.js')\n`);
    }
  } else {
    console.log('❌ FAIL: No preload path found in electron.js!\n');
    console.log('📝 FIX: Check webPreferences object has preload line\n');
  }
  
  // Check for contextIsolation
  if (electronContent.includes('contextIsolation: true')) {
    console.log('✅ PASS: contextIsolation is true\n');
  } else {
    console.log('❌ FAIL: contextIsolation is NOT true!\n');
    console.log('📝 FIX: Make sure contextIsolation: true is set\n');
  }
  
  // Check for nodeIntegration
  if (electronContent.includes('nodeIntegration: false')) {
    console.log('✅ PASS: nodeIntegration is false\n');
  } else {
    console.log('❌ FAIL: nodeIntegration is NOT false!\n');
    console.log('📝 FIX: Make sure nodeIntegration: false is set\n');
  }
}

// Check 3: App.jsx safety check
console.log('📋 CHECK 3: App.jsx Safety Check');
console.log('─────────────────────────────────────────────────────────────');

const appPath = path.join(__dirname, 'src', 'App.jsx');

if (!fs.existsSync(appPath)) {
  console.log('⚠️  WARN: src/App.jsx not found at expected location\n');
} else {
  const appContent = fs.readFileSync(appPath, 'utf-8');
  
  if (appContent.includes('!window.electronAPI')) {
    console.log('✅ PASS: App.jsx checks if electronAPI exists\n');
  } else {
    console.log('❌ FAIL: App.jsx does NOT check if electronAPI exists!\n');
    console.log('📝 FIX: Replace with App_FIXED.jsx\n');
  }
}

// Summary
console.log('═════════════════════════════════════════════════════════════');
console.log('📊 SUMMARY');
console.log('═════════════════════════════════════════════════════════════\n');

console.log('If you see mostly ✅ marks above, the issue is likely:');
console.log('  1. npm hasn\'t been restarted after copying files');
console.log('  2. Browser cache needs clearing');
console.log('  3. Files are in wrong location\n');

console.log('If you see mostly ❌ marks above, you need to:');
console.log('  1. Copy the fixed files from output folder');
console.log('  2. Verify file names are correct (no FIXED/COMPLETE suffix)');
console.log('  3. Restart npm completely\n');

console.log('═════════════════════════════════════════════════════════════');
console.log('🔧 NEXT STEPS');
console.log('═════════════════════════════════════════════════════════════\n');

console.log('1. Run this diagnostic from your project root:');
console.log('   node diagnostic.js\n');

console.log('2. Check if all tests pass (✅)\n');

console.log('3. If not, fix the failing checks:');
console.log('   - Copy missing/wrong files\n');

console.log('4. Kill npm: Ctrl+C\n');

console.log('5. Restart npm: npm start\n');

console.log('6. Check DevTools Console: Ctrl+Shift+I\n');

console.log('═════════════════════════════════════════════════════════════');
