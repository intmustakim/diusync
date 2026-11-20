import { NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import os from 'os';
import fs from 'fs/promises';
import fsSync from 'fs';
import crypto from 'crypto';
import { verifyAdminRequest } from '@/lib/server-auth';

const execFileAsync = promisify(execFile);

// Allow Vercel serverless function to wait up to 60 seconds (useful if Render is waking up)
export const maxDuration = 60;

/** Locate local Python venv executable if available */
function getLocalPythonExecutable(): string | null {
  const isWindows = process.platform === 'win32';
  const venvPythonWin = path.join(process.cwd(), 'parser_engine', '.venv', 'Scripts', 'python.exe');
  const venvPythonUnix = path.join(process.cwd(), 'parser_engine', '.venv', 'bin', 'python');

  if (isWindows && fsSync.existsSync(venvPythonWin)) {
    return venvPythonWin;
  }
  if (!isWindows && fsSync.existsSync(venvPythonUnix)) {
    return venvPythonUnix;
  }
  return null;
}

export async function POST(request: Request) {
  // 1. Enforce Admin Authentication
  const authCheck = await verifyAdminRequest(request);
  if (!authCheck.authorized) {
    return authCheck.response;
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const department = formData.get('department') as string;
    const routineType = (formData.get('routineType') as string) || 'class';

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Validate file size (max 25MB)
    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json({ error: 'Uploaded routine document exceeds 25MB limit.' }, { status: 413 });
    }

    // Validate file extension
    const fileName = file.name.toLowerCase();
    const isAllowedExt = fileName.endsWith('.pdf') || fileName.endsWith('.xlsx') || fileName.endsWith('.xls') || fileName.endsWith('.docx');
    if (!isAllowedExt) {
      return NextResponse.json({ error: 'Invalid document format. Only PDF, Excel (.xlsx/.xls), and Word (.docx) documents are permitted.' }, { status: 400 });
    }

    // Check if local Python parser engine exists on this machine
    const localPython = getLocalPythonExecutable();
    const cliScript = path.join(process.cwd(), 'parser_engine', 'cli.py');
    const hasLocalEngine = !!(localPython && fsSync.existsSync(cliScript) && process.env.FORCE_REMOTE_PARSER !== 'true');

    if (!hasLocalEngine) {
      // --- REMOTE / CLOUD PARSER MODE (Calls Render API when hosted without local Python) ---
      const API_URL = process.env.PYTHON_API_URL || 'https://diusync-api.onrender.com/parse';
      const API_SECRET = process.env.API_SECRET_KEY || 'diusync_secret_123';

      const renderFormData = new FormData();
      renderFormData.append('file', file);
      renderFormData.append('department', department || "Auto Detect");
      renderFormData.append('routine_type', routineType);

      try {
        const response = await fetch(API_URL, {
          method: 'POST',
          headers: {
            'x-api-key': API_SECRET,
          },
          body: renderFormData as any,
        });

        if (!response.ok) {
          let errorMsg = await response.text();
          try {
            const parsed = JSON.parse(errorMsg);
            errorMsg = parsed.error || errorMsg;
          } catch(e) {
            if (response.status === 404) {
              errorMsg = 'Parser API returned 404 Not Found. If hosted on Render, the instance may be spinning up or the secret key is invalid.';
            } else if (response.status >= 500) {
              errorMsg = `Parser API error (${response.status}): ${response.statusText}`;
            }
          }
          return NextResponse.json({ error: errorMsg }, { status: response.status });
        }

        const result = await response.json();
        if (result.error) {
          return NextResponse.json({ error: result.error }, { status: 400 });
        }

        if (result.department && department !== 'Auto Detect') {
          result.department = department;
        }
        result.routineType = routineType;
        return NextResponse.json(result);
      } catch (err: any) {
        console.error('Render API fetch error:', err);
        return NextResponse.json({ error: 'Failed to connect to Parser API. Please ensure Render API is running or local Python is available.' }, { status: 500 });
      }
    } 

    // --- LOCAL ENGINE MODE (Fast, direct local Python execution) ---
    const buffer = Buffer.from(await file.arrayBuffer());
    const tempDir = os.tmpdir();
    const originalName = file.name || 'document.pdf';
    const ext = path.extname(originalName) || '.pdf';
    const tempFilePath = path.join(tempDir, `diu_routine_${crypto.randomUUID()}${ext}`);
    
    await fs.writeFile(tempFilePath, buffer);
    
    let stdoutData = '';
    
    try {
      const { stdout } = await execFileAsync(localPython, [cliScript, tempFilePath, department || "Auto Detect", routineType], {
        maxBuffer: 1024 * 1024 * 50 // 50 MB buffer for large JSON
      });
      stdoutData = stdout;
    } catch (execError: any) {
      console.error('Python execution error:', execError);
      
      // Attempt to parse stderr or stdout if Python threw an explicit error
      let errMsg = execError.message;
      if (execError.stdout) {
         try {
           const parsed = JSON.parse(execError.stdout);
           errMsg = parsed.error || errMsg;
         } catch(e) {}
      }
      
      await fs.unlink(tempFilePath).catch(() => {});
      return NextResponse.json({ error: errMsg }, { status: 500 });
    }
    
    await fs.unlink(tempFilePath).catch(() => {});

    // Parse the JSON returned by the Python script
    let parsedResult;
    try {
      parsedResult = JSON.parse(stdoutData);
    } catch (parseError) {
      console.error("JSON Parse Error on Python output:", stdoutData.substring(0, 500));
      return NextResponse.json({ error: 'Failed to parse engine output as JSON' }, { status: 500 });
    }

    if (parsedResult.error) {
      return NextResponse.json({ error: parsedResult.error }, { status: 400 });
    }

    if (parsedResult.department && department !== 'Auto Detect') {
      parsedResult.department = department;
    }
    parsedResult.routineType = routineType;

    return NextResponse.json(parsedResult);
  } catch (err: any) {
    console.error('SWE V3 parser route error:', err);
    return NextResponse.json({ error: err.message ?? 'Unknown parser error' }, { status: 500 });
  }
}
