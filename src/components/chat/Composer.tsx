import { useState } from "react";

interface ComposerProps {
  disabled?: boolean;
  onSubmit: (message: string, files: File[]) => Promise<void> | void;
}

export function Composer({ disabled = false, onSubmit }: ComposerProps) {
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  const submit = async () => {
    const trimmed = message.trim();
    if ((!trimmed && files.length === 0) || disabled) {
      return;
    }
    await onSubmit(trimmed || "Please analyze the attached files.", files);
    setMessage("");
    setFiles([]);
  };

  return (
    <div className="composer">
      <div className="composer-actions">
        <label className="file-pick">
          <input
            type="file"
            multiple
            disabled={disabled}
            onChange={(event) => {
              const selected = Array.from(event.target.files || []);
              if (selected.length) {
                setFiles((prev) => [...prev, ...selected]);
              }
              event.currentTarget.value = "";
            }}
          />
          Attach
        </label>
        {files.length > 0 ? (
          <div className="file-list">
            {files.map((file, index) => (
              <button
                key={`${file.name}-${index}`}
                type="button"
                className="file-chip"
                onClick={() => setFiles((prev) => prev.filter((_, i) => i !== index))}
              >
                {file.name} ×
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <textarea
        className="composer-input"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Type your message..."
        rows={3}
        disabled={disabled}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            void submit();
          }
        }}
      />
      <button
        type="button"
        className="composer-send"
        disabled={disabled || (!message.trim() && files.length === 0)}
        onClick={() => void submit()}
      >
        {disabled ? "Sending..." : "Send"}
      </button>
    </div>
  );
}
