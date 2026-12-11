'use strict';

const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const { migrate } = require('../server/db');
const { createOrderService } = require('../server/orders');
const { CarrierError } = require('../server/carrier');
const { createApp } = require('../server');

const WILAYA_NAMES_FR = {
  1: 'Adrar', 2: 'Chlef', 3: 'Laghouat', 4: 'Oum El Bouaghi', 5: 'Batna', 6: 'Béjaïa', 7: 'Biskra', 8: 'Béchar',
  9: 'Blida', 10: 'Bouira', 11: 'Tamanrasset', 12: 'Tébessa', 13: 'Tlemcen', 14: 'Tiaret', 15: 'Tizi Ouzou', 16: 'Alger',
  17: 'Djelfa', 18: 'Jijel', 19: 'Sétif', 20: 'Saïda', 21: 'Skikda', 22: 'Sidi Bel Abbès', 23: 'Annaba', 24: 'Guelma',
  25: 'Constantine', 26: 'Médéa', 27: 'Mostaganem', 28: "M'Sila", 29: 'Mascara', 30: 'Ouargla', 31: 'Oran', 32: 'El Bayadh',
  33: 'Illizi', 34: 'Bordj Bou Arréridj', 35: 'Boumerdès', 36: 'El Tarf', 37: 'Tindouf', 38: 'Tissemsilt', 39: 'El Oued', 40: 'Khenchela',
  41: 'Souk Ahras', 42: 'Tipaza', 43: 'Mila', 44: 'Aïn Defla', 45: 'Naâma', 46: 'Aïn Témouchent', 47: 'Ghardaïa', 48: 'Relizane',
  49: 'Timimoun', 50: 'Bordj Badji Mokhtar', 51: 'Ouled Djellal', 52: 'Béni Abbès', 53: 'In Salah', 54: 'In Guezzam', 55: 'Touggourt',
  56: 'Djanet', 57: "El M'Ghair", 58: 'El Meniaa'
};

function loadLocalNoestDataset() {
  const dataDir = path.join(__dirname, '../data');
  const rawCommunes = require(path.join(dataDir, 'noest_communes.json'));
  const desks = require(path.join(dataDir, 'noest_desks.json'));
  const fees = require(path.join(dataDir, 'noest_fees.json'));

  const wilayas = Object.entries(WILAYA_NAMES_FR).map(([code, nom]) => ({
    code: Number(code),
    nom,
    is_active: fees[code] ? 1 : 0
  }));

  const communes = Array.isArray(rawCommunes)
    ? rawCommunes
    : Object.entries(rawCommunes).flatMap(([wilayaId, items]) =>
        (Array.isArray(items) ? items : []).map(item => ({
          ...item,
          wilaya_id: Number(item.wilaya_id || wilayaId)
        }))
      );

  return { wilayas, communes, desks, fees };
}

async function startPreview() {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const dataset = loadLocalNoestDataset();

  const pg = await PGlite.create();
  const db = {
    query: async (text, values = []) => (await pg.query(text, values)).rows,
    transaction: statements =>
      pg.transaction(async tx => {
        const results = [];
        for (const s of statements) results.push((await tx.query(s.text, s.values || [])).rows);
        return results;
      })
  };
  await migrate(db);

  const infos = {};
  const carrier = {
    configured: () => true,
    references: async () => dataset,
    create: async order => {
      if (order.clientName.startsWith('Reject')) throw new CarrierError('CARRIER_REJECTED');
      if (order.clientName.startsWith('Pending')) throw new CarrierError('CARRIER_RESPONSE_UNKNOWN', true);
      const tracking = 'LOCAL-' + order.reference;
      infos[tracking] = { OrderInfo: { reference: order.reference, montant: order.total }, activity: [] };
      return tracking;
    },
    info: async trackings => Object.fromEntries(trackings.filter(t => infos[t]).map(t => [t, infos[t]]))
  };

  const service = createOrderService({
    db,
    carrier,
    env: {},
    fetcher: async () => {
      throw new Error('LIVE_CAPI_DISABLED_IN_LOCAL_PREVIEW');
    }
  });

  const app = createApp({ service, env: {}, background: () => {} });
  const server = app.listen(port, host, () => {
    console.log(`Arena Sport DZ (3 Coloris) local preview running at http://localhost:${port}`);
    console.log('Safe sandbox mode: 56 NOEST wilayas loaded locally; zero live NOEST parcels or live Meta CAPI events.');
  });

  const shutdown = () => server.close(async () => {
    await pg.close();
    process.exit(0);
  });
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startPreview().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
