const fs = require('fs');
const path = require('path');

const VALID_GEMINI_KEYS = [
  'AQ.Ab8RN6Lc9BcdTdRf_vlpM6dyJ-MO2Kvr44FsBPny9z2aSj-w2A',
  'AQ.Ab8RN6LKFGLGTROuNCZDokOpE6kJNy4uHyOm4uDurq1PiAER2Q',
  'AQ.Ab8RN6ITbO99oN1XrvmUAR1-hcr7DgQ9uHnqk62PxHfem-SAkA',
  'AQ.Ab8RN6I0T_p4glGIpo5_5QJyspfGkMdIfHp7q-wmUCorlEsH9w',
  'AQ.Ab8RN6LTdi6XSGvpLncgae0mdxlzBnu8oZfGenUX1pC_gqfsWQ'
];

let currentKeyIndex = 0;

function getNextKey() {
  const key = VALID_GEMINI_KEYS[currentKeyIndex];
  currentKeyIndex = (currentKeyIndex + 1) % VALID_GEMINI_KEYS.length;
  return key;
}

/**
 * Gemini Vision 1:1 Vectorizer Pipeline
 * Takes a figure image and prompts Gemini Vision to generate exact 1:1 SVG vector code.
 */
async function vectorizeWithGemini(imagePath, apiKey = null, model = 'gemini-3.5-flash') {
  if (!fs.existsSync(imagePath)) {
    throw new Error(`Image not found at ${imagePath}`);
  }

  const imageBuffer = fs.readFileSync(imagePath);
  const base64Data = imageBuffer.toString('base64');
  const ext = path.extname(imagePath).toLowerCase();
  const mimeType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';

  const prompt = `You are an expert mathematical and technical SVG illustrator.
You are given an authentic, cropped diagram from a university examination paper.
Recreate this EXACT figure as clean, high-precision, standalone SVG code.

CRITICAL REQUIREMENTS:
1. 1:1 MATHEMATICAL & TOPOLOGICAL FIDELITY:
   - Match every single vertex/node and its exact text label (e.g. v1..v5, w1..w5, s, t, u, v, w, A..G, 1..7).
   - Match every single edge, curve, double arc, loop, or chord.
   - Match every single cross-tick mark, arrow, weight, number, or notation.
   - Do NOT add any extra vertices or edges that do not exist in the image.
   - Do NOT omit any vertices or edges that exist in the image.
2. CLEAN SCALABLE VECTOR GRAPHICS:
   - Use standard SVG elements: <svg>, <line>, <path>, <circle>, <text>, <g>.
   - Background must be transparent (do NOT draw a background rectangle).
   - Use crisp black strokes (#000000) with stroke-width="2" or matching the drawing.
   - Use Times New Roman italic font for mathematical variables, subscripts (e.g. <tspan font-size="70%" dy="4">1</tspan><tspan dy="-4">) and bold font for vertex names.
   - Set an appropriate viewBox so all labels and curves fit with generous padding without clipping.
3. OUTPUT FORMAT:
   - Return ONLY the <svg ...> ... </svg> code. No markdown fences, no conversational text.`;

  const requestBody = {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: mimeType,
              data: base64Data
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 8192,
      thinkingConfig: {
        thinkingBudget: 0
      }
    }
  };

  const keysToTry = apiKey ? [apiKey] : VALID_GEMINI_KEYS;
  let lastError = null;

  for (let attempt = 0; attempt < keysToTry.length; attempt++) {
    const key = apiKey || getNextKey();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(60000)
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        const err = data.error || { message: `HTTP ${response.status}` };
        lastError = new Error(`Gemini API Error: ${err.message}`);
        continue; // Try next key
      }

      const candidate = data.candidates?.[0];
      const text = candidate?.content?.parts?.[0]?.text || '';

      // Extract <svg>...</svg>
      const svgMatch = text.match(/<svg[\s\S]*?<\/svg>/i);
      if (svgMatch) {
        return svgMatch[0];
      } else {
        lastError = new Error(`Gemini response did not contain valid SVG markup. Response: ${text.slice(0, 300)}`);
      }
    } catch (e) {
      lastError = e;
    }
  }

  throw lastError || new Error('All Gemini API keys failed');
}

module.exports = { vectorizeWithGemini, VALID_GEMINI_KEYS };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.log('Usage: node scripts/gemini_vectorizer.js <imagePath> [svgOutputPath]');
    process.exit(1);
  }
  const inputImg = args[0];
  const outputSvg = args[1] || inputImg.replace(/\.(png|jpg|jpeg)$/i, '.svg');
  vectorizeWithGemini(inputImg)
    .then((svg) => {
      fs.writeFileSync(outputSvg, svg, 'utf8');
      console.log(`[SUCCESS] Vectorized ${inputImg} -> ${outputSvg} (${svg.length} bytes)`);
    })
    .catch((err) => {
      console.error(`[ERROR] Vectorization failed: ${err.message}`);
      process.exit(1);
    });
}
