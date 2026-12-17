import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function HistoryPanel({ decisionId, refreshKey }) {
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    const loadHistory = async () => {
      const { data, error } = await supabase
        .from("decision_history")
        .select("*")
        .eq("decision_id", decisionId)
        .order("created_at", { ascending: false })
        .limit(30);

      if (error) {
        console.error(error);
        return;
      }
      setEntries(data);
    };

    loadHistory();
  }, [decisionId, refreshKey]);

  if (entries.length === 0) {
    return <p>No activity recorded yet.</p>;
  }

  return (
    <ul className="history-list">
      {entries.map((entry) => (
        <li key={entry.id}>
          <span>{entry.action}</span>
          <time dateTime={entry.created_at}>
            {new Date(entry.created_at).toLocaleString()}
          </time>
        </li>
      ))}
    </ul>
  );
}

export default HistoryPanel;