const { initializeApp, cert } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { getAuth } = require('firebase-admin/auth');
const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '..', 'old_firebase_backup');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
const match = env.match(/FIREBASE_SERVICE_ACCOUNT='([^']+)'/);
if (!match) {
  console.error("No service account found in .env.local");
  process.exit(1);
}
const sa = JSON.parse(match[1]);

const app = initializeApp({
  credential: cert(sa),
  databaseURL: 'https://diu-routinee-default-rtdb.firebaseio.com'
});

async function exportAll() {
  console.log('1. Fetching old RTDB data...');
  const root = (await getDatabase(app).ref('/').once('value')).val();
  const rtdbFile = path.join(outDir, 'rtdb_full_backup.json');
  fs.writeFileSync(rtdbFile, JSON.stringify(root, null, 2));
  console.log('Saved RTDB data to:', rtdbFile);

  console.log('2. Fetching old Auth users...');
  const list = await getAuth(app).listUsers(1000);
  const authFile = path.join(outDir, 'auth_users_backup.json');
  fs.writeFileSync(authFile, JSON.stringify(list.users, null, 2));
  console.log(`Saved ${list.users.length} Auth users to:`, authFile);
  
  console.log('Export completed successfully!');
  process.exit(0);
}

exportAll().catch(err => {
  console.error("Export error:", err);
  process.exit(1);
});
