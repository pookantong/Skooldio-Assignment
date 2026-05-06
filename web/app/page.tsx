"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const API = `${process.env.NEXT_PUBLIC_API_URL}/game`;

export default function Page() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const startGame = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initial_balance: 1000 }),
      });

      if (!res.ok) throw new Error("start failed");

      const data = await res.json();

      sessionStorage.setItem(`game-${data.game_id}`, JSON.stringify(data));

      router.push(`/game/${data.game_id}`);
    } catch {
      alert("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 70, marginBottom: 24 }}>Pok Deng</div>

        <button
          onClick={startGame}
          disabled={loading}
          style={{
            marginTop: 12,
            padding: "8px 16px",
            border: "1px solid #000",
            background: "#fff",
            cursor: loading ? "not-allowed" : "pointer",
            color: "#000",
          }}
        >
          {loading ? "Starting..." : "Start Game"}
        </button>
      </div>
    </div>
  );
}
