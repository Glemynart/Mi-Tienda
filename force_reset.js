const initSqlJs = require('sql.js');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = 'C:\\Users\\seguc\\AppData\\Roaming\\pos-tienda-barrio\\pos_tienda.db';

async function main() {
  const SQL = await initSqlJs();
  const fileBuffer = fs.readFileSync(dbPath);
  const db = new SQL.Database(fileBuffer);
  
  const hash = await bcrypt.hash('123456', 12);
  db.run('UPDATE usuarios SET password = ?, debe_cambiar_password = 0 WHERE usuario = ?', [hash, 'admin']);
  
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
  console.log('Password updated to 123456 for admin');
}
main().catch(console.error);
