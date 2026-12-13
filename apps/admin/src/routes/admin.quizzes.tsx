import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Check,
  FileQuestion,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { PageSkeleton } from "@/components/ui/page-skeleton";

export const Route = createFileRoute("/admin/quizzes")({
  component: AdminQuizzes,
});

interface Course {
  id: string;
  title: string;
}

interface CourseModule {
  id: string;
  title: string;
  position: number;
}

interface Lesson {
  id: string;
  title: string;
  position: number;
}

interface Quiz {
  id: string;
  title: string;
  objectives: string;
  lesson_id: string;
  xp_value: number;
  duration_minutes: number;
}

interface QuizQuestion {
  id: string;
  question: string;
  question_no: number;
  answers: string[];
  correct_answer: string | null;
}

interface QuizForm {
  title: string;
  objectives: string;
  xp_value: string;
  duration_minutes: string;
}

interface QuestionForm {
  question: string;
  question_no: string;
  answers: string[];
  correct_answer: string;
}

const EMPTY_QUIZ_FORM: QuizForm = {
  title: "",
  objectives: "",
  xp_value: "10",
  duration_minutes: "10",
};
const EMPTY_QUESTION_FORM: QuestionForm = {
  question: "",
  question_no: "1",
  answers: ["", "", "", ""],
  correct_answer: "",
};

function getResults<T>(response: { results?: T[] } | T[]): T[] {
  return Array.isArray(response) ? response : (response.results ?? []);
}

async function getCourses() {
  const response = await apiRequest<{ results?: Course[] } | Course[]>("/courses/");
  return getResults(response);
}

async function getCourseLessons(courseId: string): Promise<Lesson[]> {
  const moduleResponse = await apiRequest<{ results?: CourseModule[] } | CourseModule[]>(
    `/courses/${courseId}/modules/`,
  );
  const modules = getResults(moduleResponse);
  const lessonsByModule = await Promise.all(
    modules.map(async (module) => {
      const response = await apiRequest<{ results?: Lesson[] } | Lesson[]>(
        `/modules/${module.id}/lessons/`,
      );
      return getResults(response);
    }),
  );
  return lessonsByModule.flat().sort((a, b) => a.position - b.position);
}

function normalizeQuiz(quiz: Quiz & { objectives: unknown }): Quiz {
  const objectives = Array.isArray(quiz.objectives)
    ? quiz.objectives.join("\n")
    : String(quiz.objectives ?? "");
  return {
    ...quiz,
    title: String(quiz.title || objectives || "Course quiz"),
    objectives,
    xp_value: Number(quiz.xp_value ?? 0),
    duration_minutes: Number(quiz.duration_minutes ?? 10),
  };
}

async function getQuizzes(lessonId: string) {
  const response = await apiRequest<{ results?: Quiz[] } | Quiz[]>(`/lessons/${lessonId}/quizzes/`);
  return getResults(response).map(normalizeQuiz);
}

async function getQuestions(quizId: string) {
  const response = await apiRequest<{ results?: QuizQuestion[] } | QuizQuestion[]>(
    `/quizzes/${quizId}/questions/`,
  );
  return getResults(response);
}

