import { useMemo } from 'react';
import DOMPurify from 'dompurify';

interface SafeSvgPreviewProps {
  svg: string;
  className?: string;
}

export function SafeSvgPreview({ svg, className = '' }: SafeSvgPreviewProps) {
  const sanitized = useMemo(() => {
    return DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true } });
  }, [svg]);

  return (
    <div
      className={`overflow-hidden [&_svg]:w-full [&_svg]:h-full [&_svg]:block ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
}
