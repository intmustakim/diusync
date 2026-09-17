const fs = require('fs');
const readline = require('readline');

async function processLineByLine() {
  const fileStream = fs.createReadStream('C:/Users/nursa/.gemini/antigravity-ide/brain/22b7278a-d0e1-4065-85a2-8e7e922c71c4/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let matchFound = null;

  for await (const line of rl) {
    try {
        const parsed = JSON.parse(line);
        if (parsed.tool_calls) {
            for (const call of parsed.tool_calls) {
                if (call.name === 'write_to_file' && call.args && call.args.TargetFile && (call.args.TargetFile.endsWith('/api/process/route.ts') || call.args.TargetFile.endsWith('\\api\\process\\route.ts')) && call.args.CodeContent) {
                    if (!call.args.CodeContent.includes('uv run python')) {
                        matchFound = call.args.CodeContent;
                    }
                }
            }
        }
    } catch (e) {
        // ignore JSON parse errors
    }
  }
  
  if (matchFound) {
      fs.writeFileSync('C:/Users/nursa/.gemini/antigravity-ide/scratch/diu-routine/src/app/api/process/route.ts', matchFound);
      console.log('Successfully recovered route.ts');
  } else {
      console.log('Could not find match');
  }
}

processLineByLine();
