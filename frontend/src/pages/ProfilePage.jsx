import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatDeltaPercent, formatINR } from "../utils/formatters";

export default function ProfilePage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadWatchlist = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/auth/watchlist");
      setItems(res.data.watchlist || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load watchlist");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWatchlist();
  }, []);

  const handleRemove = async (commodityId, market) => {
    await api.post("/auth/watchlist", { commodityId, market });
    setItems((prev) =>
      prev.filter(
        (x) =>
          !(
            String(x.commodityId) === String(commodityId) &&
            String(x.market || "") === String(market || "")
          )
      )
    );
  };

  return (
    <div className="space-y-6 text-left">
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">{user?.name || "User Profile"}</h1>
          <p className="text-xs text-zinc-400 mt-1">
            {user?.email} · Role: <span className="text-zinc-200 uppercase">{user?.role}</span>
          </p>
        </div>
        <Link to="/" className="text-xs text-zinc-400 hover:text-zinc-200 underline">
          Browse Commodities →
        </Link>
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-white">Saved Watchlist ({items.length})</h2>

        {loading ? (
          <p className="text-sm text-zinc-400">Loading watchlist...</p>
        ) : error ? (
          <p className="text-sm text-rose-400">{error}</p>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-6 text-sm text-zinc-400">
            No commodities saved yet. Open any commodity detail page and click <strong>Watchlist</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((w) => (
              <div
                key={`${w.commodityId}-${w.market}`}
                className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <Link
                    to={`/commodities/${w.commodityId}`}
                    className="text-base font-semibold text-white hover:underline"
                  >
                    {w.name}
                  </Link>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {w.category} · {w.market || "Default Market"} · per {w.unit}
                  </p>
                  <div className="mt-3 flex items-baseline justify-between">
                    <span className="text-lg font-semibold text-white">
                      {formatINR(w.currentPrice)}
                    </span>
                    <span
                      className={`text-xs ${
                        w.deltaPercent > 0
                          ? "text-emerald-400"
                          : w.deltaPercent < 0
                            ? "text-rose-400"
                            : "text-zinc-400"
                      }`}
                    >
                      {formatDeltaPercent(w.deltaPercent)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(w.commodityId, w.market)}
                  className="self-start text-xs px-2.5 py-1 rounded border border-zinc-700 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}