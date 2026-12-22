type ContactFieldProps = {
  label: string;
  name: string;
  placeholder: string;
  maxLength: number;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email';
  autoComplete?: string;
  required?: boolean;
};

export const ContactField = ({ label, onChange, type = 'text', ...input }: ContactFieldProps) => (
  <label className="contact__field">
    <span className="contact__label">{label}</span>
    <input
      {...input}
      type={type}
      className="contact__input"
      onChange={(event) => onChange(event.target.value)}
    />
  </label>
);
