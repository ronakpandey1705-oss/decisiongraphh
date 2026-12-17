import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../lib/supabase";

function CreateDecision() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      navigate("/login");
      return;
    }

    const { data, error } = await supabase
      .from("decisions")
      .insert({
        user_id: user.id,
        title: title.trim(),
        description: description.trim(),
      })
      .select()
      .single();

    if (error) {
      console.error(error);
      setError(error.message);
      return;
    }

    const { error: historyError } = await supabase
      .from("decision_history")
      .insert({
        decision_id: data.id,
        user_id: user.id,
        action: "Decision created",
        new_value: { title: data.title },
      });

    if (historyError) console.error(historyError);

    navigate(`/decision/${data.id}`);
  };

  return (
    <div className="page narrow">
      <Link className="back-link" to="/dashboard">
        ← Back to Dashboard
      </Link>

      <h1>New Decision</h1>
      <p className="page-lead">Define the choice you want to work through.</p>

      <form className="card form-stack" onSubmit={handleCreate}>
        <div>
          <label htmlFor="decision-title">Decision Title</label>

          <input
            id="decision-title"
            type="text"
            placeholder="e.g. Which laptop should I buy?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="decision-description">Description</label>

          <textarea
            id="decision-description"
            rows={4}
            placeholder="Describe the decision..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="form-actions">
          <button type="submit">Create Decision</button>
        </div>
      </form>
    </div>
  );
}

export default CreateDecision;