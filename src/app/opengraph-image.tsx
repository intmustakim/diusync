import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const alt = 'DIU Sync - All DIU academic services in one Sync';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  const imagePath = path.join(process.cwd(), 'public', 'opengraph-image.png');
  const imageBuffer = fs.readFileSync(imagePath);
  const base64Image = `data:image/png;base64,${imageBuffer.toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          backgroundColor: '#05070a',
          margin: 0,
          padding: 0,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={base64Image}
          width="1200"
          height="630"
          style={{
            width: '1200px',
            height: '630px',
            objectFit: 'cover',
          }}
          alt="DIU Sync"
        />
      </div>
    ),
    {
      ...size,
    }
  );
}

