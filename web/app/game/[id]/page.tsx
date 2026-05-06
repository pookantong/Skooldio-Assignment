"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";

const API = `${process.env.NEXT_PUBLIC_API_URL}/game`;

export default function GamePage() {
  const { id } = useParams() as { id: string };

  const [game, setGame] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState<string>("1");

  const call = async (action: string) => {
    let amt: number | undefined;

    if (action === "cut" || action === "bet") {
      const parsed = Number(amount);

      if (!amount || isNaN(parsed) || parsed < 1) return alert("invalid amount");
      if (game.state === "WAITING_FOR_CUT" && parsed >= 52) return alert("cut < 52");
      if (game.state === "WAITING_FOR_BET" && parsed > game.balance) return alert("bet > balance");

      amt = parsed;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/${id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, amount: amt }),
      });

      if (!res.ok) throw new Error(await res.text());

      const data = await res.json();
      setGame(data);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem(`game-${id}`);
    if (saved) setGame(JSON.parse(saved));
  }, [id]);

  useEffect(() => {
    if (game) {
      sessionStorage.setItem(`game-${id}`, JSON.stringify(game));
      setAmount("1");
    }
  }, [game, id]);

  if (!game) return <div>No game state</div>;

  const isCut = game.state === "WAITING_FOR_CUT";
  const isBet = game.state === "WAITING_FOR_BET";

  const max = isCut ? 51 : isBet ? game.balance : undefined;

  const showCards = game.state !== "WAITING_FOR_CUT" && game.state !== "WAITING_FOR_BET";

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ position: "relative", margin: 20 }}>
        <div style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", fontSize: 36 }}>{game.state}</div>
        <div style={{ position: "absolute", right: 20 }}>Balance: {game.balance}</div>
      </div>

      <div style={{ textAlign: "center", marginTop: 36, fontSize: 24 }}>{game.state === "ROUND_END" && <div>Winner: {game.winner}</div>}</div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
        {showCards && (
          <>
            <div>Player</div>
            <div style={{ display: "flex", gap: 8, margin: "16px 0" }}>
              {(game.player_hand ?? []).map((c: any, i: number) => (
                <div key={i} style={{ border: "1px solid white", padding: "8px 16px" }}>
                  {c.rank} {c.suit}
                </div>
              ))}
            </div>
            <div>{game.player_score}</div>

            <div style={{ marginTop: 16 }}>Dealer</div>
            <div style={{ display: "flex", gap: 8, margin: "16px 0" }}>
              {(game.dealer_hand_visible ?? []).map((c: any, i: number) => (
                <div key={i} style={borderStyle}>
                  {c.rank} {c.suit}
                </div>
              ))}
            </div>

            {game.dealer_score !== null && <div>{game.dealer_score}</div>}
          </>
        )}

        {(isCut || isBet) && (
          <div style={borderStyle}>
            <input type="number" min={1} max={max} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
        )}

        <div style={{ marginTop: 16 }}>
          {isCut && (
            <button style={borderStyle} onClick={() => call("cut")} disabled={loading}>
              Cut
            </button>
          )}

          {isBet && (
            <button style={borderStyle} onClick={() => call("bet")} disabled={loading}>
              Bet
            </button>
          )}

          {game.state === "WAITING_FOR_DECISION" && (
            <div style={{ display: "flex", gap: 8 }}>
              <button style={borderStyle} onClick={() => call("draw")} disabled={loading}>
                Draw
              </button>
              <button style={borderStyle} onClick={() => call("stay")} disabled={loading}>
                Stay
              </button>
            </div>
          )}

          {game.state === "ROUND_END" && (
            <button style={borderStyle} onClick={() => call("next_round")} disabled={loading}>
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const borderStyle: React.CSSProperties = {
  border: "1px solid white",
  padding: "8px 16px",
};
