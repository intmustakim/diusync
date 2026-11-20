const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

const env = fs.readFileSync('.env.local', 'utf8');
const envVars = {};
env.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) envVars[match[1].trim()] = match[2].trim().replace(/^["']|["']$/g, '');
});

const oauth2Client = new google.auth.OAuth2(
  envVars.GOOGLE_CLIENT_ID,
  envVars.GOOGLE_CLIENT_SECRET
);
oauth2Client.setCredentials({ refresh_token: envVars.GOOGLE_REFRESH_TOKEN });
const drive = google.drive({ version: 'v3', auth: oauth2Client });

const QUESTIONBANK_FOLDER_ID = '1YDyJbICKNplgTKW4zxDN7IMaFLIpMd8O';

async function uploadSingle(qid, courseName = 'Mathematics') {
  const pdfPath = path.join(process.cwd(), 'public', 'scanned_papers', `${qid}.pdf`);
  if (!fs.existsSync(pdfPath)) {
    console.log(`PDF for Q${qid} not found at ${pdfPath}`);
    return;
  }

  const fileName = `DIU_Exam_Paper_${qid}_${courseName.replace(/[^a-zA-Z0-9_-]/g, '_')}_MasterCopy.pdf`;
  console.log(`Uploading ${fileName} to Google Drive folder ${QUESTIONBANK_FOLDER_ID}...`);

  const res = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [QUESTIONBANK_FOLDER_ID],
      description: `DIUSync 1:1 Master Copy Examination Paper for Question ID ${qid}`,
    },
    media: {
      mimeType: 'application/pdf',
      body: fs.createReadStream(pdfPath),
    },
    fields: 'id, name, webViewLink, webContentLink',
    supportsAllDrives: true,
  });

  console.log(`Uploaded Q${qid} successfully! Drive File ID: ${res.data.id}`);
  console.log(`View link: ${res.data.webViewLink}`);
}

const targetQid = process.argv[2] || '1884';
const courseName = process.argv[3] || 'Mathematics_I';
uploadSingle(targetQid, courseName).catch(console.error);

