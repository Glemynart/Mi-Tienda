const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = 'C:\\Users\\seguc\\AppData\\Roaming\\pos-tienda-barrio\\pos_tienda.db';
const db = new sqlite3.Database(path);

db.get("SELECT password FROM usuarios WHERE usuario = 'admin'", async (err, row) => {
  if (row) {
    console.log("DB Hash:", row.password);
    const match = await bcrypt.compare('123456', row.password);
    console.log("Match 123456?", match);
    if (!match) {
        const newHash = await bcrypt.hash('123456', 12);
        db.run("UPDATE usuarios SET password = ?, debe_cambiar_password = 0 WHERE usuario = 'admin'", [newHash], (err) => {
           console.log("Update Error:", err);
           console.log("Updated securely using sqlite3");
        });
    }
  } else {
    console.log("No admin user found");
  }
});
