const { app, safeStorage } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Uso: npx electron scripts/desencriptar_backup.js <ruta_al_archivo.enc>

app.name = 'pos-tienda-barrio';
app.setPath('userData', path.join(app.getPath('appData'), 'pos-tienda-barrio'));

app.whenReady().then(() => {
  try {
    const args = process.argv.slice(2);
    const encryptedPath = args.find(arg => arg.endsWith('.enc'));

    if (!encryptedPath || !fs.existsSync(encryptedPath)) {
      console.error('Por favor, proporciona la ruta válida de un archivo .enc');
      app.quit();
      return;
    }

    // 1. Obtener la llave maestra de safeStorage
    const keyPath = path.join(app.getPath('userData'), '.backup_key');
    if (!fs.existsSync(keyPath)) {
      console.error('No se encontró el archivo .backup_key en:', keyPath);
      console.error('La desencriptación solo se puede hacer en la misma PC donde se generó el backup.');
      app.quit();
      return;
    }

    const encryptedKey = fs.readFileSync(keyPath);
    const keyHex = safeStorage.decryptString(encryptedKey);
    const key = Buffer.from(keyHex, 'hex');

    // 2. Leer el archivo encriptado
    const encrypted = fs.readFileSync(encryptedPath);
    
    // 3. Extraer las partes del buffer (IV, authTag, Ciphertext)
    const iv = encrypted.subarray(0, 16);
    const authTag = encrypted.subarray(16, 32);
    const ciphertext = encrypted.subarray(32);

    // 4. Desencriptar usando aes-256-gcm
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(ciphertext);
    decrypted = Buffer.concat([decrypted, decipher.final()]);

    // 5. Guardar el archivo desencriptado
    const outputPath = encryptedPath.replace('.enc', '.json');
    fs.writeFileSync(outputPath, decrypted);
    
    console.log('¡Archivo desencriptado con éxito!');
    console.log('Guardado en:', outputPath);

  } catch (error) {
    console.error('Ocurrió un error al intentar desencriptar el archivo:');
    console.error(error.message);
  }
  
  app.quit();
});
