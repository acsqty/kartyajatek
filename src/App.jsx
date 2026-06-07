import { useBlackjack } from './hooks/useBlackjack';
import { Hand } from './components/Hand';
import './App.css';

const EREDMENYEK = {
  blackjack: { text: 'BLACKJACK!',       sub: 'Természetes 21 — 3:2 kifizetés!', cls: 'blackjack' },
  win:       { text: 'NYERTÉL!',          sub: 'Gratulálok!',                      cls: 'win' },
  dealerBust:{ text: 'AZ OSZTÓ TÚLLÉPTE!',sub: 'Megnyerted a kört!',               cls: 'win' },
  bust:      { text: 'TÚLLÉPÉS!',         sub: 'Átlépted a 21-et',                 cls: 'lose' },
  lose:      { text: 'AZ OSZTÓ NYERT',    sub: 'Majd legközelebb!',                cls: 'lose' },
  push:      { text: 'DÖNTETLEN',         sub: 'Egyenlőség — a tét visszajár!',    cls: 'push' },
};

const TET_OSSZ = [10, 25, 50, 100, 250];

export default function App() {
  const {
    playerCards, dealerCards,
    playerScore, dealerScore,
    gameStatus, result, isLoading,
    chips, bet, stats, errorMsg,
    startGame, hit, stand, setBetAmount,
  } = useBlackjack();

  const isPlaying = gameStatus === 'playing';
  const isEnded   = gameStatus === 'ended';
  const isIdle    = gameStatus === 'idle';
  const canBet    = isIdle || isEnded;
  const nincsZseton = chips === 0;

  const eredmenyInfo = result ? EREDMENYEK[result] : null;
  const dealerVanRejtett = dealerCards.some(c => c.hidden);
  const dealerMegjelenites = dealerVanRejtett
    ? `${dealerScore > 0 ? dealerScore : '?'}+?`
    : dealerScore || '—';

  return (
    <div className="app">
      <div className="bg-shape bg-shape-1" aria-hidden="true">♠</div>
      <div className="bg-shape bg-shape-2" aria-hidden="true">♥</div>
      <div className="bg-shape bg-shape-3" aria-hidden="true">♦</div>
      <div className="bg-shape bg-shape-4" aria-hidden="true">♣</div>
      <div className="bg-shape bg-shape-5" aria-hidden="true">♠</div>
      <div className="bg-shape bg-shape-6" aria-hidden="true">♥</div>

      <header className="header">
        <div className="logo">
          <span className="suit-icon suit-spade" aria-hidden="true">♠</span>
          <h1 className="title">BLACKJACK</h1>
          <span className="suit-icon suit-heart" aria-hidden="true">♥</span>
        </div>
        <p className="subtitle">— KÁRTYAKASZINÓ —</p>
      </header>

      <div className="stats-bar" role="status" aria-label="Játékstatisztika">
        <div className="stat">
          <span className="stat-label">Nyerés</span>
          <span className="stat-value stat-wins">{stats.wins}</span>
        </div>
        <div className="stat stat-chips">
          <span className="stat-label">Zsetonok</span>
          <span className="stat-value">{chips.toLocaleString('hu-HU')} Ft</span>
        </div>
        <div className="stat">
          <span className="stat-label">Vesztés</span>
          <span className="stat-value stat-losses">{stats.losses}</span>
        </div>
      </div>

      <main className="table" aria-label="Blackjack asztal">
        <span className="corner corner-tl" aria-hidden="true">♠</span>
        <span className="corner corner-tr" aria-hidden="true">♥</span>
        <span className="corner corner-bl" aria-hidden="true">♦</span>
        <span className="corner corner-br" aria-hidden="true">♣</span>

        <section className="play-area dealer-area" aria-label="Osztó lapjai">
          <div className="area-header">
            <span className="area-label">Osztó</span>
            <div className={`score-badge${dealerScore > 21 ? ' busted' : ''}`}>
              {dealerMegjelenites}
            </div>
          </div>
          <Hand cards={dealerCards} />
        </section>

        <section className="center-section" aria-live="polite">
          {isLoading && isIdle && (
            <div className="spinner" aria-label="Betöltés">
              <div className="spin-ring" />
            </div>
          )}
          {isPlaying && isLoading && (
            <p className="dealing-text">Osztás...</p>
          )}
          {isEnded && eredmenyInfo && (
            <div className={`result-banner result-${eredmenyInfo.cls}`}>
              <strong className="result-main">{eredmenyInfo.text}</strong>
              <span className="result-sub">{eredmenyInfo.sub}</span>
              {['blackjack','win','dealerBust'].includes(result) && (
                <div className="sparkles" aria-hidden="true">✦ ✦ ✦</div>
              )}
            </div>
          )}
          {isIdle && !isLoading && (
            <div className="welcome">
              <span className="welcome-suits" aria-hidden="true">♠ ♥ ♦ ♣</span>
              <p>Válaszd ki a tétedet, majd osszatok!</p>
            </div>
          )}
          {errorMsg && <p className="error-msg" role="alert">{errorMsg}</p>}
        </section>

        <section className="play-area player-area" aria-label="A te lapjaid">
          <div className="area-header">
            <span className="area-label">Te</span>
            <div className={`score-badge${playerScore > 21 ? ' busted' : ''}`}>
              {playerScore || '—'}
            </div>
          </div>
          <Hand cards={playerCards} />
        </section>
      </main>

      {canBet && !nincsZseton && (
        <div className="bet-area" aria-label="Tét">
          <p className="bet-label">
            Jelenlegi tét: <strong className="bet-amount">{bet} Ft</strong>
          </p>
          <div className="chip-row" role="group" aria-label="Zseton összegek">
            {TET_OSSZ.map(amount => (
              <button
                key={amount}
                className={`chip${bet === amount ? ' chip-active' : ''}`}
                onClick={() => setBetAmount(amount)}
                disabled={amount > chips}
                aria-pressed={bet === amount}
              >
                {amount}
              </button>
            ))}
            <button
              className={`chip chip-allin${bet === chips ? ' chip-active' : ''}`}
              onClick={() => setBetAmount(chips)}
              disabled={chips === 0}
              aria-pressed={bet === chips}
            >
              MINDENT
            </button>
          </div>
        </div>
      )}

      <div className="controls">
        {canBet && (
          <button
            className="btn btn-deal"
            onClick={startGame}
            disabled={isLoading || nincsZseton}
          >
            {isEnded ? 'Új játék' : 'Osztás'}
          </button>
        )}
        {isPlaying && (
          <>
            <button className="btn btn-hit" onClick={hit} disabled={isLoading} aria-label="Lapot kérek">
              Lapot kérek
            </button>
            <button className="btn btn-stand" onClick={stand} disabled={isLoading} aria-label="Megállok">
              Megállok
            </button>
          </>
        )}
      </div>

      {nincsZseton && isEnded && (
        <div className="broke-panel">
          <p className="broke-title">Elfogytak a zsetonok!</p>
          <button className="btn btn-deal" onClick={() => window.location.reload()}>
            Újrakezdem (1 000 Ft)
          </button>
        </div>
      )}

      {isPlaying && (
        <p className="bet-indicator" aria-label={`Jelenlegi tét: ${bet} Ft`}>
          Tét: {bet} Ft
        </p>
      )}
    </div>
  );
}
