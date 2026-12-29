export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <style>{`
        body:has(.docs-layout)::before {
          display: none !important;
        }
        body:has(.docs-layout) main {
          max-width: none;
          padding-left: 0;
          padding-right: 0;
        }
      `}</style>
      <div className="docs-layout">{children}</div>
    </>
  );
}
