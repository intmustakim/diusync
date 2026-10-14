const { initializeApp, cert } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const fs = require('fs');
const path = require('path');

const rtdbBackupPath = path.join(__dirname, '..', 'old_firebase_backup', 'rtdb_full_backup.json');
const serviceAccountPath = path.join(__dirname, '..', 'service-account-diusyncs.json');

const sa = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

const app = initializeApp({
  credential: cert(sa),
  databaseURL: 'https://diusyncs-default-rtdb.firebaseio.com'
});

const db = getDatabase(app);

async function uploadNode(key, value) {
  const json = JSON.stringify(value);
  const sizeMb = Buffer.byteLength(json) / (1024 * 1024);

  if (sizeMb > 2 && typeof value === 'object' && value !== null && !Array.isArray(value)) {
    console.log(`Node '${key}' is ${sizeMb.toFixed(2)} MB. Uploading item by item...`);
    const children = Object.keys(value);
    for (let c = 0; c < children.length; c++) {
      const childKey = children[c];
      const childVal = value[childKey];
      
      const childSizeMb = Buffer.byteLength(JSON.stringify(childVal)) / (1024 * 1024);
      if (childSizeMb > 2 && typeof childVal === 'object' && childVal !== null && !Array.isArray(childVal)) {
        // Grandchildren
        const subChildren = Object.keys(childVal);
        for (const subKey of subChildren) {
          await db.ref(`${key}/${childKey}/${subKey}`).set(childVal[subKey]);
        }
      } else {
        await db.ref(`${key}/${childKey}`).set(childVal);
      }

      if (c % 10 === 0 || c === children.length - 1) {
        process.stdout.write(`  [${c + 1}/${children.length}] items of '${key}'\r`);
      }
    }
    console.log(`\n✓ '${key}' fully uploaded.`);
  } else {
    await db.ref(key).set(value);
    console.log(`✓ '${key}' uploaded successfully.`);
  }
}

async function uploadAll() {
  console.log("Reading RTDB backup file...");
  const rawData = fs.readFileSync(rtdbBackupPath, 'utf8');
  const data = JSON.parse(rawData);

  const keys = Object.keys(data);
  console.log(`Found ${keys.length} root keys to upload.`);

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    console.log(`\n[${i + 1}/${keys.length}] Uploading '${key}'...`);
    await uploadNode(key, data[key]);
  }

  console.log("\n=======================================================");
  console.log("ALL REALTIME DATABASE DATA HAS BEEN FULLY UPLOADED TO diusyncs!");
  console.log("=======================================================");
  process.exit(0);
}

uploadAll().catch(err => {
  console.error("Fatal upload error:", err);
  process.exit(1);
});
