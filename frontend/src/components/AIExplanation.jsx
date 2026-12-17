import { useState } from "react";
import { scoreKey } from "../lib/analysis";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(
  /\/+$/,
  "",
);

function AIExplanation({
  decision,
  options,
  criteria,
  weights,
  scores,
  rankedResults,
}) {
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleExplain = async () => {
    setLoading(true);
    setError("");

    const payload = {
      title: decision.title,
      description: decision.description || "",
      options: options.map((option) => option.name),
      criteria: criteria.map((criterion) => ({
        name: criterion.name,
        weight: Number(weights[criterion.id]) || 0,
      })),
      scores: options.flatMap((option) =>
        criteria.map((criterion) => ({
          option: option.name,
          criterion: criterion.name,
          score: Number(scores[scoreKey(option.id, criterion.id)]) || 0,
        })),
      ),
      results: rankedResults.map((result) => ({
        option: result.option.name,
        score: Number(result.total.toFixed(2)),
      })),
    };

    try {
      const response = await fetch(`${API_URL}/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Could not generate an explanation.");
      }

      setExplanation(data.explanation || "");
    } catch (err) {
      setError(err.message || "Could not reach the explanation service.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-panel">
      {error && <p className="form-error">{error}</p>}

      {explanation && (
        <div className="ai-output">
          {explanation.split(/\n+/).map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      )}

      <button
        type="button"
        className="btn-primary"
        onClick={handleExplain}
        disabled={loading}
      >
        {loading
          ? "Thinking..."
          : explanation
            ? "Regenerate"
            : "Explain this result"}
      </button>
    </div>
  );
}

export default AIExplanation;