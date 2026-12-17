import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

function Dashboard() {
  const [user, setUser] = useState(null);
  const [decisions, setDecisions] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    setUser(user);

    const { data, error } = await supabase
      .from("decisions")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      return;
    }

    setDecisions(data);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  return (
    <div className="page">
      <header className="topbar">
        <span className="brand">DecisionGraph</span>

        <div className="user-meta">
          <span>{user?.email}</span>
          <button onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <div className="section-head">
        <h2>My Decisions</h2>

        <button
          className="btn-primary"
          onClick={() => navigate("/create-decision")}
        >
          + New Decision
        </button>
      </div>

      {decisions.length === 0 ? (
        <div className="empty">
          <p>You haven't created any decisions yet.</p>
          <p>Start one to compare your options with weighted criteria.</p>
        </div>
      ) : (
        <div className="decision-list">
          {decisions.map((decision) => (
            <div className="decision-card" key={decision.id}>
              <div>
                <h3>{decision.title}</h3>
                {decision.description && <p>{decision.description}</p>}
              </div>

              <button onClick={() => navigate(`/decision/${decision.id}`)}>
                Open
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Dashboard;
