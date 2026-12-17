export type CourseLevel = "advanced" | "intermediate";

export interface CourseItem {
  name: string;
  level: CourseLevel;
}

export interface EducationDegree {
  title: string;
  institution: string;
  department: string;
  graduationYear: number;
  specialization: string;
}

export interface Education {
  degree: EducationDegree;
  courses: CourseItem[];
}

export interface EducationFacts {
  graduationYear: number;
  courses: CourseItem[];
}

export const educationFacts: EducationFacts = {
  graduationYear: 2026,
  courses: [
    { name: "Python", level: "advanced" },
    { name: "JavaScript / TypeScript", level: "advanced" },
    { name: "React & Angular", level: "advanced" },
    { name: "Node.js & Express", level: "intermediate" },
  ],
};
