import { useI18n } from '@/i18n/I18nContext';
import { TerminalPrompt } from './TerminalPrompt';
import './Education.css';

const graduationCap = String.raw`        _______
      /       /\
     /_______/  \
     \  ___  \  /
      \/   \__\/
        |  |
        |__|`;

const palette = [
  '#1d2135',
  '#f87171',
  '#4ade80',
  '#facc15',
  '#a5b4fc',
  '#c084fc',
  '#67e8f9',
  '#e6e8f2',
];

const Education = () => {
  const { content, t } = useI18n();
  const { degree, school, country, usedIn } = content.desktop.education;
  const facts = [
    { label: t.education.degree, values: [degree] },
    { label: t.education.school, values: [school] },
    { label: t.education.country, values: [country] },
    { label: t.education.usedIn, values: usedIn },
  ];

  return (
    <div className="education">
      <p>
        <TerminalPrompt path="~/education" /> neofetch --education
      </p>
      <div className="education__output">
        <pre className="education__cap" aria-hidden="true">
          {graduationCap}
        </pre>
        <div>
          <p className="education__host">artur@education</p>
          <p className="education__rule" aria-hidden="true">
            -----------------
          </p>
          <dl className="education__facts">
            {facts.map(({ label, values }) => (
              <div key={label} className="education__fact">
                <dt className="education__label">{label}:</dt>
                {values.map((value) => (
                  <dd key={value} className="education__value">
                    {value}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
          <div className="education__palette" aria-hidden="true">
            {palette.map((color) => (
              <span key={color} className="education__swatch" style={{ background: color }} />
            ))}
          </div>
        </div>
      </div>
      <p aria-hidden="true">
        <TerminalPrompt path="~/education" /> <span className="education__cursor" />
      </p>
    </div>
  );
};

export default Education;
