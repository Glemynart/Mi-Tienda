const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

app.name = 'pos-tienda-barrio';
app.setPath('userData', path.join(app.getPath('appData'), 'pos-tienda-barrio'));

app.whenReady().then(() => {
  const dbPath = path.join(app.getPath('userData'), 'pos_tienda.db');
  
  if (!fs.existsSync(dbPath)) {
    console.error('No se encontró la base de datos en:', dbPath);
    app.quit();
    return;
  }

  // 1. Crear copia de seguridad local antes de modificar
  const backupPath = dbPath + '.bak_' + Date.now();
  fs.copyFileSync(dbPath, backupPath);
  console.log('Copia de seguridad creada en:', backupPath);

  // 2. Conectar y actualizar la base de datos
  const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('Error abriendo la BD:', err);
      app.quit();
      return;
    }
  });

  console.log('Quitando impoconsumo a los productos...');
  
  db.run('UPDATE productos SET impoconsumo = 0 WHERE impoconsumo > 0', function(err) {
    if (err) {
      console.error('Error al actualizar:', err);
    } else {
      console.log(`¡Éxito! Se quitó el impoconsumo a ${this.changes} productos.`);
      console.log('\nIMPORTANTE: Si la aplicación del POS estaba abierta, debes cerrarla completamente y volver a abrirla para que lea los cambios.');
    }
    
    db.close(() => {
      app.quit();
    });
  });
});
