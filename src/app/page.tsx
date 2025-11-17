'use client';

import { FormEvent, useMemo, useState } from "react";

type QuizDifficulty = "easy" | "medium" | "hard";

type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  answer: string;
  reference: string;
  explanation: string;
};

type QuizResponse = {
  topic: string;
  difficulty: QuizDifficulty;
  count: number;
  questions: QuizQuestion[];
};

const DIFFICULTY_OPTIONS: Array<{
  value: QuizDifficulty;
  label: string;
  subtitle: string;
}> = [
  { value: "easy", label: "기초", subtitle: "핵심 개념 리마인드" },
  { value: "medium", label: "표준", subtitle: "적절한 균형" },
  { value: "hard", label: "심화", subtitle: "깊이 있는 적용" },
];

const MAX_QUESTIONS = 10;
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

export default function Home() {
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("medium");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [metadata, setMetadata] = useState<
    Pick<QuizResponse, "topic" | "difficulty" | "count"> | null
  >(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => !isLoading, [isLoading]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsSubmitted(false);
    setUserAnswers({});

    try {
      const response = await fetch(`${API_BASE}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, count, difficulty }),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "문제를 불러오는 중 오류가 발생했습니다.");
      }

      const data = (await response.json()) as QuizResponse;
      setQuestions(data.questions);
      setUserAnswers(
        data.questions.reduce<Record<string, string>>((acc, q) => {
          acc[q.id] = "";
          return acc;
        }, {}),
      );
      setMetadata({
        topic: data.topic,
        difficulty: data.difficulty,
        count: data.count,
      });
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "알 수 없는 오류가 발생했습니다.",
      );
      setQuestions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const allAnswered =
    questions.length > 0 &&
    questions.every((q) => userAnswers[q.id] && userAnswers[q.id].length > 0);

  const handleSelectOption = (questionId: string, option: string) => {
    if (isSubmitted) return;
    setUserAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleRevealAnswers = () => {
    if (!allAnswered) return;
    setIsSubmitted(true);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-transparent px-4 py-16 sm:px-8">
      <BackgroundGlow />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-10 lg:flex-row">
        <section className="flex flex-1 flex-col gap-6">
          <header className="space-y-4">
            <p className="text-sm uppercase tracking-[0.4em] text-slate-300">
              Bible Quiz Companion
            </p>
            <h1 className="text-4xl font-semibold leading-tight text-white sm:text-5xl">
              주제 기반 성경 퀴즈를
              <br />
              몇 초 만에 생성하세요.
            </h1>
            <p className="text-base text-slate-300 sm:text-lg">
              원하는 주제와 문제 수, 난이도를 고르면 바로
              질문 세트를 받아보세요. 관련 성경 구절과 간단한 설명도 함께 제공됩니다.
            </p>
          </header>

          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl"
          >
            <div className="space-y-8">
              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-200">
                  주제 선택
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="예: 우정, 믿음, 위로"
                  className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-base text-white placeholder:text-slate-400 focus:border-violet-300 focus:outline-none"
                />
                <p className="text-xs text-slate-400">
                  간단한 키워드(우정/믿음/소망)나 구체적인 고민(상실, 회복 등)을 입력해도
                  좋아요.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm text-slate-200">
                  <span>문제 수</span>
                  <span className="rounded-full border border-violet-300/70 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-50 shadow-sm">
                    {count}문제
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={MAX_QUESTIONS}
                  value={count}
                  onChange={(event) => setCount(Number(event.target.value))}
                  className="w-full accent-violet-400"
                />
                <div className="flex justify-between text-xs uppercase tracking-widest text-slate-500">
                  <span>1</span>
                  <span>{MAX_QUESTIONS}</span>
                </div>
              </div>

              <fieldset className="space-y-3">
                <legend className="text-sm font-medium text-slate-200">
                  난이도
                </legend>
                <div className="grid gap-3 sm:grid-cols-3">
                  {DIFFICULTY_OPTIONS.map((option) => {
                    const isActive = option.value === difficulty;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setDifficulty(option.value)}
                        className={`rounded-2xl border px-4 py-3 text-left transition ${
                          isActive
                            ? "border-violet-300 bg-violet-500/20 text-white shadow-lg shadow-violet-500/30"
                            : "border-white/10 bg-white/5 text-slate-300 hover:border-white/40"
                        }`}
                      >
                        <p className="text-sm font-semibold">{option.label}</p>
                        <p className="text-xs text-slate-300">
                          {option.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {error && (
                <p className="rounded-2xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-100">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full rounded-2xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 px-4 py-3 text-base font-semibold text-white shadow-lg shadow-violet-700/30 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? "문제를 생성하는 중..." : "퀴즈 생성"}
              </button>
            </div>
          </form>
        </section>

        <section className="flex flex-1 flex-col gap-6 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-white">
                생성된 문제 세트
              </h2>
            </div>
            {metadata && (
              <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-right text-xs text-slate-200">
                <p>주제: {metadata.topic}</p>
                <p>
                  난이도:{" "}
                  {DIFFICULTY_OPTIONS.find(
                    (option) => option.value === metadata.difficulty,
                  )?.label ?? metadata.difficulty}
                </p>
                <p>총 {metadata.count}문제</p>
              </div>
            )}
          </div>

          {questions.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              {(() => {
                const answeredCount = Object.values(userAnswers).filter(
                  (v) => v && v.length > 0,
                ).length;
                const total = questions.length;
                const percent =
                  total > 0 ? Math.round((answeredCount / total) * 100) : 0;
                return (
                  <div className="mb-4 space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <p>
                        각 문항의 보기를 선택한 뒤, 아래의{" "}
                        <span className="font-semibold">정답 확인</span> 버튼을
                        눌러 정답과 해설을 확인하세요.
                      </p>
                      <span className="rounded-full bg-black/40 px-3 py-1 text-[11px] font-semibold text-slate-100 ring-1 ring-white/15">
                        {answeredCount} / {total} 문항 응답 완료
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400 transition-all"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })()}
              <div className="space-y-4 overflow-y-auto pr-2">
                {questions.map((question, index) => {
                  const selected = userAnswers[question.id] ?? "";
                  return (
                    <article
                      key={question.id}
                      className="rounded-2xl border border-white/5 bg-black/20 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <span>{question.reference}</span>
                      </div>
                      <p className="text-base font-medium text-white">
                        {question.prompt}
                      </p>
                      <ul className="mt-4 space-y-2">
                        {question.options.map((option) => {
                          const isCorrect = option === question.answer;
                          const isSelected = option === selected;

                          let classes =
                            "rounded-xl border px-3 py-2 text-sm transition cursor-pointer ";

                          if (!isSubmitted) {
                            classes += isSelected
                              ? "border-violet-300 bg-violet-500/20 text-white"
                              : "border-white/10 text-slate-200 hover:border-white/40";
                          } else {
                            if (isCorrect) {
                              classes +=
                                "border-emerald-300/50 bg-emerald-400/10 text-emerald-50";
                            } else if (isSelected && !isCorrect) {
                              classes +=
                                "border-red-300/50 bg-red-400/10 text-red-50";
                            } else {
                              classes +=
                                "border-white/10 text-slate-200 opacity-70";
                            }
                          }

                          return (
                            <li
                              key={option}
                              className={classes}
                              onClick={() =>
                                handleSelectOption(question.id, option)
                              }
                            >
                              {option}
                            </li>
                          );
                        })}
                      </ul>
                      {isSubmitted && (
                        <p className="mt-4 text-sm text-slate-300">
                          해설: {question.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={!allAnswered || isSubmitted}
                onClick={handleRevealAnswers}
                className="mt-4 w-full rounded-2xl bg-slate-900/70 px-4 py-3 text-sm font-semibold text-slate-100 ring-1 ring-white/10 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitted ? "정답이 표시되었습니다" : "정답 확인 및 해설 보기"}
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function BackgroundGlow() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-pink-500/30 blur-[150px]" />
      <div className="absolute bottom-0 left-10 h-96 w-96 rounded-full bg-violet-500/30 blur-[160px]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),_transparent_60%)]" />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-black/20 px-6 py-12 text-center text-slate-300">
      <p className="text-lg font-medium text-white">
        아직 생성된 퀴즈가 없어요.
      </p>
      <p className="mt-2 text-sm text-slate-400">
        왼쪽 패널에서 주제를 입력하고 &ldquo;퀴즈 생성&rdquo; 버튼을 눌러보세요.
      </p>
    </div>
  );
}
