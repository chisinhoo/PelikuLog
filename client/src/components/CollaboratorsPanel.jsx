import { useEffect, useState } from "react";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import Icon from "./Icon";

// The Collaborators part of the list editor: friends who can add titles to the list.
// You can invite people you follow. New lists must be saved first (no listId yet).
export default function CollaboratorsPanel({ listId }) {
  const { user } = useAuth();
  const [collaborators, setCollaborators] = useState([]);
  const [following, setFollowing] = useState([]);
  const [invitee, setInvitee] = useState("");
  const [error, setError] = useState("");

  async function loadCollaborators() {
    const response = await api.get(`/lists/${listId}`);
    setCollaborators(response.data.collaborators);
  }

  useEffect(() => {
    if (!listId || !user) return;

    loadCollaborators().catch(console.error);
    api.get(`/users/${user.username}/follows`, { params: { show: "following" } })
      .then((response) => setFollowing(response.data))
      .catch(console.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listId, user]);

  async function invite() {
    try {
      setError("");
      await api.post(`/lists/${listId}/collaborators`, { username: invitee });
      setInvitee("");
      await loadCollaborators();
    } catch (err) {
      setError(errorMessage(err, "Unable to send the invite."));
    }
  }

  async function remove(username) {
    try {
      setError("");
      await api.delete(`/lists/${listId}/collaborators/${username}`);
      await loadCollaborators();
    } catch (err) {
      setError(errorMessage(err, "Unable to remove this collaborator."));
    }
  }

  // People you follow who aren't invited yet
  const invitable = following.filter(
    (person) => !collaborators.some((c) => c.username === person.username)
  );

  return (
    <div>
      <span className="label">Collaborators</span>

      {!listId ? (
        <p className="text-xs text-muted">Save the list first, then invite friends to add titles.</p>
      ) : (
        <>
          {collaborators.length > 0 && (
            <ul className="mb-3 space-y-2">
              {collaborators.map((person) => (
                <li key={person.username} className="flex items-center gap-3 text-sm">
                  <Avatar name={person.display_name || person.username} src={person.avatar_url} size="h-7 w-7 text-xs" />
                  <span className="flex-1">{person.display_name || person.username}</span>
                  <span className={`text-xs ${person.status === "accepted" ? "text-lavender" : "text-muted"}`}>
                    {person.status === "accepted" ? "Collaborator" : "Invited"}
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(person.username)}
                    aria-label={`Remove ${person.username}`}
                    className="text-muted hover:text-danger"
                  >
                    <Icon name="x" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex gap-2">
            <select
              value={invitee}
              onChange={(e) => setInvitee(e.target.value)}
              aria-label="Invite someone you follow"
              className="input py-1.5"
            >
              <option value="">
                {invitable.length ? "Invite someone you follow" : "Follow people to invite them"}
              </option>
              {invitable.map((person) => (
                <option key={person.username} value={person.username}>
                  {person.display_name || person.username} (@{person.username})
                </option>
              ))}
            </select>
            <button type="button" onClick={invite} disabled={!invitee} className="btn-secondary shrink-0">
              Invite
            </button>
          </div>
        </>
      )}

      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
