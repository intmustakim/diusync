import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'DIU Sync - University Routine & Academic Hub';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          backgroundColor: '#0a0d14',
          backgroundImage: 'radial-gradient(circle at 25px 25px, rgba(255, 255, 255, 0.05) 2%, transparent 0%), radial-gradient(circle at 75px 75px, rgba(255, 255, 255, 0.05) 2%, transparent 0%)',
          backgroundSize: '100px 100px',
          padding: '60px 80px',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Brand Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              backgroundColor: '#4f46e5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontSize: '28px',
              fontWeight: 900,
              boxShadow: '0 8px 24px rgba(79, 70, 229, 0.4)',
            }}
          >
            S
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '36px', fontWeight: 900, color: '#ffffff', letterSpacing: '-0.02em' }}>
              DIU Sync
            </span>
            <span style={{ fontSize: '15px', fontWeight: 700, color: '#818cf8', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Daffodil International University
            </span>
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '980px' }}>
          <h1
            style={{
              fontSize: '56px',
              fontWeight: 900,
              color: '#ffffff',
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
              margin: 0,
            }}
          >
            All DIU Academic Services In One Sync
          </h1>
          <p
            style={{
              fontSize: '22px',
              fontWeight: 500,
              color: '#94a3b8',
              lineHeight: 1.4,
              margin: 0,
            }}
          >
            Class Routine · 2,700+ Question Papers · Campus Transport · Faculty Directory · CGPA Calculator · Empty Rooms
          </p>
        </div>

        {/* Bottom Feature Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {['Question Bank', 'Bus Schedules', 'Room Finder', 'CGPA Calculator', 'Section CRs'].map((pill) => (
            <div
              key={pill}
              style={{
                padding: '8px 18px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#e2e8f0',
                fontSize: '15px',
                fontWeight: 600,
              }}
            >
              {pill}
            </div>
          ))}
          <div
            style={{
              marginLeft: 'auto',
              fontSize: '18px',
              fontWeight: 800,
              color: '#818cf8',
            }}
          >
            diusync.com
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
