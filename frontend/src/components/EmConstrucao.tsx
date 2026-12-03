type Props = { titulo: string };

/** Placeholder para as páginas que ainda não foram implementadas. */
export function EmConstrucao({ titulo }: Props) {
  return (
    <section>
      <h1>{titulo}</h1>
      <p className="muted">Em construção.</p>
    </section>
  );
}
