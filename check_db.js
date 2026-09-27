const admin = require("firebase-admin");
const fs = require("fs");

const envVars = fs.readFileSync(".env.local", "utf8");
const match = envVars.match(/FIREBASE_SERVICE_ACCOUNT='([^']+)'/);
const serviceAccount = JSON.parse(match[1]);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://diu-routine-b0933-default-rtdb.firebaseio.com"
});

const db = admin.database();

async function run() {
  const active = (await db.ref("routines/active").once("value")).val();
  console.log("ACTIVE:", active);
  
  const depts = (await db.ref("departments").once("value")).val();
  console.log("DEPTS:", depts);
  
  process.exit(0);
}

run();
