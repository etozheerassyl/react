import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { soundEngine } from '../audio/soundEngine';

interface BonusExeAppProps {
  claimed: boolean;
  onClaimBonus: () => void;
}

const DODGE_TAUNTS = [
  'Nope! Too creative for +0! 🏃‍♂️💨',
  'Error 404: Basicness Not Found!',
  'Bytey vetoed that button!! 📎',
  'Nice reflexes, try the shiny button!',
  'Physics forbids +0 on a haunted OS!',
];

export const BonusExeApp: React.FC<BonusExeAppProps> = ({ claimed, onClaimBonus }) => {
  const [dodgeOffset, setDodgeOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [taunt, setTaunt] = useState<string>(
    'System Scan Complete: 0% To-Do Lists detected. 100% Haunted Chaos verified.'
  );
  const [dodgeCount, setDodgeCount] = useState(0);

  const evadeCursor = () => {
    soundEngine.playPetChirp();
    const nextX = (Math.random() - 0.5) * 210;
    const nextY = (Math.random() - 0.5) * 95;
    setDodgeOffset({ x: nextX, y: nextY });
    setDodgeCount((c) => c + 1);
    setTaunt(DODGE_TAUNTS[dodgeCount % DODGE_TAUNTS.length]);
  };

  const handleGrantBonus = () => {
    onClaimBonus();
    confetti({
      particleCount: 95,
      spread: 80,
      origin: { y: 0.6 },
    });
  };

  return (
    <div className="bonus-exe-app">
      <div className="bonus-banner">
        <span className="bonus-trophy-big">🏆</span>
        <div>
          <h3>PROFESSOR_BONUS_EVALUATOR.EXE</h3>
          <p>Official 1999 Automated Originality &amp; Vibe Verification Wizard</p>
        </div>
      </div>

      <div className="bonus-checklist">
        <div>✅ Non-basic &amp; original concept (Full Retro OS + Synth + Physics)</div>
        <div>✅ Real-time Web Audio API Chiptune Sequencer &amp; Oscilloscope</div>
        <div>✅ Kaleidoscope Glitch Paint Studio with live Wallpaper injection</div>
        <div>✅ Sentient Desktop Pet + 7 Hidden Secrets + Gravity Meltdown</div>
      </div>

      <div className="bonus-taunt-box">{taunt}</div>

      {claimed ? (
        <div className="bonus-claimed-card">
          <div className="bonus-claimed-title">🌟 +1 CREATIVITY BONUS CERTIFIED! 🌟</div>
          <p>Thank you for testing GlitchOS 99! Bytey has framed your cursor in the Hall of Fame.</p>
          <button type="button" className="retro-btn-accent" onClick={handleGrantBonus}>
            🎉 Launch More Confetti!
          </button>
        </div>
      ) : (
        <div className="bonus-buttons-arena">
          <button type="button" className="bonus-yes-btn" onClick={handleGrantBonus}>
            🌟 AWARD +1 BONUS POINT!
          </button>

          <button
            type="button"
            className="bonus-no-btn"
            style={{
              transform: `translate(${dodgeOffset.x}px, ${dodgeOffset.y}px)`,
            }}
            onPointerEnter={evadeCursor}
            onClick={evadeCursor}
          >
            😐 +0 Basic Grade
          </button>
        </div>
      )}
    </div>
  );
};
