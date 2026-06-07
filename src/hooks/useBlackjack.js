import { useState, useRef } from 'react';

const API_BASE = 'https://deckofcardsapi.com/api/deck';
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function calculateScore(cards) {
  let score = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.hidden) continue;
    if (card.value === 'ACE') { aces++; score += 11; }
    else if (['KING', 'QUEEN', 'JACK'].includes(card.value)) score += 10;
    else score += parseInt(card.value);
  }
  while (score > 21 && aces > 0) { score -= 10; aces--; }
  return score;
}

export function useBlackjack() {
  const deckIdRef = useRef(null);
  const remainingRef = useRef(0);
  const playerCardsRef = useRef([]);
  const dealerCardsRef = useRef([]);

  const [playerCards, _setPlayerCards] = useState([]);
  const [dealerCards, _setDealerCards] = useState([]);
  const [gameStatus, setGameStatus] = useState('idle'); // idle | playing | ended
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [chips, setChips] = useState(1000);
  const [bet, setBet] = useState(50);
  const [stats, setStats] = useState({ wins: 0, losses: 0, pushes: 0 });
  const [errorMsg, setErrorMsg] = useState('');

  function setPlayerCards(cards) {
    playerCardsRef.current = cards;
    _setPlayerCards(cards);
  }

  function setDealerCards(cards) {
    dealerCardsRef.current = cards;
    _setDealerCards(cards);
  }

  async function fetchCards(count) {
    const res = await fetch(`${API_BASE}/${deckIdRef.current}/draw/?count=${count}`);
    if (!res.ok) throw new Error('Network error');
    const data = await res.json();
    if (!data.success) throw new Error('Draw failed');
    remainingRef.current = data.remaining;
    return data.cards;
  }

  async function ensureDeck() {
    if (deckIdRef.current && remainingRef.current > 20) return;
    const res = await fetch(`${API_BASE}/new/shuffle/?deck_count=6`);
    if (!res.ok) throw new Error('Network error');
    const data = await res.json();
    if (!data.success) throw new Error('Shuffle failed');
    deckIdRef.current = data.deck_id;
    remainingRef.current = data.remaining;
  }

  function resolveGame(r, currentBet) {
    if (r === 'blackjack') {
      setChips(c => c + Math.floor(currentBet * 1.5));
      setStats(s => ({ ...s, wins: s.wins + 1 }));
    } else if (r === 'win' || r === 'dealerBust') {
      setChips(c => c + currentBet);
      setStats(s => ({ ...s, wins: s.wins + 1 }));
    } else if (r === 'push') {
      setStats(s => ({ ...s, pushes: s.pushes + 1 }));
    } else {
      // bust or lose
      setChips(c => Math.max(0, c - currentBet));
      setStats(s => ({ ...s, losses: s.losses + 1 }));
    }
    setResult(r);
    setGameStatus('ended');
  }

  async function startGame() {
    if (chips < bet) { setErrorMsg('Not enough chips!'); return; }
    if (chips === 0) { setErrorMsg('No chips left! Refresh to restart.'); return; }
    setIsLoading(true);
    setErrorMsg('');
    setResult(null);
    setPlayerCards([]);
    setDealerCards([]);

    try {
      await ensureDeck();
      const cards = await fetchCards(4);
      const pCards = [cards[0], cards[2]];
      const dCards = [cards[1], { ...cards[3], hidden: true }];
      setPlayerCards(pCards);
      setDealerCards(dCards);
      setGameStatus('playing');

      if (calculateScore(pCards) === 21) {
        await sleep(900);
        const revealed = dCards.map(c => ({ ...c, hidden: false }));
        setDealerCards(revealed);
        const r = calculateScore(revealed) === 21 ? 'push' : 'blackjack';
        resolveGame(r, bet);
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('Connection error. Please try again.');
      setGameStatus('idle');
    } finally {
      setIsLoading(false);
    }
  }

  async function performStand(pCards, currentBet) {
    setIsLoading(true);
    try {
      let dCards = dealerCardsRef.current.map(c => ({ ...c, hidden: false }));
      setDealerCards(dCards);
      await sleep(700);

      while (calculateScore(dCards) < 17) {
        const [card] = await fetchCards(1);
        dCards = [...dCards, card];
        setDealerCards([...dCards]);
        await sleep(750);
      }

      const pScore = calculateScore(pCards);
      const dScore = calculateScore(dCards);
      let r;
      if (dScore > 21) r = 'dealerBust';
      else if (dScore > pScore) r = 'lose';
      else if (pScore > dScore) r = 'win';
      else r = 'push';

      resolveGame(r, currentBet);
    } catch (e) {
      console.error(e);
      setErrorMsg('Connection error.');
    } finally {
      setIsLoading(false);
    }
  }

  async function hit() {
    if (isLoading || gameStatus !== 'playing') return;
    setIsLoading(true);
    let autoStand = false;
    let cardsForStand = null;

    try {
      const [card] = await fetchCards(1);
      const newCards = [...playerCardsRef.current, card];
      setPlayerCards(newCards);
      const score = calculateScore(newCards);

      if (score > 21) {
        const revealed = dealerCardsRef.current.map(c => ({ ...c, hidden: false }));
        setDealerCards(revealed);
        resolveGame('bust', bet);
      } else if (score === 21) {
        autoStand = true;
        cardsForStand = newCards;
      }
    } catch (e) {
      console.error(e);
      setErrorMsg('Connection error.');
    } finally {
      setIsLoading(false);
    }

    if (autoStand) await performStand(cardsForStand, bet);
  }

  async function stand() {
    if (isLoading || gameStatus !== 'playing') return;
    await performStand(playerCardsRef.current, bet);
  }

  function setBetAmount(amount) {
    const safeAmt = Math.min(Math.max(10, amount), chips);
    setBet(safeAmt);
  }

  return {
    playerCards,
    dealerCards,
    playerScore: calculateScore(playerCards),
    dealerScore: calculateScore(dealerCards.filter(c => !c.hidden)),
    gameStatus,
    result,
    isLoading,
    chips,
    bet,
    stats,
    errorMsg,
    startGame,
    hit,
    stand,
    setBetAmount,
  };
}
