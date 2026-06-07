import { useEffect, useRef, useState } from 'react';

const BACK_URL = 'https://deckofcardsapi.com/static/img/back.png';

export function Card({ card, dealIndex = 0 }) {
  const [revealed, setRevealed] = useState(!card.hidden);
  const prevHiddenRef = useRef(card.hidden);

  useEffect(() => {
    if (prevHiddenRef.current === true && card.hidden === false) {
      const t = setTimeout(() => setRevealed(true), 80);
      return () => clearTimeout(t);
    }
    prevHiddenRef.current = card.hidden;
  }, [card.hidden]);

  const label = revealed
    ? `${card.value} of ${card.suit}`
    : 'Hidden card';

  return (
    <div
      className="card-wrapper"
      style={{ '--i': dealIndex }}
      aria-label={label}
      role="img"
    >
      <div className={`card-inner${revealed ? ' revealed' : ''}`}>
        <div className="card-face card-front">
          <img src={card.image} alt="" draggable={false} />
        </div>
        <div className="card-face card-back">
          <img src={BACK_URL} alt="" draggable={false} />
        </div>
      </div>
    </div>
  );
}
