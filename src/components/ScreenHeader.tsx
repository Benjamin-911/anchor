export default function ScreenHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
}) {
  return (
    <header className="mb-6">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="mt-1 text-[30px] leading-[1.15]">{title}</h1>
      {intro && <p className="mt-2 text-[15px] leading-relaxed text-muted">{intro}</p>}
    </header>
  );
}
