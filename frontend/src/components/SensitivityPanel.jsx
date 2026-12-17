import { runSensitivity } from "../lib/analysis";

function SensitivityPanel({ options, criteria, weights, scores }) {
  const findings = runSensitivity(options, criteria, weights, scores);

  if (findings.length === 0) {
    return (
      <p className="muted">
        No single-criterion change within 0–100% flips the winner. The
        current top option is stable.
      </p>
    );
  }

  return (
    <ul className="insight-list">
      {findings.map((finding, index) => (
        <li key={index}>
          If <strong>{finding.criterionName}</strong> weight{" "}
          {finding.direction === "increase" ? "rises" : "falls"} to{" "}
          <strong>{finding.threshold}%</strong>,{" "}
          <strong>{finding.newLeaderName}</strong> becomes the top option.
        </li>
      ))}
    </ul>
  );
}

export default SensitivityPanel;