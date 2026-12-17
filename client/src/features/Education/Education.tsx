import './Education.css';
import educationIcon from '@/shared/assets/icons/education.svg';
import certIcon from '@/shared/assets/icons/certification.svg';
import languageIcon from '@/shared/assets/icons/tech.svg';
import { useI18n } from '@/i18n/I18nContext';

const Education = () => {
  const { content, t } = useI18n();
  const { degree: educationDegree, courses: coursesData } = content.education;
  return (
    <div className="education">
      <div className="education__header">
        <h1 className="education__title">
          {t.education.title} <span className="gradient-text">{t.education.titleAccent}</span>
        </h1>
        <p className="education__subtitle">{t.education.subtitle}</p>
      </div>

      <div className="education__cards">
        <div className="education-card">
          <div className="education-card__icon-box education-card__icon-box--purple">
            <img src={educationIcon} alt={t.education.academicIcon} />
          </div>
          <div className="education-card__content">
            <h3 className="education-card__title">{educationDegree.title}</h3>
            <p className="education-card__subtitle">{educationDegree.institution}</p>
            <p className="education-card__department">{educationDegree.department}</p>
            <div className="education-card__meta">
              <span className="education-card__year">
                {t.education.graduated(educationDegree.graduationYear)}
              </span>
              <span>• {educationDegree.specialization}</span>
            </div>
          </div>
        </div>

        <div className="education-card">
          <div className="education-card__icon-box education-card__icon-box--teal">
            <img src={certIcon} alt={t.education.coursesIcon} />
          </div>
          <div className="education-card__content">
            <h3 className="education-card__title">{t.education.courses}</h3>
            <ul className="education-card__list">
              {coursesData.map((course) => (
                <li key={course.name} className="education-card__list-item">
                  <img className="education-card__list-icon" src={languageIcon} alt="" />
                  <span className="education-card__list-name">{course.name}</span>
                  <span className={`education-card__badge education-card__badge--${course.level}`}>
                    {t.education.levels[course.level]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Education;
