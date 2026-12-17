import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { computeResults } from "../lib/analysis";

function ScenarioPanel({
  decisionId,
  criteria,
  options,
  scores,
  weights,
  baseWinnerName,
  onHistory,
}) {
  const [scenarios, setScenarios] = useState([]);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadScenarios = async () => {
    const { data: scenarioRows, error } = await supabase
      .from("scenarios")
      .select("*")
      .eq("decision_id", decisionId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      return;
    }

    if (scenarioRows.length === 0) {
      setScenarios([]);
      return;
    }

    const { data: weightRows, error: weightsError } = await supabase
      .from("scenario_weights")
      .select("*")
      .in(
        "scenario_id",
        scenarioRows.map((scenario) => scenario.id),
      );

    if (weightsError) {
      console.error(weightsError);
      return;
    }

    setScenarios(
      scenarioRows.map((scenario) => ({
        ...scenario,
        weightPercents: Object.fromEntries(
          weightRows
            .filter((row) => row.scenario_id === scenario.id)
            .map((row) => [
              row.criterion_id,
              Math.round(row.weight * 10000) / 100,
            ]),
        ),
      })),
    );
  };

  useEffect(() => {
    loadScenarios();
  }, [decisionId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    setSaving(true);
    setMessage("");

    const { data: scenario, error } = await supabase
      .from("scenarios")
      .insert({
        decision_id: decisionId,
        user_id: user.id,
        name: name.trim(),
      })
      .select()
      .single();

    if (error) {
      console.error(error);
      setSaving(false);
      setMessage("Could not save scenario. Please try again.");
      return;
    }

    const weightRows = criteria.map((criterion) => ({
      scenario_id: scenario.id,
      criterion_id: criterion.id,
      user_id: user.id,
      weight: (Number(weights[criterion.id]) || 0) / 100,
    }));

    const { error: weightsError } = await supabase
      .from("scenario_weights")
      .insert(weightRows);

    setSaving(false);

    if (weightsError) {
      console.error(weightsError);
      await supabase.from("scenarios").delete().eq("id", scenario.id);
      setMessage("Could not save scenario weights. Please try again.");
      return;
    }

    const { error: historyError } = await supabase
      .from("decision_history")
      .insert({
        decision_id: decisionId,
        user_id: user.id,
        action: "Scenario created",
        new_value: {
          name: scenario.name,
          weights: Object.fromEntries(
            criteria.map((criterion) => [
              criterion.name,
              Number(weights[criterion.id]) || 0,
            ]),
          ),
        },
      });

    if (historyError) console.error(historyError);

    setName("");
    setMessage("Scenario saved.");
    await loadScenarios();
    if (onHistory) onHistory();
  };

  const handleDelete = async (scenarioId) => {
    const scenario = scenarios.find((item) => item.id === scenarioId);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("scenarios")
      .delete()
      .eq("id", scenarioId);

    if (error) {
      console.error(error);
      return;
    }

    if (user) {
      const { error: historyError } = await supabase
        .from("decision_history")
        .insert({
          decision_id: decisionId,
          user_id: user.id,
          action: "Scenario deleted",
          old_value: { name: scenario?.name ?? "" },
        });
      if (historyError) console.error(historyError);
    }

    await loadScenarios();
    if (onHistory) onHistory();
  };

  return (
    <>
      {scenarios.length === 0 ? (
        <p>No scenarios yet. Save the current weights to try a what-if.</p>
      ) : (
        <div className="scenario-list">
          {scenarios.map((scenario) => {
            const ranking = computeResults(
              options,
              criteria,
              scenario.weightPercents,
              scores,
            );
            const winner = ranking[0];
            const changed =
              baseWinnerName &&
              winner &&
              winner.option.name !== baseWinnerName;

            return (
              <div className="scenario-card" key={scenario.id}>
                <div className="scenario-head">
                  <h3>{scenario.name}</h3>
                  <button
                    className="danger"
                    onClick={() => handleDelete(scenario.id)}
                  >
                    Delete
                  </button>
                </div>

                <p className="scenario-weights">
                  {criteria
                    .map(
                      (criterion) =>
                        `${criterion.name} ${Math.round((Number(scenario.weightPercents[criterion.id]) || 0) * 100) / 100}%`,
                    )
                    .join(" · ")}
                </p>

                <ol className="scenario-ranking">
                  {ranking.map((result) => (
                    <li key={result.option.id}>
                      {result.option.name} — {result.total.toFixed(2)} / 10
                    </li>
                  ))}
                </ol>

                {winner && (
                  <p className={changed ? "scenario-flip" : "muted"}>
                    {changed
                      ? `Winner changes: ${winner.option.name} (original: ${baseWinnerName})`
                      : `Winner unchanged: ${winner.option.name}`}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form className="inline-form scenario-form" onSubmit={handleCreate}>
        <input
          type="text"
          placeholder="Scenario name (e.g. Battery matters most)"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="submit"
          className="btn-primary"
          disabled={saving || !name.trim()}
        >
          {saving ? "Saving..." : "Save Scenario"}
        </button>
      </form>

      {message && <p className="form-note weight-note">{message}</p>}
    </>
  );
}

export default ScenarioPanel;