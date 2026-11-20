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

async function uploadPdf(qid, filePath, title) {
  const fileName = `DIU_Exam_Paper_${qid}_${title.replace(/[^a-zA-Z0-9_-]/g, '_')}_MasterCopy.pdf`;
  console.log(`Uploading ${fileName} to Google Drive folder ${QUESTIONBANK_FOLDER_ID}...`);

  const res = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [QUESTIONBANK_FOLDER_ID],
      description: `DIUSync 1:1 Master Copy Examination Paper for Question ID ${qid}`,
    },
    media: {
      mimeType: 'application/pdf',
      body: fs.createReadStream(filePath),
    },
    fields: 'id, name, webViewLink, webContentLink',
    supportsAllDrives: true,
  });

  console.log(`Uploaded successfully! File ID: ${res.data.id}`);
  console.log(`View link: ${res.data.webViewLink}`);
  return res.data;
}

async function main() {
  const papers = [
    { id: '1501', title: 'Discrete_Mathematics_Final_Summer_2025' },
    { id: '133', title: 'Automata_Formal_Languages_Summer_2026' },
    { id: '1951', title: 'Computer_Networks_Final_Exam' },
    { id: '2023', title: 'Database_Management_Systems_Final' },
    { id: '2033', title: 'Data_Structures_Algorithms_Final' },
  ];

  for (const p of papers) {
    const pdfPath = path.join(process.cwd(), 'public', 'scanned_papers', `${p.id}.pdf`);
    if (fs.existsSync(pdfPath)) {
      try {
        await uploadPdf(p.id, pdfPath, p.title);
      } catch (err) {
        console.error(`Error uploading ${p.id}:`, err.message);
      }
    }
  }
}

main().catch(console.error);
