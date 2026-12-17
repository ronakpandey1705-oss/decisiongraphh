import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { computeResults, scoreKey } from "../lib/analysis";
import BarChart from "../components/BarChart";
import RadarChart from "../components/RadarChart";
import ScenarioPanel from "../components/ScenarioPanel";
import SensitivityPanel from "../components/SensitivityPanel";
import AIExplanation from "../components/AIExplanation";
import HistoryPanel from "../components/HistoryPanel";

function DecisionDetail() {
  const { id } = useParams();
  const [decision, setDecision] = useState(null);
  const [options, setOptions] = useState([]);
  const [criteria, setCriteria] = useState([]);
  const [weights, setWeights] = useState({});
  const [scores, setScores] = useState({});
  const [newOption, setNewOption] = useState("");
  const [newCriterion, setNewCriterion] = useState("");
  const [savingWeights, setSavingWeights] = useState(false);
  const [savingScores, setSavingScores] = useState(false);
  const [weightMessage, setWeightMessage] = useState("");
  const [scoreMessage, setScoreMessage] = useState("");
  const [historyKey, setHistoryKey] = useState(0);

  const totalWeight = criteria.reduce(
    (sum, criterion) => sum + (Number(weights[criterion.id]) || 0),
    0,
  );
  const roundedTotal = Math.round(totalWeight * 100) / 100;
  const weightsValid = criteria.length > 0 && roundedTotal === 100;

  const isScoreValid = (raw) =>
    raw !== "" &&
    raw !== undefined &&
    Number.isFinite(Number(raw)) &&
    Number(raw) >= 0 &&
    Number(raw) <= 10;

  const allScored =
    options.length > 0 &&
    criteria.length > 0 &&
    options.every((option) =>
      criteria.every((criterion) =>
        isScoreValid(scores[scoreKey(option.id, criterion.id)]),
      ),
    );

  const rankedResults = computeResults(options, criteria, weights, scores);
  const showResults = weightsValid && allScored;

  const bumpHistory = () => setHistoryKey((key) => key + 1);

  const logEvent = async (userId, action, oldValue = null, newValue = null) => {
    const { error } = await supabase.from("decision_history").insert({
      decision_id: id,
      user_id: userId,
      action,
      old_value: oldValue,
      new_value: newValue,
    });

    if (error) console.error(error);
    bumpHistory();
  };

  const loadOptions = async () => {
    const { data, error } = await supabase
      .from("options")
      .select("*")
      .eq("decision_id", id)
      .order("created_at", { ascending: true });

    if (error) {
      console.error(error);
      return [];
    }

    setOptions(data);
    return data;
  };

  const loadCriteria = async () => {
    const { data, error } = await supabase
      .from("criteria")
      .select("*")
      .eq("decision_id", id)
      .order("created_at", { ascending: true });

    if (error) {
      console.error(error);
      return;
    }

    setCriteria(data);
    setWeights(
      Object.fromEntries(
        data.map((criterion) => [
          criterion.id,
          Math.round(criterion.weight * 10000) / 100,
        ]),
      ),
    );
  };

  const loadScores = async (optionList) => {
    if (optionList.length === 0) {
      setScores({});
      return;
    }

    const { data, error } = await supabase
      .from("scores")
      .select("*")
      .in(
        "option_id",
        optionList.map((option) => option.id),
      );

    if (error) {
      console.error(error);
      return;
    }

    setScores(
      Object.fromEntries(
        data.map((entry) => [
          scoreKey(entry.option_id, entry.criterion_id),
          String(entry.score),
        ]),
      ),
    );
  };

  useEffect(() => {
    const loadAll = async () => {
      const { data, error } = await supabase
        .from("decisions")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        console.error(error);
        return;
      }
      setDecision(data);

      const optionList = await loadOptions();
      await loadCriteria();
      await loadScores(optionList || []);
    };

    loadAll();
  }, [id]);

  const handleAddOption = async (e) => {
    e.preventDefault();

    if (!newOption.trim()) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const name = newOption.trim();

    const { error } = await supabase.from("options").insert({
      decision_id: id,
      user_id: user.id,
      name,
    });

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    await logEvent(user.id, "Option added", null, { name });
    setNewOption("");
    await loadOptions();
  };

  const handleDeleteOption = async (optionId) => {
    const option = options.find((item) => item.id === optionId);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("options")
      .delete()
      .eq("id", optionId);

    if (error) {
      console.error(error);
      return;
    }

    if (user) {
      await logEvent(
        user.id,
        "Option deleted",
        { name: option?.name ?? "" },
        null,
      );
    }

    await loadOptions();
  };

  const handleAddCriterion = async (e) => {
    e.preventDefault();

    if (!newCriterion.trim()) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const name = newCriterion.trim();

    const { error } = await supabase.from("criteria").insert({
      decision_id: id,
      user_id: user.id,
      name,
      weight: 0,
    });

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    await logEvent(user.id, "Criterion added", null, { name });
    setNewCriterion("");
    setWeightMessage("");
    await loadCriteria();
  };

  const handleDeleteCriterion = async (criterionId) => {
    const criterion = criteria.find((item) => item.id === criterionId);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("criteria")
      .delete()
      .eq("id", criterionId);

    if (error) {
      console.error(error);
      return;
    }

    if (user) {
      await logEvent(
        user.id,
        "Criterion deleted",
        { name: criterion?.name ?? "" },
        null,
      );
    }

    setWeightMessage("");
    await loadCriteria();
  };

  const handleWeightChange = (criterionId, value) => {
    setWeights((prev) => ({ ...prev, [criterionId]: value }));
    setWeightMessage("");
  };

  const handleSaveWeights = async () => {
    if (!weightsValid) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    setSavingWeights(true);
    setWeightMessage("");

    const results = await Promise.all(
      criteria.map((criterion) =>
        supabase
          .from("criteria")
          .update({ weight: (Number(weights[criterion.id]) || 0) / 100 })
          .eq("id", criterion.id),
      ),
    );

    setSavingWeights(false);

    const failed = results.find((result) => result.error);
    if (failed) {
      console.error(failed.error);
      setWeightMessage("Could not save weights. Please try again.");
      return;
    }

    await logEvent(
      user.id,
      "Weights saved",
      null,
      Object.fromEntries(
        criteria.map((criterion) => [
          criterion.name,
          Number(weights[criterion.id]) || 0,
        ]),
      ),
    );
    await loadCriteria();
    setWeightMessage("Weights saved.");
  };

  const handleScoreChange = (optionId, criterionId, value) => {
    setScores((prev) => ({
      ...prev,
      [scoreKey(optionId, criterionId)]: value,
    }));
    setScoreMessage("");
  };

  const handleSaveScores = async () => {
    if (!allScored) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    setSavingScores(true);
    setScoreMessage("");

    const rows = [];
    options.forEach((option) => {
      criteria.forEach((criterion) => {
        rows.push({
          option_id: option.id,
          criterion_id: criterion.id,
          user_id: user.id,
          score: Number(scores[scoreKey(option.id, criterion.id)]),
        });
      });
    });

    const { error } = await supabase
      .from("scores")
      .upsert(rows, { onConflict: "option_id,criterion_id" });

    setSavingScores(false);

    if (error) {
      console.error(error);
      setScoreMessage("Could not save scores. Please try again.");
      return;
    }

    await logEvent(user.id, "Scores saved", null, { count: rows.length });
    setScoreMessage("Scores saved.");
  };

  if (!decision) return <p className="status">Loading...</p>;

  return (
    <div className="page detail">
      <Link className="back-link" to="/dashboard">
        ← Back to Dashboard
      </Link>
      <h1>{decision.title}</h1>
      <p>{decision.description}</p>

      <h2>Options</h2>

      {options.length === 0 ? (
        <p>No options yet.</p>
      ) : (
        <ul className="item-list">
          {options.map((option) => (
            <li key={option.id}>
              {option.name}{" "}
              <button
                className="danger"
                onClick={() => handleDeleteOption(option.id)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="inline-form" onSubmit={handleAddOption}>
        <input
          type="text"
          placeholder="e.g. MacBook Air"
          value={newOption}
          onChange={(e) => setNewOption(e.target.value)}
        />
        <button type="submit">Add Option</button>
      </form>

      <h2>Criteria &amp; Weights</h2>

      {criteria.length === 0 ? (
        <p>No criteria yet.</p>
      ) : (
        <>
          <ul className="item-list">
            {criteria.map((criterion) => (
              <li key={criterion.id}>
                <span>{criterion.name}</span>

                <div className="weight-controls">
                  <input
                    className="weight-input"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={weights[criterion.id] ?? 0}
                    onChange={(e) =>
                      handleWeightChange(criterion.id, e.target.value)
                    }
                    aria-label={`Weight for ${criterion.name}`}
                  />
                  <span className="percent">%</span>
                  <button
                    className="danger"
                    onClick={() => handleDeleteCriterion(criterion.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="weights-bar">
            <span className={weightsValid ? "total-ok" : "total-bad"}>
              Total weight: {roundedTotal}%{" "}
              {weightsValid ? "✓" : "— must equal 100%"}
            </span>

            <button
              type="button"
              className="btn-primary"
              disabled={!weightsValid || savingWeights}
              onClick={handleSaveWeights}
            >
              {savingWeights ? "Saving..." : "Save Weights"}
            </button>
          </div>

          {weightMessage && (
            <p className="form-note weight-note">{weightMessage}</p>
          )}
        </>
      )}

      <form className="inline-form" onSubmit={handleAddCriterion}>
        <input
          type="text"
          placeholder="e.g. Performance"
          value={newCriterion}
          onChange={(e) => setNewCriterion(e.target.value)}
        />
        <button type="submit">Add Criterion</button>
      </form>

      <h2>Scoring</h2>

      {options.length === 0 || criteria.length === 0 ? (
        <p>Add at least one option and one criterion to score them.</p>
      ) : (
        <>
          <div className="table-wrap">
            <table className="score-table">
              <thead>
                <tr>
                  <th>Criterion</th>
                  {options.map((option) => (
                    <th key={option.id}>{option.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {criteria.map((criterion) => (
                  <tr key={criterion.id}>
                    <td>
                      {criterion.name}{" "}
                      <span className="weight-hint">
                        ({Number(weights[criterion.id]) || 0}%)
                      </span>
                    </td>
                    {options.map((option) => (
                      <td key={option.id}>
                        <input
                          className="score-input"
                          type="number"
                          min="0"
                          max="10"
                          step="0.1"
                          value={
                            scores[scoreKey(option.id, criterion.id)] ?? ""
                          }
                          onChange={(e) =>
                            handleScoreChange(
                              option.id,
                              criterion.id,
                              e.target.value,
                            )
                          }
                          aria-label={`${option.name} score for ${criterion.name}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="weights-bar">
            <span className={allScored ? "total-ok" : "total-bad"}>
              {allScored
                ? "All scores entered (0–10)."
                : "Enter a score from 0 to 10 for every cell."}
            </span>

            <button
              type="button"
              className="btn-primary"
              disabled={!allScored || savingScores}
              onClick={handleSaveScores}
            >
              {savingScores ? "Saving..." : "Save Scores"}
            </button>
          </div>

          {scoreMessage && (
            <p className="form-note weight-note">{scoreMessage}</p>
          )}
        </>
      )}

      <h2>Results</h2>

      {showResults ? (
        <>
          <p className="winner-line">
            Top option: <strong>{rankedResults[0].option.name}</strong> —{" "}
            {rankedResults[0].total.toFixed(2)} / 10
          </p>

          <div className="charts-grid">
            <div className="chart-card">
              <h3>Final Scores</h3>
              <BarChart
                data={rankedResults.map((result) => ({
                  label: result.option.name,
                  value: result.total,
                }))}
              />
            </div>

            <div className="chart-card">
              <h3>Criteria Profile</h3>
              <RadarChart
                criteria={criteria.map((criterion) => criterion.name)}
                series={options.map((option) => ({
                  name: option.name,
                  values: criteria.map(
                    (criterion) =>
                      Number(scores[scoreKey(option.id, criterion.id)]) || 0,
                  ),
                }))}
              />
            </div>
          </div>

          <div className="table-wrap">
            <table className="score-table results-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Option</th>
                  <th>Weighted Score</th>
                </tr>
              </thead>
              <tbody>
                {rankedResults.map((result, index) => (
                  <tr key={result.option.id}>
                    <td>#{index + 1}</td>
                    <td>{result.option.name}</td>
                    <td>{result.total.toFixed(2)} / 10</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>AI Explanation</h2>
          <AIExplanation
            decision={decision}
            options={options}
            criteria={criteria}
            weights={weights}
            scores={scores}
            rankedResults={rankedResults}
          />

          <h2>Sensitivity</h2>
          <SensitivityPanel
            options={options}
            criteria={criteria}
            weights={weights}
            scores={scores}
          />

          <h2>Scenarios</h2>
          <ScenarioPanel
            decisionId={id}
            criteria={criteria}
            options={options}
            scores={scores}
            weights={weights}
            baseWinnerName={rankedResults[0].option.name}
            onHistory={bumpHistory}
          />
        </>
      ) : (
        <p>
          {criteria.length === 0 || options.length === 0
            ? "Add options and criteria first."
            : !weightsValid
              ? "Weights must add up to 100% to see results."
              : "Enter a score (0–10) for every option and criterion to see results."}
        </p>
      )}

      <h2>History</h2>
      <HistoryPanel decisionId={id} refreshKey={historyKey} />
    </div>
  );
}

export default DecisionDetail;