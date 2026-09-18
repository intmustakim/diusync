import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

export async function POST(request: Request) {
  let tempFilePath: string | null = null;
  
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const department = formData.get('department') as string;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Save to temp file
    const tempDir = os.tmpdir();
    tempFilePath = path.join(tempDir, `routine_${Date.now()}.xlsx`);
    fs.writeFileSync(tempFilePath, buffer);
    
    // Execute python parser
    // We assume `uv` is available in the environment path or we execute python normally.
    // Given the project structure, executing python module:
    const cwd = process.cwd(); // The root of Next.js / Python project
    
    try {
      const { stdout, stderr } = await execAsync(`uv run python -m parser_engine.cli "${tempFilePath}"`, { cwd });
      
      let result;
      try {
          result = JSON.parse(stdout);
      } catch (jsonErr) {
          console.error("Failed to parse JSON from Python:", stdout);
          console.error("STDERR:", stderr);
          throw new Error("Python parser returned invalid JSON. See server logs.");
      }
      
      if (result.error) {
          throw new Error(result.error);
      }
      
      // Transform python output to match the frontend expected format
      const frontendRecords = result.records.map((r: any) => {
          let status = "approved";
          
          if (r.faculty_initials === "TBA") status = "MISSING_FACULTY";
          
          // Map Python TimeSlot to frontend expectations
          const startTime = r.time_slot.start_time;
          const endTime = r.time_slot.end_time;
          
          // Check for conflicts
          const conflict = result.validation_errors.find((err: any) => 
             err.source_ref && err.source_ref.coordinate === r.source_ref.coordinate
          );
          
          if (conflict) {
              status = conflict.issue_type;
          }

          let labSection = null;
          let section = r.course.section;
          if (r.is_lab) {
              if (section.match(/^[A-Z]\d+$/)) {
                  labSection = section; // K1
                  section = section[0]; // K
              }
          }
          
          return {
            id: `class_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            day: r.day,
            startTime: startTime,
            endTime: endTime,
            courseCode: r.course.code,
            courseName: null,
            teacher: null,
            teacherInitials: r.faculty_initials !== "TBA" ? r.faculty_initials : null,
            room: r.room,
            rawRoom: r.room,
            batch: r.course.batch,
            section: section,
            labSection: labSection,
            status: status,
            source: {
                roomCell: r.source_ref.coordinate,
                courseCell: r.source_ref.coordinate,
                facultyCell: r.source_ref.coordinate,
                timeCell: r.source_ref.coordinate,
                sheetName: r.source_ref.sheet_name
            }
          };
      });

      return NextResponse.json({
        parser_recommended: "PYTHON_ROUTINE_V1",
        match_confidence: result.source_coverage,
        department: result.department,
        records_extracted: frontendRecords.length,
        conflicts: result.validation_errors.length,
        preview_data: frontendRecords
      });
      
    } catch (e: any) {
      console.error("Python Execution Error", e);
      return NextResponse.json({ error: "Failed to parse file with Python engine. " + (e.message || "") }, { status: 500 });
    }
    
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  } finally {
      if (tempFilePath && fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
      }
  }
}
