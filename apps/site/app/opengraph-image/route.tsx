import { ImageResponse } from 'next/og';
import { Logo } from '../_brand/Logo';
export const dynamic = 'force-static';

const size = { width: 1200, height: 630 };

export function GET() {
  return new ImageResponse(
    <div
      style={{
        ...size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'white',
      }}
    >
      <Logo width={740} />
    </div>,
    { ...size, headers: { 'Cache-Control': 'public, max-age=0, must-revalidate' } },
  );
}
