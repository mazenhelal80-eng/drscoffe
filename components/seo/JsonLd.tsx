import React from "react";

interface JsonLdProps {
  data: Record<string, unknown>;
}

/**
 * Safely renders Schema.org JSON-LD structured data.
 * Escapes '<' to prevent closing script tag injection.
 */
export function JsonLd({ data }: JsonLdProps) {
  const safeJson = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
