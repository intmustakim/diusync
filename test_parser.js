const { execFile } = require('child_process');
const path = require('path');
const util = require('util');
const execFileAsync = util.promisify(execFile);

async function test() {
    const pythonExecutable = path.join(process.cwd(), 'parser_engine', '.venv', 'Scripts', 'python.exe');
    const cliScript = path.join(process.cwd(), 'parser_engine', 'cli.py');
    const tempFilePath = 'C:\\Users\\nursa\\.gemini\\antigravity-ide\\brain\\22b7278a-d0e1-4065-85a2-8e7e922c71c4\\eee-class-routine-fall26-version-20-c6f91b52c0.pdf';
    
    try {
        const { stdout, stderr } = await execFileAsync(pythonExecutable, [cliScript, tempFilePath, 'EEE'], {
            maxBuffer: 10 * 1024 * 1024,
            encoding: 'utf-8'
        });
        
        console.log("STDERR:", stderr);
        const data = JSON.parse(stdout);
        console.log('Extracted:', data.total_extracted); 
        console.log('Unparsed:', data.unparsed_count); 
        console.log('Coverage:', data.parse_report?.source_coverage);
    } catch(e) {
        console.error("Execution error:", e);
    }
}
test();