function AdminQuizzes() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [quizForm, setQuizForm] = useState<QuizForm>(EMPTY_QUIZ_FORM);
  const [questionForm, setQuestionForm] = useState<QuestionForm>(EMPTY_QUESTION_FORM);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<QuizQuestion | null>(null);
  const [quizEditorOpen, setQuizEditorOpen] = useState(false);
  const [questionEditorOpen, setQuestionEditorOpen] = useState(false);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingContent, setLoadingContent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    setLoadingCourses(true);
    setError(null);
    try {
      const results = await getCourses();
      setCourses(results);
      setSelectedCourseId((current) =>
        results.some((course) => course.id === current) ? current : (results[0]?.id ?? ""),
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load courses.");
    } finally {
      setLoadingCourses(false);
    }
  }, []);

  const loadLessons = useCallback(async (courseId: string) => {
    setLoadingContent(true);
    setError(null);
    try {
      const results = await getCourseLessons(courseId);
      setLessons(results);
      setSelectedLessonId((current) =>
        results.some((lesson) => lesson.id === current) ? current : (results[0]?.id ?? ""),
      );
      setQuizzes([]);
      setSelectedQuiz(null);
      setQuestions([]);
    } catch (loadError) {
      setLessons([]);
      setSelectedLessonId("");
      setError(loadError instanceof Error ? loadError.message : "Could not load course lessons.");
    } finally {
      setLoadingContent(false);
    }
  }, []);

  const loadQuizzes = useCallback(async (lessonId: string) => {
    if (!lessonId) {
      setQuizzes([]);
      setSelectedQuiz(null);
      setQuestions([]);
      return;
    }
    setLoadingContent(true);
    setError(null);
    try {
      setQuizzes(await getQuizzes(lessonId));
      setSelectedQuiz(null);
      setQuestions([]);
    } catch (loadError) {
      setQuizzes([]);
      setSelectedQuiz(null);
      setQuestions([]);
      setError(loadError instanceof Error ? loadError.message : "Could not load quizzes.");
    } finally {
      setLoadingContent(false);
    }
  }, []);

  useEffect(() => {
    void loadCourses();
  }, [loadCourses]);

  useEffect(() => {
    if (selectedCourseId) void loadLessons(selectedCourseId);
    else {
      setLessons([]);
      setSelectedLessonId("");
      setQuizzes([]);
      setSelectedQuiz(null);
    }
  }, [selectedCourseId, loadLessons]);

  useEffect(() => {
    void loadQuizzes(selectedLessonId);
  }, [selectedLessonId, loadQuizzes]);

  const openNewQuiz = () => {
    setEditingQuiz(null);
    setQuizForm(EMPTY_QUIZ_FORM);
    setQuizEditorOpen(true);
    setNotice(null);
  };

  const openEditQuiz = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setQuizForm({
      title: quiz.title,
      objectives: quiz.objectives,
      xp_value: String(quiz.xp_value),
      duration_minutes: String(quiz.duration_minutes),
    });
    setQuizEditorOpen(true);
    setNotice(null);
  };

  const saveQuiz = async () => {
    if (!selectedLessonId || !quizForm.title.trim() || !quizForm.objectives.trim()) {
      setError("Select a lesson and enter a quiz title and objectives.");
      return;
    }
    const xpValue = Number(quizForm.xp_value);
    if (!Number.isInteger(xpValue) || xpValue < 0) {
      setError("Quiz XP must be a non-negative whole number.");
      return;
    }
    const durationMinutes = Number(quizForm.duration_minutes);
    if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 240) {
      setError("Quiz duration must be between 1 and 240 minutes.");
      return;
    }
    const payload = {
      title: quizForm.title.trim(),
      objectives: quizForm.objectives.trim(),
      xp_value: xpValue,
      duration_minutes: durationMinutes,
    };
    setSaving(true);
    setError(null);
    try {
      if (editingQuiz) {
        await apiRequest(`/quizzes/${editingQuiz.id}/`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setNotice("Quiz updated.");
      } else {
        await apiRequest(`/lessons/${selectedLessonId}/quizzes/`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setNotice("Quiz created.");
      }
      setQuizEditorOpen(false);
      setQuizzes(await getQuizzes(selectedLessonId));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save quiz.");
    } finally {
      setSaving(false);
    }
  };

  const deleteQuiz = async (quiz: Quiz) => {
    if (!window.confirm("Delete this quiz and its questions?")) return;
    setError(null);
    try {
      await apiRequest(`/quizzes/${quiz.id}/`, { method: "DELETE" });
      setQuizzes(await getQuizzes(selectedLessonId));
      setSelectedQuiz(null);
      setQuestions([]);
      setNotice("Quiz deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete quiz.");
    }
  };

  const openQuizQuestions = async (quiz: Quiz) => {
    setSelectedQuiz(quiz);
    setQuestionEditorOpen(false);
    setLoadingContent(true);
    setError(null);
    try {
      setQuestions(await getQuestions(quiz.id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load quiz questions.");
    } finally {
      setLoadingContent(false);
    }
  };

  const openNewQuestion = () => {
    setEditingQuestion(null);
    setQuestionForm({ ...EMPTY_QUESTION_FORM, question_no: String(questions.length + 1) });
    setQuestionEditorOpen(true);
    setNotice(null);
  };

  const openEditQuestion = (question: QuizQuestion) => {
    setEditingQuestion(question);
    const answers = question.answers ?? [];
    setQuestionForm({
      question: question.question,
      question_no: String(question.question_no),
      answers: [...answers, "", "", "", ""].slice(0, 4),
      correct_answer: question.correct_answer ?? "",
    });
    setQuestionEditorOpen(true);
    setNotice(null);
  };

  const saveQuestion = async () => {
    if (!selectedQuiz || !questionForm.question.trim()) {
      setError("Enter the question text.");
      return;
    }
    const questionNo = Number(questionForm.question_no);
    const answers = questionForm.answers.map((answer) => answer.trim()).filter(Boolean);
    if (!Number.isInteger(questionNo) || questionNo < 1) {
      setError("Question number must be a positive whole number.");
      return;
    }
    if (
      answers.length < 2 ||
      new Set(answers).size !== answers.length ||
      !answers.includes(questionForm.correct_answer)
    ) {
      setError("Enter at least two unique answers and choose the correct answer.");
      return;
    }

    setSaving(true);
    setError(null);
    let questionId = editingQuestion?.id;
    let questionSaved = false;
    let optionsSaved = false;
    try {
      if (editingQuestion) {
        await apiRequest(`/questions/${editingQuestion.id}/`, {
          method: "PATCH",
          body: JSON.stringify({ question: questionForm.question.trim(), question_no: questionNo }),
        });
        questionSaved = true;
      } else {
        const response = await apiRequest<{ question: QuizQuestion }>(
          `/quizzes/${selectedQuiz.id}/questions/`,
          {
            method: "POST",
            body: JSON.stringify({
              question: questionForm.question.trim(),
              question_no: questionNo,
            }),
          },
        );
        questionId = response.question?.id;
        questionSaved = true;
      }
      if (!questionId) throw new Error("The API did not return the saved question.");
      await apiRequest(`/questions/${questionId}/options/`, {
        method: "PUT",
        body: JSON.stringify({ answers, correct_answer: questionForm.correct_answer }),
      });
      optionsSaved = true;
      setQuestionEditorOpen(false);
      setEditingQuestion(null);
      setQuestions(await getQuestions(selectedQuiz.id));
      setNotice(editingQuestion ? "Question updated." : "Question created.");
    } catch (saveError) {
      let message = saveError instanceof Error ? saveError.message : "Could not save question.";
      if (questionSaved && !optionsSaved) {
        message = `Question was saved, but its answer options could not be saved: ${message}`;
        try {
          setQuestions(await getQuestions(selectedQuiz.id));
        } catch (refreshError) {
          const refreshMessage =
            refreshError instanceof Error ? refreshError.message : "Could not reload questions.";
          message += ` The question list could not be refreshed: ${refreshMessage}`;
        }
      } else if (questionSaved && optionsSaved) {
        message = `Question was saved, but the question list could not be refreshed: ${message}`;
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = async (question: QuizQuestion) => {
    if (!window.confirm("Delete this question?")) return;
    setError(null);
    try {
      await apiRequest(`/questions/${question.id}/`, { method: "DELETE" });
      setQuestions(await getQuestions(selectedQuiz!.id));
      setNotice("Question deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete question.");
    }
  };

  const updateAnswer = (index: number, value: string) => {
    setQuestionForm((current) => ({
      ...current,
      answers: current.answers.map((answer, answerIndex) =>
        answerIndex === index ? value : answer,
      ),
    }));
  };

  const fieldClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white";
  const selectedCourse = courses.find((course) => course.id === selectedCourseId);
  const selectedLesson = lessons.find((lesson) => lesson.id === selectedLessonId);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3 pb-20 sm:px-4 md:px-6 lg:px-8">
      <header className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Quizzes</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Create lesson quizzes, questions, and answer keys.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewQuiz}
          disabled={!selectedLessonId || loadingContent}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> Add quiz
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => (selectedCourseId ? loadLessons(selectedCourseId) : loadCourses())}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-red-300 px-3 py-1.5 font-medium hover:bg-red-100 dark:border-red-700 dark:hover:bg-red-900/40"
          >
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300"
        >
          {notice}
        </p>
      )}

      <section className="grid gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-2">
        <label className="text-sm font-semibold text-gray-800 dark:text-gray-200">
          Course
          {loadingCourses ? (
            <PageSkeleton variant="rows" rows={1} columns={4} />
          ) : courses.length === 0 ? (
            <span className="mt-2 block font-normal text-gray-500">
              No published courses are available from the API.
            </span>
          ) : (
            <select
              value={selectedCourseId}
              onChange={(event) => setSelectedCourseId(event.target.value)}
              className={`${fieldClass} mt-2 font-normal`}
            >
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          )}
        </label>
        <label className="text-sm font-semibold text-gray-800 dark:text-gray-200">
          Lesson
          <select
            value={selectedLessonId}
            onChange={(event) => setSelectedLessonId(event.target.value)}
            disabled={!lessons.length || loadingContent}
            className={`${fieldClass} mt-2 font-normal disabled:opacity-50`}
          >
            {!lessons.length && <option value="">No lessons available</option>}
            {lessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.position}. {lesson.title}
              </option>
            ))}
          </select>
        </label>
        {selectedCourse && selectedLesson && (
          <p className="text-xs text-gray-500 dark:text-gray-400 sm:col-span-2">
            {selectedCourse.title} · {selectedLesson.title}
          </p>
        )}
      </section>

      {quizEditorOpen && (
        <section className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900 dark:bg-blue-900/10">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {editingQuiz ? "Edit quiz" : "New quiz"}
            </h2>
            <button
              type="button"
              onClick={() => setQuizEditorOpen(false)}
              aria-label="Close quiz editor"
              className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Quiz title
            <input
              value={quizForm.title}
              onChange={(event) =>
                setQuizForm((current) => ({ ...current, title: event.target.value }))
              }
              className={`${fieldClass} mt-1`}
              maxLength={200}
              required
            />
          </label>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Objectives
            <textarea
              value={quizForm.objectives}
              onChange={(event) =>
                setQuizForm((current) => ({ ...current, objectives: event.target.value }))
              }
              rows={3}
              className={`${fieldClass} mt-1`}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Time limit (minutes)
              <input
                type="number"
                min="1"
                max="240"
                step="1"
                value={quizForm.duration_minutes}
                onChange={(event) =>
                  setQuizForm((current) => ({
                    ...current,
                    duration_minutes: event.target.value,
                  }))
                }
                className={`${fieldClass} mt-1`}
                required
              />
            </label>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              XP value
              <input
                type="number"
                min="0"
                step="1"
                value={quizForm.xp_value}
                onChange={(event) =>
                  setQuizForm((current) => ({ ...current, xp_value: event.target.value }))
                }
                className={`${fieldClass} mt-1`}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuizEditorOpen(false)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveQuiz}
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save quiz"}
            </button>
          </div>
        </section>
      )}

      {questionEditorOpen && selectedQuiz && (
        <section className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900 dark:bg-blue-900/10">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {editingQuestion ? "Edit question" : "New question"}
            </h2>
            <button
              type="button"
              onClick={() => setQuestionEditorOpen(false)}
              aria-label="Close question editor"
              className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Question
            <textarea
              value={questionForm.question}
              onChange={(event) =>
                setQuestionForm((current) => ({ ...current, question: event.target.value }))
              }
              rows={2}
              className={`${fieldClass} mt-1`}
            />
          </label>
          <label className="block max-w-xs text-sm font-medium text-gray-700 dark:text-gray-300">
            Question number
            <input
              type="number"
              min="1"
              step="1"
              value={questionForm.question_no}
              onChange={(event) =>
                setQuestionForm((current) => ({ ...current, question_no: event.target.value }))
              }
              className={`${fieldClass} mt-1`}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {questionForm.answers.map((answer, index) => (
              <label key={index} className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Answer {index + 1}
                <input
                  value={answer}
                  onChange={(event) => updateAnswer(index, event.target.value)}
                  className={`${fieldClass} mt-1`}
                />
              </label>
            ))}
          </div>
          <label className="block max-w-md text-sm font-medium text-gray-700 dark:text-gray-300">
            Correct answer
            <select
              value={questionForm.correct_answer}
              onChange={(event) =>
                setQuestionForm((current) => ({ ...current, correct_answer: event.target.value }))
              }
              className={`${fieldClass} mt-1`}
            >
              <option value="">Select an answer</option>
              {questionForm.answers
                .filter((answer) => answer.trim())
                .map((answer) => (
                  <option key={answer} value={answer}>
                    {answer}
                  </option>
                ))}
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuestionEditorOpen(false)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveQuestion}
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save question"}
            </button>
          </div>
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Quizzes ({quizzes.length})
            </h2>
            <button
              type="button"
              onClick={() => void loadQuizzes(selectedLessonId)}
              disabled={!selectedLessonId || loadingContent}
              aria-label="Refresh quizzes"
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50 dark:hover:bg-gray-700"
            >
              <RefreshCw className={`h-4 w-4 ${loadingContent ? "animate-spin" : ""}`} />
            </button>
          </div>
          {loadingContent ? (
            <PageSkeleton variant="rows" rows={4} columns={4} />
          ) : !lessons.length ? (
            <p className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              Create course modules and lessons before adding quizzes.
            </p>
          ) : !quizzes.length ? (
            <p className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              No quizzes for this lesson yet.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {quizzes.map((quiz) => (
                <li
                  key={quiz.id}
                  className={`flex items-center gap-2 px-4 py-3 ${selectedQuiz?.id === quiz.id ? "bg-blue-50 dark:bg-blue-900/20" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => void openQuizQuestions(quiz)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="block truncate text-sm font-medium text-gray-900 dark:text-white">
                      {quiz.title || "Quiz"}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {quiz.duration_minutes} min · {quiz.xp_value} XP
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditQuiz(quiz)}
                    aria-label="Edit quiz"
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteQuiz(quiz)}
                    aria-label="Delete quiz"
                    className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Questions ({questions.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={openNewQuestion}
              disabled={!selectedQuiz || loadingContent}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          {!selectedQuiz ? (
            <p className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              Select a quiz to manage its questions.
            </p>
          ) : loadingContent ? (
            <PageSkeleton variant="rows" rows={4} columns={3} />
          ) : !questions.length ? (
            <p className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              No questions in this quiz yet.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {questions.map((question) => (
                <li key={question.id} className="flex items-start gap-3 px-4 py-4">
                  <FileQuestion className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {question.question_no}. {question.question}
                    </p>
                    {question.answers?.length ? (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {question.answers.join(" · ")}
                      </p>
                    ) : null}
                    {question.correct_answer && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-green-700 dark:text-green-400">
                        <Check className="h-3 w-3" />
                        {question.correct_answer}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditQuestion(question)}
                    aria-label="Edit question"
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-700"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteQuestion(question)}
                    aria-label="Delete question"
                    className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
