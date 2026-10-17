import { NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import os from 'os';
import fs from 'fs/promises';
import crypto from 'crypto';

const execFileAsync = promisify(execFile);

// Allow Vercel serverless function to wait up to 60 seconds (useful if Render is waking up)
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const department = formData.get('department') as string;
    const routineType = (formData.get('routineType') as string) || 'class';

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Determine environment (Local vs Production)
    const isDevelopment = process.env.NODE_ENV === 'development';

    if (!isDevelopment) {
      // --- PRODUCTION MODE (Calls Render API) ---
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
          } catch(e) {}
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
        return NextResponse.json({ error: 'Failed to connect to Parser API. Please ensure Render API is running.' }, { status: 500 });
      }
    } 

    // --- LOCAL DEVELOPMENT MODE (Runs original python cli.py) ---
    const buffer = Buffer.from(await file.arrayBuffer());
    const tempDir = os.tmpdir();
    const originalName = file.name || 'document.pdf';
    const ext = path.extname(originalName) || '.pdf';
    const tempFilePath = path.join(tempDir, `diu_routine_${crypto.randomUUID()}${ext}`);
    
    await fs.writeFile(tempFilePath, buffer);

    // Run Python parser
    const pythonExecutable = path.join(process.cwd(), 'parser_engine', '.venv', 'Scripts', 'python.exe');
    const cliScript = path.join(process.cwd(), 'parser_engine', 'cli.py');
    
    let stdoutData = '';
    
    try {
      const { stdout } = await execFileAsync(pythonExecutable, [cliScript, tempFilePath, department || "Auto Detect", routineType], {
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

    return NextResponse.json(parsedResult);
  } catch (err: any) {
    console.error('SWE V3 parser route error:', err);
    return NextResponse.json({ error: err.message ?? 'Unknown parser error' }, { status: 500 });
  }
}
