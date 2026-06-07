import { Card } from './Card';

export function Hand({ cards }) {
  if (cards.length === 0) {
    return <div className="empty-hand" aria-label="No cards yet" />;
  }
  return (
    <div className="hand">
      {cards.map((card, i) => (
        <Card key={`${card.code}-${i}`} card={card} dealIndex={i} />
      ))}
    </div>
  );
}
