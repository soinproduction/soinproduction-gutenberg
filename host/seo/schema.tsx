export function SeoSchema({
  schemas,
  extras = [],
}: {
  schemas: any[];
  extras?: { property: string; content: string }[];
}) {
  return (
    <>
      {extras.map((meta, index) => (
        <meta key={'meta-' + index} property={meta.property} content={meta.content} />
      ))}
      {schemas.map((schema, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
        />
      ))}
    </>
  );
}
