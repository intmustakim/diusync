const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const fs = require('fs');
const path = require('path');

const authBackupPath = path.join(__dirname, '..', 'old_firebase_backup', 'auth_users_backup.json');
const serviceAccountPath = path.join(__dirname, '..', 'service-account-diusyncs.json');

async function importAuthUsers() {
  if (!fs.existsSync(serviceAccountPath)) {
    console.error("Please provide service-account-diusyncs.json in the project root.");
    process.exit(1);
  }

  const sa = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
  const app = initializeApp({
    credential: cert(sa),
    projectId: 'diusyncs'
  });

  const users = JSON.parse(fs.readFileSync(authBackupPath, 'utf8'));
  console.log(`Importing ${users.length} users into diusyncs Firebase Auth...`);

  const userRecords = users.map(u => ({
    uid: u.uid,
    email: u.email,
    displayName: u.displayName || undefined,
    photoURL: u.photoURL || undefined,
    emailVerified: u.emailVerified || false,
    providerData: (u.providerData || []).map(p => ({
      uid: p.uid,
      email: p.email,
      displayName: p.displayName,
      photoURL: p.photoURL,
      providerId: p.providerId
    }))
  }));

  const result = await getAuth(app).importUsers(userRecords);
  console.log(`Success count: ${result.successCount}`);
  console.log(`Failure count: ${result.failureCount}`);
  if (result.errors && result.errors.length > 0) {
    result.errors.forEach(err => console.error(err));
  }
}

importAuthUsers().catch(console.error);
