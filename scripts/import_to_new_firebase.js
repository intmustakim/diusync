const fs = require('fs');
const path = require('path');
const https = require('https');

const rtdbBackupPath = path.join(__dirname, '..', 'old_firebase_backup', 'rtdb_full_backup.json');
const authBackupPath = path.join(__dirname, '..', 'old_firebase_backup', 'auth_users_backup.json');

const TARGET_DB_URL = "https://diusyncs-default-rtdb.firebaseio.com";

async function uploadViaRest() {
  if (!fs.existsSync(rtdbBackupPath)) {
    console.error("Backup file not found at:", rtdbBackupPath);
    process.exit(1);
  }

  console.log("Reading RTDB backup file...");
  const rawData = fs.readFileSync(rtdbBackupPath, 'utf8');
  const data = JSON.parse(rawData);

  console.log("Found keys in backup:", Object.keys(data));

  // Upload key by key to avoid huge payload timeout
  for (const key of Object.keys(data)) {
    console.log(`Uploading key: ${key}...`);
    const keyData = data[key];
    const jsonStr = JSON.stringify(keyData);

    await new Promise((resolve, reject) => {
      const url = new URL(`${TARGET_DB_URL}/${key}.json`);
      const req = https.request(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(jsonStr)
        }
      }, (res) => {
        let body = '';
        res.on('data', d => body += d);
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            console.log(`✓ Successfully uploaded ${key}`);
            resolve();
          } else {
            console.error(`✗ Failed to upload ${key}. Status: ${res.statusCode}`, body);
            reject(new Error(body));
          }
        });
      });

      req.on('error', reject);
      req.write(jsonStr);
      req.end();
    });
  }

  console.log("All RTDB data migrated successfully!");
}

uploadViaRest().catch(err => {
  console.error("Migration error:", err.message);
  process.exit(1);
});
