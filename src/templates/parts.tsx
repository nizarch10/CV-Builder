/** Optional building blocks. A template may use these or draw everything itself. */
import { bullets, contactLines, dateRange, type CVData, type Item, type Section } from '@/lib/cv';

export function Contacts({ cv }: { cv: CVData }) {
  return <ul className="contacts">{contactLines(cv.personal).map((c, i) => <li key={i}>{c}</li>)}</ul>;
}

export function Entry({ item, type }: { item: Item; type: Section['type'] }) {
  const lines = bullets(item.description);
  if (type === 'skills') return <p className="skill">{item.title && <strong>{item.title}: </strong>}{lines.join(', ')}</p>;
  const sub = [item.subtitle, item.location].filter(Boolean).join(', ');
  return (
    <article className="entry">
      <header>
        <h3>{item.title}</h3>
        {dateRange(item) && <span className="date">{dateRange(item)}</span>}
      </header>
      {sub && <p className="sub">{sub}</p>}
      {lines.length === 1 && <p className="note">{lines[0]}</p>}
      {lines.length > 1 && <ul className="bullets">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
    </article>
  );
}

export function Sections({ sections }: { sections: Section[] }) {
  return <>{sections.map((s) => (
    <section key={s.id} className={`block block-${s.type}`}>
      <h2>{s.title}</h2>
      {s.items.map((i) => <Entry key={i.id} item={i} type={s.type} />)}
    </section>
  ))}</>;
}

export function Summary({ cv, title = 'Profile' }: { cv: CVData; title?: string }) {
  return cv.summary ? <section className="block"><h2>{title}</h2><p>{cv.summary}</p></section> : null;
}
