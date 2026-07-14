const sqlite3 = require('sqlite3').verbose();
const FactusAPI = require('./src/factus');
const dbPath = 'C:\\Users\\seguc\\AppData\\Roaming\\pos-tienda-barrio\\pos_tienda.db';
const db = new sqlite3.Database(dbPath);

db.all('SELECT clave, valor FROM configuracion', async (err, rows) => {
  const config = {};
  rows.forEach(r => config[r.clave] = r.valor);
  
  const factus = new FactusAPI({
    baseUrl: config.factus_base_url,
    clientId: config.factus_client_id,
    clientSecret: config.factus_client_secret,
    username: config.factus_username,
    password: config.factus_password
  });

  // Re-define _request temporarily to log raw body
  const origRequest = factus._request.bind(factus);
  factus._request = async (method, endpoint, body, token) => {
    console.log("Sending body:", JSON.stringify(body, null, 2));
    try {
      const res = await origRequest(method, endpoint, body, token);
      console.log("Response:", JSON.stringify(res, null, 2));
      return res;
    } catch(e) {
      console.error("RAW ERROR CAUGHT:");
      console.error(e.message);
      throw e;
    }
  };
  
  try {
    const res = await factus.emitirFactura({
      id: "999999",
      total: 1000,
      metodo_pago: 'efectivo',
      items: [
        { id: 1, nombre: 'Producto de prueba', precio_unitario: 1000, cantidad: 1, subtotal: 1000 }
      ],
      cliente: {
        tipo: 'NIT',
        identificacion: '900000000-1',
        nombre: 'Empresa Test',
        email: 'test@test.com',
        telefono: '3000000000',
        direccion: 'Calle 1'
      }
    }, config);
    console.log("SUCCESS:", res);
  } catch(e) {
    console.error("FINAL CATCH:", e.message);
  }
});
