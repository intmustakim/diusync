import React, { useState, useEffect } from 'react';
import { DiuQuestionFigure } from '@/lib/digital-question-parser';
import { GEMINI_SVG_DATA } from '@/lib/gemini-svg-data';

interface AuthenticDynamicSvgRendererProps {
  url: string;
  fallbackApiUrl?: string;
  fallback?: React.ReactNode;
}

function FallbackFigureImage({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  // STRICT RULE: Never display cropped scanned photocopy photos or broken image icons.
  // Only authentic clean vector SVGs are permitted in digital examination papers.
  return null;
}

function AuthenticDynamicSvgRenderer({ url, fallbackApiUrl, fallback }: AuthenticDynamicSvgRendererProps) {
  const [svgHtml, setSvgHtml] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadSvg = async () => {
      try {
        let res = await fetch(url);
        // If static file 404s, try dynamic figure API endpoint with smart prefix matching
        if (!res.ok && fallbackApiUrl) {
          res = await fetch(fallbackApiUrl);
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (isMounted) {
          if (text.includes('<svg')) {
            setSvgHtml(text);
          } else {
            setHasError(true);
          }
        }
      } catch {
        if (isMounted) setHasError(true);
      }
    };

    loadSvg();

    return () => {
      isMounted = false;
    };
  }, [url, fallbackApiUrl]);

  if (hasError) {
    return fallback ? <>{fallback}</> : null;
  }

  if (!svgHtml) {
    return (
      <div className="my-3 py-6 flex items-center justify-center text-xs text-muted-foreground animate-pulse font-serif">
        Loading authentic vector diagram...
      </div>
    );
  }

  return (
    <div
      className="my-3 flex flex-col items-center justify-center select-none w-full overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: svgHtml }}
    />
  );
}

/**
 * Universal 1:1 Vector Figure Renderer for DIU Examination Papers.
 * Renders authentic vector SVGs generated directly from physical examination paper scans by Gemini Vision AI.
 * Completely free of hardcoded manual approximations.
 */
export function renderAuthenticVectorFigure(
  figure: DiuQuestionFigure,
  indexOrQid?: number | string
): React.ReactNode {
  // Extract potential question ID and figure base name from image URL
  const urlMatch = figure.imageUrl ? figure.imageUrl.match(/\/figures\/(\d+)\/([^\/]+)\.(svg|png|jpg|jpeg)/i) : null;
  const qid = urlMatch ? urlMatch[1] : (indexOrQid ? String(indexOrQid) : '');
  const figBaseName = urlMatch ? urlMatch[2] : '';
  const derivedKey = qid && figBaseName ? `${qid}_${figBaseName}` : null;

  // 1. Direct SVG content if present in GEMINI_SVG_DATA or rawTag (Instant 0-ms render)
  const svgContent =
    (figure.id && GEMINI_SVG_DATA[figure.id]) ||
    (derivedKey && GEMINI_SVG_DATA[derivedKey]) ||
    (figure.rawTag?.startsWith('<svg') ? figure.rawTag : null);

  if (svgContent) {
    return (
      <div
        key={`fig-svg-${figure.id || derivedKey || indexOrQid || 0}`}
        className="my-3 flex flex-col items-center justify-center select-none w-full overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: svgContent }}
      />
    );
  }

  // 2. Direct authentic image / vector URL
  if (figure.imageUrl) {
    const fallbackApiUrl = qid && figBaseName
      ? `/api/questionbank/figure?questionId=${encodeURIComponent(qid)}&name=${encodeURIComponent(figBaseName)}`
      : undefined;

    const pngCandidate = figure.imageUrl.replace(/\.svg$/i, '.png');

    if (figure.imageUrl.endsWith('.svg')) {
      return (
        <AuthenticDynamicSvgRenderer
          key={`fig-dyn-${figure.id || derivedKey || indexOrQid || 0}`}
          url={figure.imageUrl}
          fallbackApiUrl={fallbackApiUrl}
          fallback={
            <FallbackFigureImage
              src={pngCandidate}
              alt={figure.description || 'Examination Diagram'}
            />
          }
        />
      );
    }

    // If an image URL is .png/.jpg, automatically attempt loading the clean .svg vector first
    const svgCandidate = figure.imageUrl.replace(/\.(png|jpg|jpeg)$/i, '.svg');
    return (
      <AuthenticDynamicSvgRenderer
        key={`fig-dyn-cand-${figure.id || indexOrQid || 0}`}
        url={svgCandidate}
        fallbackApiUrl={fallbackApiUrl}
        fallback={
          <FallbackFigureImage
            src={figure.imageUrl}
            alt={figure.description || 'Examination Diagram'}
          />
        }
      />
    );
  }

  // 3. Intelligent fallback for tagged questions (e.g. fig-g1.c-1, fig-1)
  const idMatch = figure.id?.match(/fig-g?(\d+)\.?([a-z0-9]*)/i);
  if (idMatch) {
    const mainDigit = idMatch[1];
    const subLetter = idMatch[2]?.toLowerCase() || '';

    // Check precompiled SVG data using question-number variants
    const candidateKeys = [
      qid && subLetter ? `${qid}_q${mainDigit}${subLetter}` : null,
      qid ? `${qid}_q${mainDigit}` : null,
      qid && subLetter ? `${qid}_q${mainDigit}${subLetter}_isomorphic` : null,
      qid && subLetter ? `${qid}_q${mainDigit}${subLetter}_bipartite` : null,
      qid && subLetter ? `${qid}_q${mainDigit}${subLetter}_cube` : null,
      qid && subLetter ? `${qid}_q${mainDigit}${subLetter}_prim` : null,
      qid && subLetter ? `${qid}_q${mainDigit}${subLetter}_dijkstra` : null,
    ].filter(Boolean) as string[];

    for (const key of candidateKeys) {
      if (GEMINI_SVG_DATA[key]) {
        return (
          <div
            key={`fig-svg-cand-${key}`}
            className="my-3 flex flex-col items-center justify-center select-none w-full overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: GEMINI_SVG_DATA[key] }}
          />
        );
      }
    }

    if (qid) {
      const dynamicUrl = `/api/questionbank/figure?questionId=${encodeURIComponent(qid)}&main=${encodeURIComponent(mainDigit)}&sub=${encodeURIComponent(subLetter)}`;
      return (
        <AuthenticDynamicSvgRenderer
          key={`fig-dyn-api-${figure.id || qid}-${mainDigit}-${subLetter}`}
          url={dynamicUrl}
          fallback={null}
        />
      );
    }
  }

  // Never display broken placeholder boxes [Diagram: ...] or [Figure: ...]
  return null;
}
