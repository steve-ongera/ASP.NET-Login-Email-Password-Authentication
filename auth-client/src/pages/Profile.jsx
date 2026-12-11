import { useRef, useState } from "react";
import { updateProfile, uploadPicture, deletePicture, imageUrl, errorMessage } from "../api";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB, same as the backend

export default function Profile({ user, onUpdate, onLogout }) {
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phoneNumber || "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileInput = useRef(null);

  const hasChanges =
    email.trim() !== user.email || phone.trim() !== (user.phoneNumber || "");

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  async function handleSave(e) {
    e.preventDefault();
    clearMessages();
    setSaving(true);
    try {
      const updated = await updateProfile({
        email: email.trim(),
        phoneNumber: phone.trim() || null,
      });
      onUpdate(updated);
      setEmail(updated.email);
      setPhone(updated.phoneNumber || "");
      setSuccess("Profile updated.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleFileChange(e) {
    const file = e.target.files[0];
    e.target.value = ""; // allow choosing the same file again later
    if (!file) return;

    clearMessages();
    if (file.size > MAX_FILE_SIZE) {
      setError("Image must be 2 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      onUpdate(await uploadPicture(file));
      setSuccess("Profile picture updated.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function handleRemovePicture() {
    clearMessages();
    setUploading(true);
    try {
      onUpdate(await deletePicture());
      setSuccess("Profile picture removed.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="card">
      {/* Avatar */}
      <div className="avatar-wrap">
        <div className="avatar">
          {user.profilePictureUrl ? (
            <img src={imageUrl(user.profilePictureUrl)} alt="Profile" />
          ) : (
            <i className="bi bi-person"></i>
          )}
          {uploading && (
            <div className="avatar-overlay">
              <i className="bi bi-arrow-repeat spin"></i>
            </div>
          )}
        </div>
        <button
          type="button"
          className="avatar-edit"
          onClick={() => fileInput.current.click()}
          disabled={uploading}
          aria-label="Change profile picture"
        >
          <i className="bi bi-camera"></i>
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          hidden
        />
      </div>

      <h2>My profile</h2>
      <p className="subtitle">{user.email}</p>

      {user.profilePictureUrl && (
        <button
          type="button"
          className="link remove-photo"
          onClick={handleRemovePicture}
          disabled={uploading}
        >
          <i className="bi bi-trash"></i> Remove photo
        </button>
      )}

      {/* Edit form */}
      <form onSubmit={handleSave}>
        <div className="input-group">
          <i className="bi bi-envelope input-icon"></i>
          <input
            type="email"
            placeholder="Email address"
            aria-label="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="input-group">
          <i className="bi bi-telephone input-icon"></i>
          <input
            type="tel"
            placeholder="Phone number (e.g. 0712345678)"
            aria-label="Phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        {error && (
          <p className="message error">
            <i className="bi bi-exclamation-circle"></i> {error}
          </p>
        )}
        {success && (
          <p className="message success">
            <i className="bi bi-check-circle"></i> {success}
          </p>
        )}

        <button type="submit" className="btn-primary" disabled={saving || !hasChanges}>
          {saving ? (
            <>
              <i className="bi bi-hourglass-split"></i> Saving...
            </>
          ) : (
            <>
              <i className="bi bi-check2"></i> Save changes
            </>
          )}
        </button>
      </form>

      <button type="button" className="btn-secondary" onClick={onLogout}>
        <i className="bi bi-box-arrow-right"></i> Log out
      </button>
    </div>
  );
}