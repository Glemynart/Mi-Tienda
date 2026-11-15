const { app, safeStorage } = require('electron');
const path = require('path');

app.name = 'pos-tienda-barrio';
app.setPath('userData', path.join(app.getPath('appData'), 'pos-tienda-barrio'));

app.whenReady().then(async () => {
  try {
    const BackupManager = require('../src/backup-manager');
    // We pass a mock db object
    const manager = new BackupManager({
      db: { export: () => '{}' },
      registrarAuditoria: async () => {}
    });

    const encryptedPath = process.argv.slice(2).find(arg => arg.endsWith('.enc'));
    if (!encryptedPath) {
      console.log('No .enc file provided');
      process.exit(1);
    }

    console.log('Restoring from:', encryptedPath);
    const result = await manager.restoreBackup(encryptedPath);
    
    if (result.ok) {
      const fs = require('fs');
      const outPath = encryptedPath + '.decrypted.json';
      fs.writeFileSync(outPath, result.data);
      console.log('Success! Saved to:', outPath);
    } else {
      console.error('Error in restoreBackup:', result.error);
    }
  } catch (error) {
    console.error('Fatal Error:', error);
  }
  app.quit();
});
