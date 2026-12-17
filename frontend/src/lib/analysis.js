export const scoreKey = (optionId, criterionId) => `${optionId}:${criterionId}`;

export function computeResults(options, criteria, weightPercents, scores) {
  return options
    .map((option) => {
      const total = criteria.reduce((sum, criterion) => {
        const score = Number(scores[scoreKey(option.id, criterion.id)]) || 0;
        const weight = (Number(weightPercents[criterion.id]) || 0) / 100;
        return sum + score * weight;
      }, 0);
      return { option, total };
    })
    .sort((a, b) => b.total - a.total);
}

function scaleWeights(criteria, weightPercents, targetId, targetPct) {
  const remaining = 100 - targetPct;
  const otherSum = criteria.reduce(
    (sum, criterion) =>
      criterion.id === targetId
        ? sum
        : sum + (Number(weightPercents[criterion.id]) || 0),
    0,
  );

  const result = {};
  criteria.forEach((criterion) => {
    if (criterion.id === targetId) {
      result[criterion.id] = targetPct;
    } else {
      const base = Number(weightPercents[criterion.id]) || 0;
      result[criterion.id] =
        otherSum > 0
          ? (base / otherSum) * remaining
          : remaining / Math.max(criteria.length - 1, 1);
    }
  });
  return result;
}

export function runSensitivity(
  options,
  criteria,
  weightPercents,
  scores,
  step = 1,
) {
  if (options.length < 2 || criteria.length === 0) return [];

  const baseline = computeResults(options, criteria, weightPercents, scores);
  const leaderId = baseline[0].option.id;
  const findings = [];

  criteria.forEach((criterion) => {
    const current = Number(weightPercents[criterion.id]) || 0;

    const leaderAt = (pct) => {
      const scaled = scaleWeights(
        criteria,
        weightPercents,
        criterion.id,
        pct,
      );
      return computeResults(options, criteria, scaled, scores)[0];
    };

    for (let pct = current + step; pct <= 100.0001; pct += step) {
      const top = leaderAt(Math.min(pct, 100));
      if (top.option.id !== leaderId) {
        findings.push({
          criterionId: criterion.id,
          criterionName: criterion.name,
          direction: "increase",
          threshold: Math.round(Math.min(pct, 100) * 10) / 10,
          newLeaderName: top.option.name,
        });
        break;
      }
    }

    for (let pct = current - step; pct >= -0.0001; pct -= step) {
      const top = leaderAt(Math.max(pct, 0));
      if (top.option.id !== leaderId) {
        findings.push({
          criterionId: criterion.id,
          criterionName: criterion.name,
          direction: "decrease",
          threshold: Math.round(Math.max(pct, 0) * 10) / 10,
          newLeaderName: top.option.name,
        });
        break;
      }
    }
  });

  return findings;
}