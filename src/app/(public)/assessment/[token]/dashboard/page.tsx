//Path: src/app/(public)/assessment/[token]/dashboard/page.tsx

"use client";

import React, { useState, useEffect } from "react";
import {
  LayoutGrid,
  ClipboardList,
  Image as ImageIcon,
  CheckCircle2,
  ChevronLeft,
  User,
  ShieldCheck,
  Timer as TimerIcon,
  Zap,
  Check,
  LogOut,
  Send,
  Loader2,
  Sparkles,
  AlertCircle,
  Lock,
  Brain,
  FileText,
  ClipboardCheck
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { getMbtiResult } from "@/app/utils/mbtiUtils";
import { calculateDISCResult } from "@/app/utils/discUtils";
import { calculatePAPIResult } from "@/app/utils/papiUtils";
import MBTITestContent from "@/app/components/tests/MBTITest";
import DISCTestContent from "@/app/components/tests/DISCTest";
import PAPITestContent from "@/app/components/tests/PAPITest";
import CFITTestContent from "@/app/components/tests/CFITTest";
import EssayTestContent, { type CandidateEssayQuestion } from "@/app/components/tests/EssayTest";
import PgTestContent from "@/app/components/tests/PgTest";
import type { PgOptionKey, PublicPgQuestion } from "@/app/data/tests/medicalPgData";
import { calculateCFITResult } from "@/app/data/tests/cfitData";
import TestIntroductionView, { TestType } from "@/app/components/tests/TestIntroductionView";

interface EssayBundleConfig {
  readonly bundleId: string;
  readonly namaBundle: string;
  readonly durasiMenit: number;
  readonly questionCount: number;
}

interface PgBundleConfig {
  readonly packageKey: string;
  readonly title: string;
  readonly subtitle: string;
  readonly durasiMenit: number;
  readonly questionCount: number;
}

interface AssessmentDraft {
  activeTest: TestType;
  activeStage: number;
  cfitInitialSubtest: number;
  answers: Record<string, any>;
  essayAnswers: Record<string, string>;
  pgAnswers: Record<string, PgOptionKey>;
  startedAtMs: number;
  totalSeconds: number;
  essayStartedAt: string | null;
  pgStartedAt: string | null;
  updatedAtMs: number;
}

export default function AssessmentDashboard() {
  const params = useParams() as any;
  const router = useRouter();
  const token = params?.token || "ALICE-PREVIEW";
  const [currentTest, setCurrentTest] = useState<TestType | null>(null);
  const [introTest, setIntroTest] = useState<TestType | null>(null);

  const [view, setView] = useState<
    "dashboard" | "intro" | "mbti" | "disc" | "papi" | "cfit" | "essay" | "pg" | "result"
  >("dashboard");
  const [activeStage, setActiveStage] = useState(0);
  const [cfitInitialSubtest, setCfitInitialSubtest] = useState<number>(1);
  const [answers, setAnswers] = useState<any>({});

  const [globalTimeLeft, setGlobalTimeLeft] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [completedTests, setCompletedTests] = useState<{
    mbti: boolean;
    disc: boolean;
    papi: boolean;
    cfit: boolean;
    essay: boolean;
    pg: boolean;
  }>({
    mbti: false,
    disc: false,
    papi: false,
    cfit: false,
    essay: false,
    pg: false,
  });
  const [essayRequired, setEssayRequired] = useState(false);
  const [essayConfig, setEssayConfig] = useState<EssayBundleConfig | null>(null);
  const [essayQuestions, setEssayQuestions] = useState<CandidateEssayQuestion[]>([]);
  const [essayAnswers, setEssayAnswers] = useState<Record<string, string>>({});
  const [essayStartedAt, setEssayStartedAt] = useState<string | null>(null);
  const [essayTotalSeconds, setEssayTotalSeconds] = useState(0);
  const [isSubmittingEssay, setIsSubmittingEssay] = useState(false);
  const [pgRequired, setPgRequired] = useState(false);
  const [pgConfig, setPgConfig] = useState<PgBundleConfig | null>(null);
  const [pgQuestions, setPgQuestions] = useState<PublicPgQuestion[]>([]);
  const [pgAnswers, setPgAnswers] = useState<Record<string, PgOptionKey>>({});
  const [pgStartedAt, setPgStartedAt] = useState<string | null>(null);
  const [pgTotalSeconds, setPgTotalSeconds] = useState(0);
  const [isSubmittingPg, setIsSubmittingPg] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const testStartedAtMsRef = React.useRef<number>(0);
  const testTotalSecondsRef = React.useRef<number>(0);
  const hasCheckedResumeRef = React.useRef<boolean>(false);

  const draftKey = `assessment_draft_${token}`;
  const cfitMetaKey = `assessment_cfit_meta_${token}`;
  const sessionKey = `assessment_session_${token}`;

  const clearDraftStorage = () => {
    try {
      localStorage.removeItem(draftKey);
      localStorage.removeItem(cfitMetaKey);
    } catch {
      // Abaikan error storage
    }
  };

  const readDraft = (): AssessmentDraft | null => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return null;
      return JSON.parse(raw) as AssessmentDraft;
    } catch {
      return null;
    }
  };

  const checkStatus = async () => {
    let assessmentId = sessionStorage.getItem("assessment_id");
    let url = assessmentId ? `/api/assessment/status?id=${assessmentId}` : `/api/assessment/status?token=${token}`;

    try {
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        if (data.assessment_id) {
          sessionStorage.setItem("assessment_id", data.assessment_id);
        }
        const nextCompleted = {
          mbti: Boolean(data.completed?.mbti),
          disc: Boolean(data.completed?.disc),
          papi: Boolean(data.completed?.papi),
          cfit: Boolean(data.completed?.cfit),
          essay: Boolean(data.completed?.essay),
          pg: Boolean(data.completed?.pg),
        };
        setCompletedTests(nextCompleted);
        setEssayRequired(Boolean(data.essayRequired));
        setEssayConfig(data.essayConfig || null);
        setPgRequired(Boolean(data.pgRequired));
        setPgConfig(data.pgConfig || null);
        return {
          completed: nextCompleted,
          essayRequired: Boolean(data.essayRequired),
          pgRequired: Boolean(data.pgRequired),
        };
      }
    } catch (err) {
      console.error("Gagal memeriksa status tes:", err);
    }
    return null;
  };

  useEffect(() => {
    setMounted(true);
    let isAuthorized = sessionStorage.getItem("verified_token") === token || token === "ALICE-PREVIEW";

    if (!isAuthorized) {
      try {
        const savedSessionRaw = localStorage.getItem(sessionKey);
        if (savedSessionRaw) {
          const savedSession = JSON.parse(savedSessionRaw);
          if (savedSession?.assessmentId) {
            sessionStorage.setItem("verified_token", String(token));
            sessionStorage.setItem("assessment_id", String(savedSession.assessmentId));
            if (savedSession.candidateId) {
              sessionStorage.setItem("candidate_id", String(savedSession.candidateId));
            }
            isAuthorized = true;
          }
        }
      } catch {
        // Abaikan jika JSON korup
      }
    }

    if (!isAuthorized) {
      router.replace(`/assessment/${token}`);
      return;
    }

    const initDashboard = async () => {
      const statusResult = await checkStatus();
      if (hasCheckedResumeRef.current) return;
      hasCheckedResumeRef.current = true;

      const draft = readDraft();
      if (!draft || !draft.activeTest) return;

      const isAlreadyDone = statusResult?.completed?.[draft.activeTest];
      if (isAlreadyDone) {
        clearDraftStorage();
        return;
      }

      if (draft.activeTest === "essay" && statusResult && !statusResult.essayRequired) {
        clearDraftStorage();
        return;
      }
      if (draft.activeTest === "pg" && statusResult && !statusResult.pgRequired) {
        clearDraftStorage();
        return;
      }

      await resumeFromDraft(draft);
    };

    initDashboard();
  }, [token, router]);

  useEffect(() => {
    const activeViews = ["mbti", "disc", "papi", "cfit", "essay", "pg"];
    if (!activeViews.includes(view) || !currentTest) return;

    try {
      const payload: AssessmentDraft = {
        activeTest: currentTest,
        activeStage,
        cfitInitialSubtest,
        answers,
        essayAnswers,
        pgAnswers,
        startedAtMs: testStartedAtMsRef.current || Date.now(),
        totalSeconds: testTotalSecondsRef.current || 0,
        essayStartedAt,
        pgStartedAt,
        updatedAtMs: Date.now(),
      };
      localStorage.setItem(draftKey, JSON.stringify(payload));
    } catch {
      // Abaikan jika storage penuh
    }
  }, [view, currentTest, activeStage, cfitInitialSubtest, answers, essayAnswers, pgAnswers, essayStartedAt, pgStartedAt, draftKey]);

  useEffect(() => {
    let timer: any;
    if (isTimerRunning && globalTimeLeft > 0) {
      timer = setInterval(() => setGlobalTimeLeft((prev) => prev - 1), 1000);
    } else if (globalTimeLeft === 0 && isTimerRunning) {
      handleFinishTest();
    }
    return () => clearInterval(timer);
  }, [isTimerRunning, globalTimeLeft]);

  const handleOpenIntro = (type: TestType) => {
    setIntroTest(type);
    setView("intro");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resumeFromDraft = async (draft: AssessmentDraft) => {
    const type = draft.activeTest;
    const elapsed = Math.floor((Date.now() - (draft.startedAtMs || Date.now())) / 1000);
    const remaining = Math.max(0, (draft.totalSeconds || 0) - elapsed);

    testStartedAtMsRef.current = draft.startedAtMs || Date.now();
    testTotalSecondsRef.current = draft.totalSeconds || 0;

    if (type === "pg") {
      try {
        const assessmentId = sessionStorage.getItem("assessment_id");
        const query = assessmentId
          ? `assessment_id=${encodeURIComponent(assessmentId)}`
          : `token=${encodeURIComponent(token)}`;
        const res = await fetch(`/api/assessment/pg?${query}`);
        const data = await res.json();
        if (!res.ok || !data.pgRequired) {
          clearDraftStorage();
          return;
        }
        const durationMinutes = Math.min(Math.max(Number(data.bundle?.durasi_menit || 30), 1), 120);
        const totalSecs = draft.totalSeconds || durationMinutes * 60;
        testTotalSecondsRef.current = totalSecs;
        setPgQuestions(Array.isArray(data.questions) ? data.questions : []);
        setPgAnswers(draft.pgAnswers || {});
        setPgStartedAt(draft.pgStartedAt || new Date(testStartedAtMsRef.current).toISOString());
        setPgTotalSeconds(totalSecs);
        setCurrentTest("pg");
        setView("pg");
        setGlobalTimeLeft(remaining);
        setIsTimerRunning(true);
      } catch (err) {
        console.error("Gagal memulihkan soal pilihan ganda:", err);
      }
      return;
    }

    if (type === "essay") {
      try {
        const assessmentId = sessionStorage.getItem("assessment_id");
        const query = assessmentId
          ? `assessment_id=${encodeURIComponent(assessmentId)}`
          : `token=${encodeURIComponent(token)}`;
        const res = await fetch(`/api/assessment/essay?${query}`);
        const data = await res.json();
        if (!res.ok || !data.essayRequired) {
          clearDraftStorage();
          return;
        }
        const durationMinutes = Math.min(Math.max(Number(data.bundle?.durasi_menit || 30), 1), 60);
        const totalSecs = draft.totalSeconds || durationMinutes * 60;
        testTotalSecondsRef.current = totalSecs;
        setEssayQuestions(Array.isArray(data.questions) ? data.questions : []);
        setEssayAnswers(draft.essayAnswers || {});
        setEssayStartedAt(draft.essayStartedAt || new Date(testStartedAtMsRef.current).toISOString());
        setEssayTotalSeconds(totalSecs);
        setCurrentTest("essay");
        setView("essay");
        setGlobalTimeLeft(remaining);
        setIsTimerRunning(true);
      } catch (err) {
        console.error("Gagal memulihkan soal essay:", err);
      }
      return;
    }

    setAnswers(draft.answers || {});
    setActiveStage(typeof draft.activeStage === "number" ? draft.activeStage : type === "mbti" ? 1 : 0);
    if (type === "cfit") {
      setCfitInitialSubtest(draft.cfitInitialSubtest || 1);
    }
    setCurrentTest(type);
    setView(type);
    if (type !== "cfit") {
      const durations = { mbti: 15, disc: 20, papi: 30 };
      const totalSecs = draft.totalSeconds || durations[type] * 60;
      testTotalSecondsRef.current = totalSecs;
      const calcRemaining = Math.max(0, totalSecs - Math.floor((Date.now() - testStartedAtMsRef.current) / 1000));
      setGlobalTimeLeft(calcRemaining);
      setIsTimerRunning(true);
    } else {
      setIsTimerRunning(false);
    }
  };

  const handleStartTest = async (type: TestType, subtest?: number) => {
    const existingDraft = readDraft();
    if (existingDraft && existingDraft.activeTest === type && !completedTests[type]) {
      await resumeFromDraft(existingDraft);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (type === "pg") {
      try {
        const assessmentId = sessionStorage.getItem("assessment_id");
        const query = assessmentId
          ? `assessment_id=${encodeURIComponent(assessmentId)}`
          : `token=${encodeURIComponent(token)}`;
        const res = await fetch(`/api/assessment/pg?${query}`);
        const data = await res.json();
        if (!res.ok || !data.pgRequired) {
          alert(data.message || "Modul pilihan ganda tidak tersedia untuk lowongan ini.");
          setView("dashboard");
          return;
        }
        const durationMinutes = Math.min(Math.max(Number(data.bundle?.durasi_menit || 30), 1), 120);
        const totalSecs = durationMinutes * 60;
        const nowMs = Date.now();
        testStartedAtMsRef.current = nowMs;
        testTotalSecondsRef.current = totalSecs;
        setPgQuestions(Array.isArray(data.questions) ? data.questions : []);
        setPgAnswers({});
        setPgStartedAt(new Date(nowMs).toISOString());
        setPgTotalSeconds(totalSecs);
        setCurrentTest("pg");
        setView("pg");
        setGlobalTimeLeft(totalSecs);
        setIsTimerRunning(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        console.error("Gagal memuat soal pilihan ganda:", err);
        setView("dashboard");
      }
      return;
    }

    if (type === "essay") {
      try {
        const assessmentId = sessionStorage.getItem("assessment_id");
        const query = assessmentId
          ? `assessment_id=${encodeURIComponent(assessmentId)}`
          : `token=${encodeURIComponent(token)}`;
        const res = await fetch(`/api/assessment/essay?${query}`);
        const data = await res.json();
        if (!res.ok || !data.essayRequired) {
          alert(data.message || "Modul essay tidak tersedia untuk lowongan ini.");
          setView("dashboard");
          return;
        }
        const durationMinutes = Math.min(Math.max(Number(data.bundle?.durasi_menit || 30), 1), 60);
        const totalSecs = durationMinutes * 60;
        const nowMs = Date.now();
        testStartedAtMsRef.current = nowMs;
        testTotalSecondsRef.current = totalSecs;
        setEssayQuestions(Array.isArray(data.questions) ? data.questions : []);
        setEssayAnswers({});
        setEssayStartedAt(new Date(nowMs).toISOString());
        setEssayTotalSeconds(totalSecs);
        setCurrentTest("essay");
        setView("essay");
        setGlobalTimeLeft(totalSecs);
        setIsTimerRunning(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        console.error("Gagal memuat soal essay:", err);
        setView("dashboard");
      }
      return;
    }

    const nowMs = Date.now();
    testStartedAtMsRef.current = nowMs;
    setView(type);
    setCurrentTest(type);
    setActiveStage(type === "mbti" ? 1 : 0);
    if (type === "cfit") {
      setCfitInitialSubtest(subtest || 1);
      testTotalSecondsRef.current = 0;
    }
    setAnswers({});
    if (type !== "cfit") {
      const durations = { mbti: 15, disc: 20, papi: 30 };
      const totalSecs = durations[type] * 60;
      testTotalSecondsRef.current = totalSecs;
      setGlobalTimeLeft(totalSecs);
      setIsTimerRunning(true);
    } else {
      setIsTimerRunning(false);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinishTest = async () => {
    setIsTimerRunning(false);
    
    let assessmentId = sessionStorage.getItem("assessment_id");

    // Jika assessmentId belum tersimpan di sessionStorage, recover via token API
    if (!assessmentId && token) {
      try {
        const statusRes = await fetch(`/api/assessment/status?token=${token}`);
        const statusData = await statusRes.json();
        if (statusData.success && statusData.assessment_id) {
          assessmentId = String(statusData.assessment_id);
          sessionStorage.setItem("assessment_id", assessmentId);
        }
      } catch (e) {
        console.error("Gagal recover assessment_id:", e);
      }
    }

    if (currentTest === "essay" && assessmentId) {
      setIsSubmittingEssay(true);
      try {
        const elapsedSeconds = Math.max(0, essayTotalSeconds - globalTimeLeft);
        const submitRes = await fetch("/api/assessment/essay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assessment_id: assessmentId,
            token,
            answers: essayQuestions.map((q) => ({
              question_id: q.id,
              answer: essayAnswers[q.id] ?? "",
            })),
            time_spent_seconds: elapsedSeconds,
            started_at: essayStartedAt,
          }),
        });
        if (submitRes.ok) {
          clearDraftStorage();
          setCompletedTests((prev) => ({ ...prev, essay: true }));
          await checkStatus();
        } else {
          const errData = await submitRes.json();
          console.error("Gagal simpan essay:", errData.message);
        }
      } catch (err) {
        console.error("Gagal menyimpan hasil essay", err);
      } finally {
        setIsSubmittingEssay(false);
      }
      setView("dashboard");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (currentTest === "pg" && assessmentId) {
      setIsSubmittingPg(true);
      try {
        const elapsedSeconds = Math.max(0, pgTotalSeconds - globalTimeLeft);
        const submitRes = await fetch("/api/assessment/pg", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assessment_id: assessmentId,
            token,
            answers: pgAnswers,
            time_spent_seconds: elapsedSeconds,
            started_at: pgStartedAt,
          }),
        });
        if (submitRes.ok) {
          clearDraftStorage();
          setCompletedTests((prev) => ({ ...prev, pg: true }));
          await checkStatus();
        } else {
          const errData = await submitRes.json();
          console.error("Gagal simpan PG:", errData.message);
        }
      } catch (err) {
        console.error("Gagal menyimpan hasil PG", err);
      } finally {
        setIsSubmittingPg(false);
      }
      setView("dashboard");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (currentTest && currentTest !== "essay" && currentTest !== "pg" && assessmentId) {
      let result;
      if (currentTest === 'mbti') result = getMbtiResult(answers);
      else if (currentTest === 'disc') result = calculateDISCResult(answers);
      else if (currentTest === 'papi') result = calculatePAPIResult(answers);
      else if (currentTest === 'cfit') result = calculateCFITResult(answers);
      
      try {
        const submitRes = await fetch('/api/assessment/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            assessment_id: assessmentId,
            test_type: currentTest,
            answers,
            result
          })
        });
        
        if (submitRes.ok) {
          clearDraftStorage();
          setCompletedTests(prev => ({ ...prev, [currentTest]: true }));
          await checkStatus();
        } else {
          const errData = await submitRes.json();
          console.error("Gagal simpan tes:", errData.message);
        }
      } catch (err) {
        console.error("Gagal menyimpan hasil tes", err);
      }
    }

    setView("dashboard");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handler Tombol "Selesaikan & Keluar Ujian"
  const handleFinalizeAll = async () => {
    setIsFinalizing(true);
    const assessmentId = sessionStorage.getItem("assessment_id");
    try {
      await fetch('/api/assessment/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessment_id: assessmentId,
          token
        })
      });
      clearDraftStorage();
      try {
        localStorage.removeItem(sessionKey);
      } catch {
        // Abaikan error storage
      }
      setView("result");
    } catch (err) {
      console.error("Gagal menyelesaikan rangkaian ujian:", err);
      setView("result");
    } finally {
      setIsFinalizing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const totalModules = 4 + (essayRequired ? 1 : 0) + (pgRequired ? 1 : 0);
  const completedCount =
    (completedTests.mbti ? 1 : 0) +
    (completedTests.disc ? 1 : 0) +
    (completedTests.papi ? 1 : 0) +
    (completedTests.cfit ? 1 : 0) +
    (essayRequired && completedTests.essay ? 1 : 0) +
    (pgRequired && completedTests.pg ? 1 : 0);
  const isAllTestsDone = completedCount === totalModules;

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-[#fcfcfd] font-sans selection:bg-blue-100 selection:text-[#0173b6]">
      <main className="container mx-auto p-4 md:p-10">
        {/* VIEW: DASHBOARD */}
        {view === "dashboard" && (
          <div className="max-w-3xl mx-auto py-6 animate-in fade-in duration-700 space-y-6">
            {/* Header Portal Card */}
            <div className="p-6 md:p-8 bg-white rounded-xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-6 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-[#0173b6]"></div>
              <div className="w-16 h-16 bg-blue-50 rounded-xl flex items-center justify-center text-[#0173b6] border border-blue-100 shrink-0 group-hover:scale-105 transition-transform duration-500 shadow-sm">
                <User size={32} />
              </div>
              <div className="flex-1 min-w-0 text-center md:text-left">
                <div className="inline-flex items-center gap-2 bg-blue-50 px-3 py-1 rounded-full border border-blue-100 mb-2">
                  <ShieldCheck size={14} className="text-[#0173b6]" />
                  <code className="text-[10px] text-[#0173b6] font-mono font-bold tracking-widest uppercase truncate max-w-[200px]">
                    SESSION TOKEN: {token}
                  </code>
                </div>
                <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight leading-none">
                  Portal Ujian Psikometri Digital
                </h2>
                <p className="text-xs text-slate-400 font-medium mt-1">
                  Silakan selesaikan {totalModules} modul tes asesmen di bawah ini secara mandiri dan jujur.
                </p>
              </div>
            </div>

            {/* Test Cards List */}
            <div className="space-y-4">
              {/* MBTI Card */}
              <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-100 hover:border-[#0173b6] transition-all flex flex-col sm:flex-row items-center justify-between gap-6 group shadow-sm hover:shadow-xl shadow-blue-900/5">
                <div className="flex items-center gap-6 w-full sm:flex-1">
                  <div className={`h-16 w-16 rounded-xl flex items-center justify-center border transition-all duration-500 ${
                    completedTests.mbti ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-blue-50 text-[#0173b6] border-blue-100 group-hover:bg-[#0173b6] group-hover:text-white"
                  }`}>
                    {completedTests.mbti ? <CheckCircle2 size={32} /> : <LayoutGrid size={32} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-black uppercase text-sm text-slate-800 group-hover:text-[#0173b6] transition-colors">
                        Kepribadian (MBTI)
                      </h4>
                      {completedTests.mbti && (
                        <span className="bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase px-2 py-0.5 rounded">Selesai</span>
                      )}
                    </div>
                    <p className="text-slate-400 text-[10px] font-medium max-w-sm uppercase tracking-tight italic leading-relaxed">
                      Analisis karakter melalui 28 butir pernyataan berpasangan. Durasi: ±15 Menit.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenIntro("mbti")}
                  disabled={completedTests.mbti}
                  className={`w-full sm:w-auto px-8 py-3.5 font-black rounded-lg uppercase text-[10px] tracking-widest transition-all shadow-blue-900/10 active:scale-95 ${
                    completedTests.mbti ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' : 'bg-[#0173b6] text-white hover:bg-[#015a8f]'
                  }`}
                >
                  {completedTests.mbti ? (
                    <span className="flex items-center gap-1.5 justify-center">
                      Selesai <Check size={14} />
                    </span>
                  ) : (
                    'Mulai'
                  )}
                </button>
              </div>

              {/* DISC Card */}
              <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-100 hover:border-orange-500 transition-all flex flex-col sm:flex-row items-center justify-between gap-6 group shadow-sm hover:shadow-xl shadow-orange-900/5">
                <div className="flex items-center gap-6 w-full sm:flex-1">
                  <div className={`h-16 w-16 rounded-xl flex items-center justify-center border transition-all duration-500 ${
                    completedTests.disc ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-orange-50 text-orange-500 border-orange-100 group-hover:bg-orange-500 group-hover:text-white"
                  }`}>
                    {completedTests.disc ? <CheckCircle2 size={32} /> : <Zap size={32} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-black uppercase text-sm text-slate-800 group-hover:text-orange-500 transition-colors">
                        Profil Perilaku (DISC)
                      </h4>
                      {completedTests.disc && (
                        <span className="bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase px-2 py-0.5 rounded">Selesai</span>
                      )}
                    </div>
                    <p className="text-slate-400 text-[10px] font-medium max-w-sm uppercase tracking-tight italic leading-relaxed">
                      Evaluasi gaya kerja melalui 24 set pilihan Most & Least. Durasi: ±20 Menit.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenIntro("disc")}
                  disabled={completedTests.disc}
                  className={`w-full sm:w-auto px-8 py-3.5 font-black rounded-lg uppercase text-[10px] tracking-widest transition-all shadow-orange-900/10 active:scale-95 ${
                    completedTests.disc ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' : 'bg-orange-500 text-white hover:bg-orange-600'
                  }`}
                >
                  {completedTests.disc ? (
                    <span className="flex items-center gap-1.5 justify-center">
                      Selesai <Check size={14} />
                    </span>
                  ) : (
                    'Mulai'
                  )}
                </button>
              </div>

              {/* PAPI Card */}
              <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-100 hover:border-emerald-500 transition-all flex flex-col sm:flex-row items-center justify-between gap-6 group shadow-sm hover:shadow-xl shadow-emerald-900/5">
                <div className="flex items-center gap-6 w-full sm:flex-1">
                  <div className={`h-16 w-16 rounded-xl flex items-center justify-center border transition-all duration-500 ${
                    completedTests.papi ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-emerald-50 text-emerald-500 border-emerald-100 group-hover:bg-emerald-500 group-hover:text-white"
                  }`}>
                    {completedTests.papi ? <CheckCircle2 size={32} /> : <ClipboardList size={32} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-black uppercase text-sm text-slate-800 group-hover:text-emerald-500 transition-colors">
                        Gaya Kerja (PAPI Kostick)
                      </h4>
                      {completedTests.papi && (
                        <span className="bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase px-2 py-0.5 rounded">Selesai</span>
                      )}
                    </div>
                    <p className="text-slate-400 text-[10px] font-medium max-w-sm uppercase tracking-tight italic leading-relaxed">
                      Penilaian peran dan kebutuhan profesional (90 Soal). Durasi: ±30 Menit.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenIntro("papi")}
                  disabled={completedTests.papi}
                  className={`w-full sm:w-auto px-8 py-3.5 font-black rounded-lg uppercase text-[10px] tracking-widest transition-all shadow-emerald-900/10 active:scale-95 ${
                    completedTests.papi ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {completedTests.papi ? (
                    <span className="flex items-center gap-1.5 justify-center">
                      Selesai <Check size={14} />
                    </span>
                  ) : (
                    'Mulai'
                  )}
                </button>
              </div>

              {/* CFIT Card */}
              <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-100 hover:border-purple-500 transition-all flex flex-col sm:flex-row items-center justify-between gap-6 group shadow-sm hover:shadow-xl shadow-purple-900/5">
                <div className="flex items-center gap-6 w-full sm:flex-1">
                  <div
                    className={`h-16 w-16 rounded-xl flex items-center justify-center border transition-all duration-500 ${
                      completedTests.cfit
                        ? "bg-purple-50 text-purple-600 border-purple-100"
                        : "bg-purple-50 text-purple-500 border-purple-100 group-hover:bg-purple-600 group-hover:text-white"
                    }`}
                  >
                    {completedTests.cfit ? <CheckCircle2 size={32} /> : <Brain size={32} />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-black uppercase text-sm text-slate-800 group-hover:text-purple-600 transition-colors">
                        Kemampuan Kognitif (CFIT)
                      </h4>
                      <span className="bg-purple-100 text-purple-700 text-[9px] font-black uppercase px-2 py-0.5 rounded">
                        {completedTests.cfit ? "Selesai" : "50 Soal"}
                      </span>
                    </div>
                    <p className="text-slate-400 text-[10px] font-medium max-w-sm uppercase tracking-tight italic leading-relaxed">
                      Culture Fair Intelligence Test — Modul evaluasi kemampuan kognitif dan pola gambar.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenIntro("cfit")}
                  disabled={completedTests.cfit}
                  className={`w-full sm:w-auto px-8 py-3.5 font-black rounded-lg uppercase text-[10px] tracking-widest transition-all shadow-purple-900/10 active:scale-95 ${
                    completedTests.cfit
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                      : "bg-purple-600 text-white hover:bg-purple-700 cursor-pointer"
                  }`}
                >
                  {completedTests.cfit ? (
                    <span className="flex items-center gap-1.5 justify-center">
                      Selesai <Check size={14} />
                    </span>
                  ) : (
                    "Mulai"
                  )}
                </button>
              </div>

              {essayRequired && essayConfig && (
                <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-100 hover:border-[#0173b6] transition-all flex flex-col sm:flex-row items-center justify-between gap-6 group shadow-sm hover:shadow-xl shadow-blue-900/5">
                  <div className="flex items-center gap-6 w-full sm:flex-1">
                    <div
                      className={`h-16 w-16 rounded-xl flex items-center justify-center border transition-all duration-500 ${
                        completedTests.essay
                          ? "bg-sky-50 text-[#0173b6] border-sky-200"
                          : "bg-sky-50 text-[#0173b6] border-sky-100 group-hover:bg-[#0173b6] group-hover:text-white"
                      }`}
                    >
                      {completedTests.essay ? <CheckCircle2 size={32} /> : <FileText size={32} />}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 className="font-black uppercase text-sm text-slate-800 group-hover:text-[#0173b6] transition-colors">
                          Tes Essay Kompetensi
                        </h4>
                        <span className="bg-sky-100 text-[#0173b6] text-[9px] font-black uppercase px-2 py-0.5 rounded tabular-nums">
                          {completedTests.essay
                            ? "Selesai"
                            : `${essayConfig.questionCount} Soal • ${essayConfig.durasiMenit} Menit`}
                        </span>
                      </div>
                      <p className="text-slate-400 text-[10px] font-medium max-w-sm uppercase tracking-tight italic leading-relaxed">
                        {essayConfig.namaBundle} — Modul studi kasus tertulis unit terkait.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleOpenIntro("essay")}
                    disabled={completedTests.essay}
                    className={`w-full sm:w-auto px-8 py-3.5 font-black rounded-lg uppercase text-[10px] tracking-widest transition-all shadow-blue-900/10 active:scale-95 min-h-[44px] ${
                      completedTests.essay
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                        : "bg-[#0173b6] text-white hover:bg-[#05445e] cursor-pointer"
                    }`}
                  >
                    {completedTests.essay ? (
                      <span className="flex items-center gap-1.5 justify-center">
                        Selesai <Check size={14} />
                      </span>
                    ) : (
                      "Mulai"
                    )}
                  </button>
                </div>
              )}
              {pgRequired && pgConfig && (
                <div className="bg-white p-5 md:p-6 rounded-xl border border-slate-100 hover:border-[#0173b6] transition-all flex flex-col sm:flex-row items-center justify-between gap-6 group shadow-sm hover:shadow-xl shadow-blue-900/5">
                  <div className="flex items-center gap-6 w-full sm:flex-1">
                    <div
                      className={`h-16 w-16 rounded-xl flex items-center justify-center border transition-all duration-500 ${
                        completedTests.pg
                          ? "bg-sky-50 text-[#0173b6] border-sky-200"
                          : "bg-sky-50 text-[#0173b6] border-sky-100 group-hover:bg-[#0173b6] group-hover:text-white"
                      }`}
                    >
                      {completedTests.pg ? <CheckCircle2 size={32} /> : <ClipboardCheck size={32} />}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 className="font-black uppercase text-sm text-slate-800 group-hover:text-[#0173b6] transition-colors">
                          {pgConfig.title}
                        </h4>
                        <span className="bg-sky-100 text-[#0173b6] text-[9px] font-black uppercase px-2 py-0.5 rounded tabular-nums">
                          {completedTests.pg
                            ? "Selesai"
                            : `${pgConfig.questionCount} Soal • ${pgConfig.durasiMenit} Menit`}
                        </span>
                      </div>
                      <p className="text-slate-400 text-[10px] font-medium max-w-sm uppercase tracking-tight italic leading-relaxed">
                        {pgConfig.subtitle} — Ujian pilihan ganda kompetensi klinis.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleOpenIntro("pg")}
                    disabled={completedTests.pg}
                    className={`w-full sm:w-auto px-8 py-3.5 font-black rounded-lg uppercase text-[10px] tracking-widest transition-all shadow-blue-900/10 active:scale-95 min-h-[44px] ${
                      completedTests.pg
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                        : "bg-[#0173b6] text-white hover:bg-[#05445e] cursor-pointer"
                    }`}
                  >
                    {completedTests.pg ? (
                      <span className="flex items-center gap-1.5 justify-center">
                        Selesai <Check size={14} />
                      </span>
                    ) : (
                      "Mulai"
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Overall Progress Banner & Complete Action Button */}
            <div className={`p-6 rounded-xl border transition-all duration-500 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6 ${
              isAllTestsDone 
                ? "bg-gradient-to-r from-emerald-600 to-teal-700 text-white border-emerald-500" 
                : "bg-white border-slate-200"
            }`}>
              <div className="space-y-2 text-center sm:text-left">
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full ${
                    isAllTestsDone ? "bg-white/20 text-white" : "bg-blue-50 text-[#0173b6]"
                  }`}>
                    Progress Pengerjaan
                  </span>
                  <span className="text-xs font-bold font-mono tabular-nums">
                    {completedCount} / {totalModules} Modul Selesai
                  </span>
                </div>
                <h3 className="text-base font-black uppercase tracking-tight">
                  {isAllTestsDone ? (
                    <span className="flex items-center gap-2 justify-center sm:justify-start">
                      <Sparkles size={18} className="text-amber-300 shrink-0" />
                      Seluruh Modul Telah Selesai!
                    </span>
                  ) : (
                    "Modul Ujian Psikometri Terdaftar"
                  )}
                </h3>
                <p className={`text-xs ${isAllTestsDone ? "text-emerald-100" : "text-slate-500"}`}>
                  {isAllTestsDone 
                    ? "Semua jawaban telah tersimpan. Klik tombol di samping untuk memfinalisasi & menyelesaikan ujian."
                    : "Selesaikan semua modul ujian yang tersedia untuk menutup rangkaian ujian ini."}
                </p>
              </div>

              {/* ACTION BUTTON: FINISH & EXIT */}
              <button
                onClick={handleFinalizeAll}
                disabled={!isAllTestsDone || isFinalizing}
                className={`w-full sm:w-auto px-8 py-4 font-black rounded-lg uppercase text-xs tracking-wider transition-all flex items-center justify-center gap-2 shrink-0 shadow-lg ${
                  isAllTestsDone 
                    ? "bg-white text-emerald-800 hover:bg-emerald-50 shadow-emerald-900/20 active:scale-95 cursor-pointer" 
                    : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60"
                }`}
              >
                {isFinalizing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Memproses...
                  </>
                ) : isAllTestsDone ? (
                  <>
                    <CheckCircle2 size={18} className="text-emerald-600" />
                    Selesaikan & Kirim Hasil Ujian
                  </>
                ) : (
                  <>
                    <Lock size={16} />
                    Selesaikan {totalModules}/{totalModules} Tes Untuk Keluar ({completedCount}/{totalModules})
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* VIEW: TEST INTRODUCTION & INSTRUCTIONS */}
        {view === "intro" && introTest && (
          <TestIntroductionView
            testType={introTest}
            essayMeta={essayConfig}
            pgMeta={pgConfig}
            onStart={(subtest) => handleStartTest(introTest, subtest)}
            onBack={() => {
              setView("dashboard");
              setIntroTest(null);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {/* VIEW: TEST EXECUTION (MBTI, DISC, PAPI, CFIT, ESSAY, PG) */}
        {(view === "mbti" || view === "disc" || view === "papi" || view === "cfit" || view === "essay" || view === "pg") && (
          <div className="flex flex-col animate-in fade-in duration-500">
            <div className="mb-10 flex items-center justify-between border-b border-slate-100 pb-6 sticky top-0 bg-[#fcfcfd]/95 backdrop-blur-md z-50 py-2 px-1">
              <div className="flex items-center gap-4 min-w-0">
                <button
                  onClick={() => {
                    setIsTimerRunning(false);
                    setView("dashboard");
                  }}
                  className="p-2.5 text-slate-400 hover:text-red-500 bg-white border border-slate-200 rounded-md shadow-sm shrink-0 transition-colors cursor-pointer"
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="min-w-0">
                  <h1 className="text-sm md:text-lg font-black text-slate-800 uppercase tracking-tight truncate leading-none mb-1">
                    {view === "essay"
                      ? essayConfig?.namaBundle || "Tes Essay Kompetensi"
                      : view === "pg"
                      ? pgConfig?.title || "Tes Kompetensi Pilihan Ganda"
                      : `${view.toUpperCase()} Exam`}
                  </h1>
                  <p className="text-[8px] font-black text-purple-600 uppercase tracking-widest">
                    Digital Assessment Unit
                  </p>
                </div>
              </div>
              {view !== "cfit" && (
                <div className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-md shadow-xl border border-slate-800">
                  <TimerIcon size={14} className="text-purple-400" />
                  <span className="font-mono tabular-nums text-sm font-black tracking-widest">
                    {formatTime(globalTimeLeft)}
                  </span>
                </div>
              )}
            </div>

            {view === "mbti" ? (
              <MBTITestContent
                stage={activeStage}
                answers={answers}
                setAnswers={setAnswers}
                onBack={() => {
                  setActiveStage((s) => s - 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onNext={() => {
                  if (activeStage < 4) {
                    setActiveStage((s) => s + 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  } else handleFinishTest();
                }}
              />
            ) : view === "disc" ? (
              <DISCTestContent
                questionIdx={activeStage}
                answers={answers}
                setAnswers={setAnswers}
                onBack={() => {
                  setActiveStage((s) => s - 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onNext={() => {
                  if (activeStage < 23) {
                    setActiveStage((s) => s + 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  } else handleFinishTest();
                }}
              />
            ) : view === "papi" ? (
              <PAPITestContent
                questionIdx={activeStage}
                answers={answers}
                setAnswers={setAnswers}
                onBack={() => {
                  setActiveStage((s) => s - 1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onNext={() => {
                  if (activeStage < 89) {
                    setActiveStage((s) => s + 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  } else handleFinishTest();
                }}
              />
            ) : view === "cfit" ? (
              <CFITTestContent
                initialSubtest={cfitInitialSubtest}
                answers={answers}
                setAnswers={setAnswers}
                onBack={() => setView("dashboard")}
                onNext={handleFinishTest}
                draftStorageKey={cfitMetaKey}
              />
            ) : view === "pg" ? (
              <PgTestContent
                title={pgConfig?.title || "Tes Kompetensi Pilihan Ganda"}
                subtitle={pgConfig?.subtitle || "Uji Kompetensi Klinis Profesi"}
                durationMinutes={pgConfig?.durasiMenit || 30}
                questions={pgQuestions}
                answers={pgAnswers}
                setAnswers={setPgAnswers}
                isSubmitting={isSubmittingPg}
                onSubmit={handleFinishTest}
              />
            ) : (
              <EssayTestContent
                bundleName={essayConfig?.namaBundle || "Tes Essay Kompetensi"}
                durationMinutes={essayConfig?.durasiMenit || 30}
                questions={essayQuestions}
                answers={essayAnswers}
                setAnswers={setEssayAnswers}
                isSubmitting={isSubmittingEssay}
                onSubmit={handleFinishTest}
              />
            )}
          </div>
        )}

        {/* VIEW: FINAL RESULT & COMPLETION */}
        {view === "result" && (
          <div className="max-w-md mx-auto py-16 px-6 text-center animate-in zoom-in duration-700">
            <div className="bg-white p-8 md:p-12 rounded-2xl border border-slate-100 shadow-2xl shadow-blue-900/5 space-y-6">
              <div className="w-20 h-20 bg-emerald-500 text-white rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/30">
                <CheckCircle2 size={40} />
              </div>
              <div>
                <p className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100 uppercase tracking-widest inline-block mb-3">
                  Sesi Ujian Terverifikasi
                </p>
                <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-none uppercase">
                  Ujian Selesai!
                </h2>
              </div>
              <p className="text-xs font-medium text-slate-500 leading-relaxed">
                Seluruh jawaban tes asesmen Anda ({essayRequired ? "MBTI, DISC, PAPI Kostick, CFIT, dan Essay Kompetensi" : "MBTI, DISC, PAPI Kostick, CFIT"}) telah berhasil dienkripsi dan disimpan dengan aman ke dalam sistem HRIS RSU Avisena.
              </p>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-left text-xs font-medium text-slate-600 space-y-2">
                <p className="font-bold text-slate-800">Langkah Selanjutnya:</p>
                <p>• Tim Human Capital akan melakukan evaluasi hasil tes Anda.</p>
                <p>• Anda dapat menutup halaman browser ini dengan aman.</p>
              </div>
              <button
                onClick={() => {
                  sessionStorage.clear();
                  router.replace("/");
                }}
                className="w-full py-4 bg-slate-900 text-white rounded-lg font-black text-xs uppercase tracking-wider hover:bg-[#0173b6] transition-all active:scale-95 shadow-xl"
              >
                Tutup & Selesai
              </button>
            </div>
          </div>
        )}
      </main>

      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap");
        body {
          font-family: "Plus Jakarta Sans", sans-serif !important;
          letter-spacing: -0.01em;
          color: #1e293b;
          background-color: #fcfcfd;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
}
