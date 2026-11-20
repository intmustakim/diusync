const { google } = require('googleapis');
const fs = require('fs');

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

async function getOrCreateQuestionBankFolder() {
  try {
    const res = await drive.files.list({
      q: "name = 'QuestionBank' and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
      fields: 'files(id, name)',
      spaces: 'drive',
    });

    let folderId = null;
    if (res.data.files && res.data.files.length > 0) {
      folderId = res.data.files[0].id;
      console.log('Found existing QuestionBank folder:', folderId);
    } else {
      console.log('Creating QuestionBank folder on Google Drive...');
      const createRes = await drive.files.create({
        requestBody: {
          name: 'QuestionBank',
          mimeType: 'application/vnd.google-apps.folder',
          description: 'DIUSync Question Bank Master Copies',
        },
        fields: 'id, name',
      });
      folderId = createRes.data.id;
      console.log('Created QuestionBank folder with ID:', folderId);
    }

    // Set permission so files can be viewed
    try {
      await drive.permissions.create({
        fileId: folderId,
        requestBody: { role: 'reader', type: 'anyone' },
      });
      console.log('QuestionBank folder permission set to public reader.');
    } catch (permErr) {
      console.log('Permission status/error:', permErr.message);
    }

    return folderId;
  } catch (err) {
    console.error('Error with QuestionBank folder:', err.message);
  }
}

getOrCreateQuestionBankFolder();
