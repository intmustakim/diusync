# DIUSync Platform

A complete academic data processing and publishing platform for Daffodil International University. 

This repository contains the Next.js frontend (App Router) and the Python Serverless endpoints for processing academic documents (PDF, Excel, Word).

## Architecture

- **Frontend:** Next.js, React, Tailwind CSS, shadcn/ui, Framer Motion
- **Backend/Processing:** Vercel Python Serverless Functions (`/api`), openpyxl, PyMuPDF, python-docx
- **Database:** Firebase Realtime Database
- **Authentication:** Firebase Auth (Admin only)
- **Hosting:** Vercel

## Local Development Setup 

### 1. Frontend Setup
```bash
npm install
npm run dev
```

### 2. Python Backend Setup (Optional for local testing)
If you want to run the python endpoints locally:
```bash
cd api
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python process.py
```

### 3. Firebase Configuration
Copy `.env.example` to `.env.local` and add your Firebase credentials:
```bash
cp .env.example .env.local
```
Configure your environment variables in `.env.local`:
```env
NEXT_PUBLIC_FIREBASE_API_KEY="your-api-key"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your-app.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_DATABASE_URL="https://your-app-default-rtdb.firebaseio.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your-project"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your-app.firebasestorage.app"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
NEXT_PUBLIC_FIREBASE_APP_ID="your-app-id"
```

## Security Rules (Firebase)
To protect your data, deploy the following Firebase Realtime Database rules:

```json
{
  "rules": {
    "routines": {
      ".read": true,
      ".write": "auth != null && auth.token.admin === true"
    },
    "faculty": {
      ".read": true,
      ".write": "auth != null && auth.token.admin === true"
    },
    "parserProfiles": {
      ".read": "auth != null && auth.token.admin === true",
      ".write": "auth != null && auth.token.admin === true"
    }
  }
}
```

## Parser Architecture
The document processing engine uses a deterministic, rule-based algorithm:
1. **File Type Detection**: Detects PDF, XLSX, DOCX.
2. **Fingerprinting**: Analyzes structure to generate a layout fingerprint.
3. **Parser Matching**: Checks Firebase `parserProfiles` for a match > 90%.
4. **Extraction & Normalization**: Extracts records based on strict rules.
5. **Conflict Engine**: Applies Room-Priority rule for duplicate slots.

## Deployment to Vercel
1. Push to GitHub.
2. Import project in Vercel.
3. Next.js preset will be automatically detected.
4. Python functions in `/api` will be automatically deployed by `vercel.json`.
5. Add the `NEXT_PUBLIC_FIREBASE_*` environment variables.
