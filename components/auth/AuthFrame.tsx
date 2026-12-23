/** The two halves of an auth page. The form comes first in the document, so it leads on phones. */
export function AuthFrame({
  form,
  children,
}: {
  form: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="auth-frame">
      <div className="auth-sheet">
        <div className="auth-paper auth-torn">{form}</div>
      </div>
      <section className="auth-story on-teal" aria-labelledby="auth-story-title">
        {children}
      </section>
    </main>
  );
}
