const { initializeApp, cert } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const fs = require('fs');
require('dotenv').config({ path: '.env.local' });

const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!serviceAccountString) {
  console.error("Missing FIREBASE_SERVICE_ACCOUNT");
  process.exit(1);
}

const serviceAccount = JSON.parse(serviceAccountString);
if (serviceAccount.private_key) {
  serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
}

initializeApp({
  credential: cert(serviceAccount),
  databaseURL: "https://diu-routinee-default-rtdb.firebaseio.com",
});

const db = getDatabase();

async function upload() {
  try {
    const rawData = fs.readFileSync('transport_api_response.json', 'utf8');
    const data = JSON.parse(rawData);
    
    if (data.status && data.data) {
      await db.ref('transportData').set({
        transport: data,
        lastUpdated: Date.now()
      });
      console.log('Successfully uploaded transport data to Firebase!');
    } else {
      console.log('Invalid JSON format');
    }
  } catch (err) {
    console.error('Error uploading:', err);
  }
  process.exit(0);
}

upload();
