import React, { useState } from 'react';
import { Plus, Trash2, GraduationCap, Award } from 'lucide-react';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';
import { clampNumber } from '../../../utils/numberInput';

interface Course {
  id: string;
  name: string;
  credits: number;
  grade: string;
}

const GRADE_POINTS: Record<string, number> = {
  'A+': 4.0,
  'A': 4.0,
  'A-': 3.7,
  'B+': 3.3,
  'B': 3.0,
  'B-': 2.7,
  'C+': 2.3,
  'C': 2.0,
  'C-': 1.7,
  'D+': 1.3,
  'D': 1.0,
  'F': 0.0,
};

export const GpaCalculatorTool: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([
    { id: '1', name: 'Data Structures & Algorithms', credits: 4, grade: 'A' },
    { id: '2', name: 'Computer Architecture', credits: 3, grade: 'A-' },
    { id: '3', name: 'Linear Algebra & Calculus', credits: 4, grade: 'B+' },
    { id: '4', name: 'Technical Writing & Ethics', credits: 2, grade: 'A' },
  ]);

  const [priorCredits, setPriorCredits] = useState<number>(32);
  const [priorGpa, setPriorGpa] = useState<number>(3.65);

  const addCourse = () => {
    const newCourse: Course = {
      id: `c-${Date.now()}`,
      name: `Course ${courses.length + 1}`,
      credits: 3,
      grade: 'A',
    };
    setCourses([...courses, newCourse]);
  };

  const removeCourse = (id: string) => {
    if (courses.length <= 1) return;
    setCourses(courses.filter((c) => c.id !== id));
  };

  const updateCourse = (id: string, field: keyof Course, value: any) => {
    setCourses(
      courses.map((c) => {
        if (c.id === id) {
          return { ...c, [field]: value };
        }
        return c;
      })
    );
  };

  // Calculations
  const currentTotalCredits = courses.reduce((acc, c) => acc + (Number(c.credits) || 0), 0);
  const currentTotalQualityPoints = courses.reduce(
    (acc, c) => acc + (Number(c.credits) || 0) * (GRADE_POINTS[c.grade] ?? 0),
    0
  );
  const semesterGpa = currentTotalCredits > 0 ? currentTotalQualityPoints / currentTotalCredits : 0;

  // Cumulative
  const cumulativeCredits = priorCredits + currentTotalCredits;
  const cumulativePoints = priorCredits * priorGpa + currentTotalQualityPoints;
  const cumulativeGpa = cumulativeCredits > 0 ? cumulativePoints / cumulativeCredits : 0;

  const handleCalculateSave = () => {
    confetti({ particleCount: 40, spread: 60 });
    api.logHistory({
      toolId: 'tool-gpa-calc',
      toolName: 'GPA & CGPA Calculator',
      toolSlug: 'gpa-calculator',
      status: 'completed',
      details: `Calculated Semester GPA: ${semesterGpa.toFixed(2)}, Cumulative CGPA: ${cumulativeGpa.toFixed(2)}`
    });
  };

  return (
    <div id="gpa-calculator-runner" className="space-y-6">
      {/* Stats Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 text-white rounded-2xl p-5 shadow-lg shadow-indigo-500/10">
          <span className="text-xs font-semibold opacity-80 uppercase tracking-wider block">Semester GPA</span>
          <div className="text-3xl sm:text-4xl font-extrabold mt-1">
            {semesterGpa.toFixed(2)}
          </div>
          <p className="text-xs opacity-80 mt-1">{currentTotalCredits} total credits taken</p>
        </div>

        <div className="bg-gradient-to-br from-cyan-600 to-blue-700 text-white rounded-2xl p-5 shadow-lg shadow-cyan-600/10">
          <span className="text-xs font-semibold opacity-80 uppercase tracking-wider block">Cumulative CGPA</span>
          <div className="text-3xl sm:text-4xl font-extrabold mt-1">
            {cumulativeGpa.toFixed(2)}
          </div>
          <p className="text-xs opacity-80 mt-1">{cumulativeCredits} total credits across all terms</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Academic Standing</span>
            <Award className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {cumulativeGpa >= 3.8 ? 'Dean’s Honor List' : cumulativeGpa >= 3.5 ? 'First Class Honors' : cumulativeGpa >= 3.0 ? 'Good Standing' : 'Academic Warning'}
          </div>
          <p className="text-xs text-slate-400">Scale: 4.0 Standard</p>
        </div>
      </div>

      {/* Prior History Inputs */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="prior-credits-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Prior Completed Credits
          </label>
          <input
            id="prior-credits-input"
            type="number"
            min="0"
            max="400"
            value={priorCredits}
            onChange={(e) => setPriorCredits(clampNumber(Number(e.target.value), 0, 400))}
            className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label htmlFor="prior-gpa-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Prior Cumulative GPA
          </label>
          <input
            id="prior-gpa-input"
            type="number"
            step="0.01"
            min="0"
            max="4.0"
            value={priorGpa}
            onChange={(e) => setPriorGpa(clampNumber(Number(e.target.value), 0, 4.0))}
            className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Course List Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Current Semester Courses</h3>
          </div>
          <button
            id="add-course-btn"
            onClick={addCourse}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/80 hover:bg-indigo-100 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Course
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {courses.map((course, idx) => (
            <div key={course.id} className="p-4 flex flex-col sm:flex-row items-center gap-3">
              <span className="text-xs font-mono text-slate-400 w-6 hidden sm:block">
                #{idx + 1}
              </span>
              <input
                id={`course-name-${course.id}`}
                aria-label={`Course ${idx + 1} Name`}
                type="text"
                value={course.name}
                onChange={(e) => updateCourse(course.id, 'name', e.target.value)}
                placeholder="Course title..."
                className="flex-1 w-full px-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="w-24">
                  <select
                    id={`course-credits-${course.id}`}
                    aria-label={`Course ${idx + 1} Credits`}
                    value={course.credits}
                    onChange={(e) => updateCourse(course.id, 'credits', Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {[1, 2, 3, 4, 5, 6].map((c) => (
                      <option key={c} value={c}>{c} Credits</option>
                    ))}
                  </select>
                </div>

                <div className="w-28">
                  <select
                    id={`course-grade-${course.id}`}
                    aria-label={`Course ${idx + 1} Grade`}
                    value={course.grade}
                    onChange={(e) => updateCourse(course.id, 'grade', e.target.value)}
                    className="w-full px-2.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-indigo-600 dark:text-indigo-400"
                  >
                    {Object.keys(GRADE_POINTS).map((g) => (
                      <option key={g} value={g}>{g} ({GRADE_POINTS[g].toFixed(1)})</option>
                    ))}
                  </select>
                </div>

                <button
                  id={`remove-course-${course.id}`}
                  onClick={() => removeCourse(course.id)}
                  disabled={courses.length <= 1}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-30 transition-colors"
                  title="Remove Course"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
          <button
            id="gpa-save-btn"
            onClick={handleCalculateSave}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs"
          >
            Save Calculation & Log History
          </button>
        </div>
      </div>
    </div>
  );
};
