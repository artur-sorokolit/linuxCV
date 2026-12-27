interface CopyFieldProps {
  id: string;
  value: string;
  rows?: number;
}

export const CopyField = ({ id, value, rows = 1 }: CopyFieldProps) => (
  <div class="copy-field">
    <textarea id={id} rows={rows} readonly>
      {value}
    </textarea>
    <button type="button" class="button" data-copy={id}>
      Copy
    </button>
  </div>
);
