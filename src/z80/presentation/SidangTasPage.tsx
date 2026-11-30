import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  Check,
  Cloud,
  CloudOff,
  Download,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  Save,
} from 'lucide-react';
import { db } from '../../firebase';
import { useAuthStore } from '../adapters/useAuthStore';
import {
  DEFAULT_SLIDE_NOTES,
  DEFAULT_SLIDE_TIMES,
  SIDANG_SLIDE_COUNT,
  SLIDE_TITLES,
  formatNotesAsText,
  formatTotalSeconds,
  parseTimeToSeconds,
} from '../data/sidangTasSlides';
import './SidangTasPage.css';

const STORAGE_KEY = 'z80_sidang_tas_notes_v1';
const ADMIN_EMAIL = 'ucupbaba0704@gmail.com';
/** Jeda tanpa ketikan sebelum naskah disimpan otomatis (gaya Google Docs). */
const AUTOSAVE_DELAY_MS = 800;
const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;0,800;1,400&family=Source+Serif+4:wght@700&family=JetBrains+Mono:wght@500;700&display=swap';

interface StoredNotesPayload {
  notes: string[];
  times: string[];
  updatedAt: number;
}

const fmtId = (v: number, d: number) => v.toFixed(d).replace('.', ',');

function loadLocalNotes(): StoredNotesPayload | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredNotesPayload>;
    if (
      Array.isArray(parsed.notes) &&
      parsed.notes.length === SIDANG_SLIDE_COUNT &&
      Array.isArray(parsed.times) &&
      parsed.times.length === SIDANG_SLIDE_COUNT
    ) {
      return {
        notes: parsed.notes.map((n) => String(n ?? '')),
        times: parsed.times.map((t) => String(t ?? '')),
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      };
    }
  } catch {
    // Abaikan data localStorage yang rusak
  }
  return null;
}

function saveLocalNotes(notes: string[], times: string[], updatedAt: number): void {
  try {
    const payload: StoredNotesPayload = { notes, times, updatedAt };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan jika storage penuh / mode privat
  }
}

async function saveTextFile(content: string, suggestedName: string): Promise<boolean> {
  if (typeof window !== 'undefined' && 'showSaveFilePicker' in window) {
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: 'Teks Naskah Presentasi (*.txt)',
            accept: { 'text/plain': ['.txt'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      return true;
    } catch (err: any) {
      if (err?.name === 'AbortError') return false;
    }
  }

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggestedName;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

const SlideHeader: React.FC = () => (
  <div className="hdr">
    <img src="/sidang-tas/img/logo.png" alt="" />
    <div className="wm">
      <b>UNIVERSITAS NEGERI YOGYAKARTA</b>
      <i>Pendidikan Teknik Elektro · Fakultas Teknik</i>
    </div>
  </div>
);

interface ChartProps {
  title: string;
  subtitle: string;
  total: number;
  color: 'blue' | 'green';
  rows: [string, number][];
}

const CHART_COLORS: Record<'blue' | 'green', [string, string]> = {
  blue: ['#2F6FD0', '#1E3A6E'],
  green: ['#5BA845', '#2F7A2A'],
};

const BarChart: React.FC<ChartProps> = ({ title, subtitle, total, color, rows }) => {
  const [c, ct] = CHART_COLORS[color];
  const fullRows: [string, number, boolean][] = [
    ...rows.map(([lab, val]): [string, number, boolean] => [lab, val, false]),
    ['Keseluruhan', total, true],
  ];
  const ariaLabel = fullRows
    .map(([lab, v]) => `${lab.replace(/\u00AD/g, '')} ${fmtId(v, 2)}%`)
    .join(', ');

  return (
    <div className="chart" role="img" aria-label={ariaLabel}>
      <div className="cap">
        <span>
          {title} <small>{subtitle}</small>
        </span>
        <span className="tot">{fmtId(total, 2)}%</span>
      </div>
      <div className="plot">
        <div className="yax">
          {[0, 20, 40, 60, 100].map((t) => (
            <span key={t} style={{ bottom: `${t}%` }}>
              {t}
            </span>
          ))}
          <span className="t82" style={{ bottom: '82%' }}>
            82
          </span>
        </div>
        <div
          className="area"
          style={{ gridTemplateColumns: `repeat(${fullRows.length}, 1fr)` }}
        >
          <div className="grid">
            {[0, 20, 40, 60, 80, 100].map((t) => (
              <i key={t} className={t ? '' : 'base'} style={{ bottom: `${t}%` }} />
            ))}
            <div className="thr" style={{ bottom: '82%' }} />
          </div>
          {fullRows.map(([lab, v, tot]) => {
            const col = tot ? ct : v <= 82 ? '#E09A1A' : c;
            return (
              <div
                key={lab}
                className={`col${tot ? ' tot' : ''}`}
                style={
                  {
                    '--h': v,
                    '--bc': col,
                  } as React.CSSProperties
                }
              >
                <div className="bw">
                  <div className="bar" />
                  <div className="v" data-c={v} data-d="2" data-s="%">
                    {fmtId(v, 2)}%
                  </div>
                </div>
                <div className="lab">{lab}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const SidangTasPage: React.FC = () => {
  const { user, loginWithGoogle } = useAuthStore();
  const isAdmin = Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);

  const initialLocal = useMemo(() => loadLocalNotes(), []);

  const [cur, setCur] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const h = parseInt(window.location.hash.slice(1), 10);
    if (!isNaN(h) && h >= 1 && h <= SIDANG_SLIDE_COUNT) return h - 1;
    return 0;
  });

  const [notesOn, setNotesOn] = useState<boolean>(false);
  const [notesTall, setNotesTall] = useState<boolean>(false);
  const [notes, setNotes] = useState<string[]>(() => initialLocal?.notes ?? [...DEFAULT_SLIDE_NOTES]);
  const [times, setTimes] = useState<string[]>(() => initialLocal?.times ?? [...DEFAULT_SLIDE_TIMES]);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [cloudSynced, setCloudSynced] = useState<boolean>(false);
  const [saveMessage, setSaveMessage] = useState<string>(() =>
    initialLocal ? 'Dimuat dari penyimpanan lokal' : 'Naskah bawaan'
  );
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  // Timer 10 menit hitung mundur
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const timerStartRef = useRef<number>(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const curRef = useRef<number>(cur);
  curRef.current = cur;
  const timerRunningRef = useRef<boolean>(timerRunning);
  timerRunningRef.current = timerRunning;

  // Muat Google Fonts khusus slide & ubah judul tab
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Sidang TAS Web Simulator Z-80';

    let link = document.querySelector<HTMLLinkElement>(`link[href="${GOOGLE_FONTS_HREF}"]`);
    let created = false;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = GOOGLE_FONTS_HREF;
      document.head.appendChild(link);
      created = true;
    }

    return () => {
      document.title = prevTitle;
      if (created && link && link.parentNode) {
        link.parentNode.removeChild(link);
      }
    };
  }, []);

  // Ambil naskah tersimpan dari Cloud Firestore (jika ada dan lebih baru dari lokal)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'sidang_tas', 'notes'));
        if (cancelled || !snap.exists()) return;
        const data = snap.data();
        if (
          Array.isArray(data.notes) &&
          data.notes.length === SIDANG_SLIDE_COUNT &&
          Array.isArray(data.times) &&
          data.times.length === SIDANG_SLIDE_COUNT
        ) {
          const cloudMs =
            typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : 0;
          const localMs = initialLocal?.updatedAt ?? 0;

          if (!initialLocal || cloudMs >= localMs) {
            const cloudNotes = data.notes.map((n: unknown) => String(n ?? ''));
            const cloudTimes = data.times.map((t: unknown) => String(t ?? ''));
            setNotes(cloudNotes);
            setTimes(cloudTimes);
            saveLocalNotes(cloudNotes, cloudTimes, cloudMs || Date.now());
            setCloudSynced(true);
            setSaveMessage('Sinkron dengan Cloud');
          }
        }
      } catch {
        // Offline atau belum ada dokumen cloud: tetap gunakan lokal/default
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialLocal]);

  // Timer interval
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - timerStartRef.current) / 1000);
      setSecondsLeft(600 - elapsed);
    }, 500);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const startTimer = useCallback(() => {
    timerStartRef.current = Date.now();
    setSecondsLeft(600);
    setTimerRunning(true);
  }, []);

  const resetTimer = useCallback(() => {
    setTimerRunning(false);
    setSecondsLeft(600);
  }, []);

  // Animasi angka [data-c] & bar chart saat masuk slide
  const animateSlide = useCallback((idx: number) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const slideEl = stageRef.current?.querySelectorAll<HTMLElement>('.slide')[idx];
    if (!slideEl) return;

    const cols = slideEl.querySelectorAll<HTMLElement>('.col');
    cols.forEach((c) => c.style.setProperty('--g', '0'));

    slideEl.querySelectorAll<HTMLElement>('[data-c]').forEach((el) => {
      const end = Number(el.dataset.c);
      const d = Number(el.dataset.d || 0);
      const suf = el.dataset.s || '';
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 900);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmtId(end * eased, d) + suf;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });

    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        cols.forEach((c) => c.style.setProperty('--g', '1'));
      })
    );
  }, []);

  const showSlide = useCallback(
    (targetIdx: number, anim: boolean = true) => {
      const nextIdx = Math.max(0, Math.min(SIDANG_SLIDE_COUNT - 1, targetIdx));
      if (nextIdx === curRef.current && anim) return;

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const commit = () => {
        flushSync(() => {
          setCur(nextIdx);
          setConfirmReset(false);
        });
        window.history.replaceState(null, '', `#${nextIdx + 1}`);
      };

      const docAny = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      };

      if (anim && docAny.startViewTransition && !reduce) {
        docAny.startViewTransition(commit).finished.then(() => animateSlide(nextIdx));
      } else {
        commit();
        if (anim) animateSlide(nextIdx);
      }

      if (!timerRunningRef.current && nextIdx > 0 && anim) {
        startTimer();
      }
    },
    [animateSlide, startTimer]
  );

  // Sync hash awal
  useEffect(() => {
    window.history.replaceState(null, '', `#${cur + 1}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Simpan naskah ke localStorage (+ Firestore Cloud bila login admin)
  const handleSave = useCallback(async () => {
    setSaving(true);
    const now = Date.now();
    saveLocalNotes(notes, times, now);
    const jam = new Date(now).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    if (isAdmin) {
      try {
        await setDoc(doc(db, 'sidang_tas', 'notes'), {
          notes,
          times,
          updatedAt: serverTimestamp(),
          updatedBy: (user?.displayName || 'Peneliti').slice(0, 150),
        });
        setCloudSynced(true);
        setIsDirty(false);
        setSaveMessage(`Tersimpan (Cloud + Lokal) · ${jam}`);
      } catch (err) {
        console.error('Gagal menyimpan naskah ke Cloud:', err);
        setCloudSynced(false);
        setIsDirty(false);
        setSaveMessage(`Tersimpan Lokal (Cloud gagal) · ${jam}`);
      }
    } else {
      setCloudSynced(false);
      setIsDirty(false);
      setSaveMessage(`Tersimpan di Browser · ${jam}`);
    }
    setSaving(false);
  }, [notes, times, isAdmin, user?.email]);

  // Simpan otomatis: setiap perubahan dijadwalkan tersimpan setelah
  // AUTOSAVE_DELAY_MS tanpa ketikan baru. Ref dipakai agar timer selalu
  // memanggil versi handleSave terbaru tanpa ikut me-reset jadwalnya.
  const saveRef = useRef(handleSave);
  saveRef.current = handleSave;

  useEffect(() => {
    if (!isDirty || saving) return;
    const id = window.setTimeout(() => {
      void saveRef.current();
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [isDirty, saving, notes, times]);

  // Login Google agar bisa simpan langsung ke Cloud
  const handleCloudLogin = useCallback(async () => {
    try {
      await loginWithGoogle();
    } catch {
      // Pengguna menutup popup login
    }
  }, [loginWithGoogle]);

  // Unduh semua naskah sebagai file .txt (Save As)
  const handleDownloadTxt = useCallback(async () => {
    const content = formatNotesAsText(notes, times);
    const ok = await saveTextFile(content, 'Naskah_Sidang_TAS_Z80.txt');
    if (ok) {
      setSaveMessage('File naskah .txt berhasil disimpan');
    }
  }, [notes, times]);

  // Reset naskah slide saat ini ke default (konfirmasi 2 klik)
  useEffect(() => {
    if (!confirmReset) return;
    const t = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmReset]);

  const handleResetSlide = useCallback(() => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setNotes((prev) => {
      const copy = [...prev];
      copy[cur] = DEFAULT_SLIDE_NOTES[cur];
      return copy;
    });
    setTimes((prev) => {
      const copy = [...prev];
      copy[cur] = DEFAULT_SLIDE_TIMES[cur];
      return copy;
    });
    setIsDirty(true);
    setConfirmReset(false);
    setSaveMessage('Slide direset ke bawaan (klik Simpan)');
  }, [confirmReset, cur]);

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        (rootRef.current || document.documentElement).requestFullscreen();
      }
    } catch {
      // Abaikan jika fullscreen diblokir
    }
  }, []);

  // Saat tab ditutup sebelum autosave sempat jalan: paksa tulis ke
  // localStorage agar naskah tidak hilang. Peringatan "perubahan belum
  // disimpan" hanya untuk admin, karena simpanan Cloud-nya butuh jaringan
  // dan belum tentu selesai; penyimpanan lokal sendiri sudah pasti aman.
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      saveLocalNotes(notes, times, Date.now());
      if (!isAdmin) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty, notes, times, isAdmin]);

  // Keyboard shortcuts (aman saat sedang mengetik di editor naskah)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingField =
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.isContentEditable);

      // Ctrl+S / Cmd+S selalu simpan naskah
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
        return;
      }

      if (isEditingField) {
        if (e.key === 'Escape') {
          target.blur();
        }
        return;
      }

      if (target?.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;

      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault();
        showSlide(curRef.current + 1);
      } else if (['ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault();
        showSlide(curRef.current - 1);
      } else if (e.key === 'Home') {
        showSlide(0);
      } else if (e.key === 'End') {
        showSlide(SIDANG_SLIDE_COUNT - 1);
      } else if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        window.print();
      } else if (e.key === 'n' || e.key === 'N') {
        setNotesOn((prev) => !prev);
      } else if (e.key === 't' || e.key === 'T') {
        startTimer();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave, showSlide, startTimer, toggleFullscreen]);

  const handleNoteChange = (value: string) => {
    setNotes((prev) => {
      const copy = [...prev];
      copy[cur] = value;
      return copy;
    });
    setIsDirty(true);
  };

  const handleTimeChange = (value: string) => {
    setTimes((prev) => {
      const copy = [...prev];
      copy[cur] = value;
      return copy;
    });
    setIsDirty(true);
  };

  const totalTargetText = useMemo(() => {
    const sum = times.reduce((acc, t) => acc + parseTimeToSeconds(t), 0);
    return formatTotalSeconds(sum);
  }, [times]);

  const wordCount = useMemo(() => {
    const trimmed = (notes[cur] || '').trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [notes, cur]);

  // Format jam mundur
  const absSec = Math.abs(secondsLeft);
  const clkText = `${secondsLeft < 0 ? '+' : ''}${String(Math.floor(absSec / 60)).padStart(
    2,
    '0'
  )}:${String(absSec % 60).padStart(2, '0')}`;
  const clkClass = `clk${secondsLeft < 0 ? ' over' : secondsLeft <= 60 ? ' warn' : ''}`;

  const pgText = (idx: number) => `${String(idx + 1).padStart(2, '0')} / ${SIDANG_SLIDE_COUNT}`;

  return (
    <div
      ref={rootRef}
      className={`sidang-root${notesOn ? ' notes-on' : ''}${notesTall ? ' notes-tall' : ''}`}
    >
      {/* SVG Sprite */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <symbol id="i-target" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" fill="none" stroke="#fff" strokeWidth="2" />
            <circle cx="12" cy="12" r="5" fill="none" stroke="#FFC20E" strokeWidth="2" />
            <circle cx="12" cy="12" r="1.6" fill="#fff" />
          </symbol>
          <symbol id="i-clip" viewBox="0 0 24 24">
            <rect x="5" y="4" width="14" height="17" rx="2" fill="none" stroke="#fff" strokeWidth="2" />
            <rect x="9" y="2.5" width="6" height="3.5" rx="1" fill="#FFC20E" />
            <path d="M8.5 10h7M8.5 13.5h7M8.5 17h4.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          </symbol>
          <symbol id="i-bulb" viewBox="0 0 24 24">
            <path
              d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"
              fill="none"
              stroke="#fff"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <path d="M12 7v4" stroke="#FFC20E" strokeWidth="2" strokeLinecap="round" />
          </symbol>
          <symbol id="i-star" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="11" fill="#1E3A6E" />
            <path
              d="M12 5.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L12 15.3l-3.8 2 .7-4.3-3.1-3 4.3-.6z"
              fill="#fff"
            />
          </symbol>
        </defs>
      </svg>

      <div className="stage" ref={stageRef}>
        {/* 1 COVER */}
        <section className={`slide cover${cur === 0 ? ' on' : ''}`}>
          <div className="sl">
            <img className="logo" src="/sidang-tas/img/logo.png" alt="Logo Universitas Negeri Yogyakarta" />
            <div className="ttl">Ujian Akhir Tugas Akhir Skripsi</div>
            <h1>
              Pengembangan Web Simulator Z&#8209;80 Terintegrasi Asisten Kecerdasan Buatan sebagai
              Media Pembelajaran pada Mata Kuliah Sistem Mikroprosesor
            </h1>
            <div className="who">
              <div>
                <small>Disusun oleh</small>
                <b>Yusuf Syaifulloh</b>
                <span>NIM 21501241026</span>
              </div>
              <div>
                <small>Dosen pembimbing</small>
                <b>Dr. Drs. Mutaqin, M.Pd., M.T.</b>
                <span>NIP 19640405 199001 1 001</span>
              </div>
            </div>
            <div className="inst">
              Pendidikan Teknik Elektro · Fakultas Teknik · Universitas Negeri Yogyakarta · 2026
            </div>
            <div className="ftr" />
          </div>
        </section>

        {/* 2 LATAR BELAKANG */}
        <section className={`slide${cur === 1 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Latar Belakang</div>
            <div className="body" style={{ gap: '1.5cqw' }}>
              <div className="row">
                <div className="ico">
                  <svg>
                    <use href="#i-target" />
                  </svg>
                </div>
                <div>
                  <h3>Ideal</h3>
                  <p>
                    Sistem Mikroprosesor membutuhkan praktik intensif agar mahasiswa memahami
                    eksekusi instruksi, register, memori, dan stack, serta bisa berlatih mandiri di
                    luar laboratorium.
                  </p>
                </div>
                <div />
              </div>
              <div className="row">
                <div className="ico">
                  <svg>
                    <use href="#i-clip" />
                  </svg>
                </div>
                <div>
                  <h3>Kondisi Lapangan</h3>
                  <p>
                    Simulator Z-80 yang dipakai berbasis desktop, berlisensi <i>trial</i>, dan hanya
                    berjalan di Windows. Angket 30 mahasiswa PTE angkatan 2024:
                  </p>
                </div>
                <div className="stats">
                  <div className="stat">
                    <b data-c="94" data-s="%">94%</b>
                    <span>terganggu batas trial</span>
                  </div>
                  <div className="stat">
                    <b data-c="83" data-s="%">83%</b>
                    <span>sulit cari kesalahan kode</span>
                  </div>
                  <div className="stat">
                    <b data-c="70" data-s="%">70%</b>
                    <span>tak bisa latihan di luar lab</span>
                  </div>
                </div>
              </div>
              <div className="row">
                <div className="ico">
                  <svg>
                    <use href="#i-bulb" />
                  </svg>
                </div>
                <div>
                  <h3>Kesenjangan</h3>
                  <p>
                    Belum tersedia simulator Z-80 berbasis web dengan asisten AI yang memberi umpan
                    balik atas kode Assembly untuk belajar mandiri.
                  </p>
                </div>
                <div className="stats">
                  <div className="stat">
                    <b data-c="97" data-s="%">97%</b>
                    <span>butuh simulator gratis tanpa instalasi</span>
                  </div>
                  <div className="stat">
                    <b data-c="100" data-s="%">100%</b>
                    <span>butuh panduan &amp; asisten AI</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="pg">{pgText(1)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 3 RUMUSAN & TUJUAN */}
        <section className={`slide${cur === 2 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Rumusan &amp; Tujuan</div>
            <div className="body">
              <div className="cards">
                <div className="nc c1">
                  <div className="no">01</div>
                  <div className="bx">
                    <div className="q">
                      Bagaimana proses pengembangan Web Simulator Z-80 terintegrasi asisten
                      kecerdasan buatan?
                    </div>
                    <div className="a">
                      Mendeskripsikan proses pengembangan media dengan model ADDIE.
                    </div>
                  </div>
                </div>
                <div className="nc c2">
                  <div className="no">02</div>
                  <div className="bx">
                    <div className="q">
                      Bagaimana kelayakan media berdasarkan penilaian ahli materi dan ahli media?
                    </div>
                    <div className="a">
                      Mengetahui tingkat kelayakan media berdasarkan validasi ahli materi dan ahli
                      media.
                    </div>
                  </div>
                </div>
                <div className="nc c3">
                  <div className="no">03</div>
                  <div className="bx">
                    <div className="q">
                      Bagaimana tanggapan pengguna, yaitu dosen pengampu dan mahasiswa, terhadap
                      media?
                    </div>
                    <div className="a">
                      Mengetahui tanggapan dosen pengampu dan mahasiswa terhadap media.
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="pg">{pgText(2)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 4 KAJIAN TEORI */}
        <section className={`slide${cur === 3 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Kajian Teori &amp; Penelitian Relevan</div>
            <div className="body" style={{ gap: '1.4cqw' }}>
              <div className="kj">
                <div>
                  <h5>Enam pilar kajian teori</h5>
                  <div className="pil">
                    <div>
                      <b>Media Pembelajaran</b>
                      <span>Kerucut Pengalaman Edgar Dale: simulasi mendekati pengalaman langsung</span>
                    </div>
                    <div>
                      <b>Web Simulator</b>
                      <span>Tanpa instalasi, lintas sistem operasi dan perangkat</span>
                    </div>
                    <div>
                      <b>Mikroprosesor Z-80</b>
                      <span>Materi inti RPS di PTE; simulator mencakup Pertemuan 1–5</span>
                    </div>
                    <div>
                      <b>AI dalam Pembelajaran</b>
                      <span>Umpan balik kontekstual dan penjelas konsep</span>
                    </div>
                    <div>
                      <b>Aplikasi Web Modern</b>
                      <span>Single-page app, responsif, Progressive Web App</span>
                    </div>
                    <div>
                      <b>Kemandirian Belajar</b>
                      <span>Siklus SRL Zimmerman: perencanaan, kinerja, refleksi</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h5>Penelitian relevan (4 dari 8)</h5>
                  <table className="rv">
                    <thead>
                      <tr>
                        <th style={{ width: '27%' }}>Peneliti</th>
                        <th>Hasil utama</th>
                        <th style={{ width: '30%' }}>Relevansi</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Wahyudi &amp; Sabara (2022)</td>
                        <td>Media simulasi Wokwi model ADDIE sangat valid dan praktis</td>
                        <td>Simulator + ADDIE</td>
                      </tr>
                      <tr>
                        <td>Sahari &amp; Mahyudi (2022)</td>
                        <td>Z-80 cocok untuk pengenalan konsep mikroprosesor</td>
                        <td>Pemilihan Z-80</td>
                      </tr>
                      <tr>
                        <td>Budiarto et al. (2023)</td>
                        <td>Simulator digital meningkatkan kemandirian belajar</td>
                        <td>Simulator dan SRL</td>
                      </tr>
                      <tr>
                        <td>Kamil et al. (2025)</td>
                        <td>AI sebagai pemberi umpan balik dan penjelas konsep</td>
                        <td>AI sebagai asisten</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="inti">
                <div className="k">
                  <svg>
                    <use href="#i-star" />
                  </svg>
                  Posisi Penelitian
                </div>
                <p>
                  Penelitian terdahulu menguji simulator atau AI secara terpisah. Penelitian ini
                  memadukan <em>simulator Z-80 berbasis web</em> dengan{' '}
                  <em>umpan balik AI dua tahap</em> untuk mendukung belajar mandiri.
                </p>
              </div>
            </div>
            <div className="pg">{pgText(3)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 5 METODE PENELITIAN */}
        <section className={`slide${cur === 4 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Metode Penelitian</div>
            <div className="body" style={{ justifyContent: 'center' }}>
              <div className="grid6">
                <div className="box">
                  <h4>Jenis Penelitian</h4>
                  <ul>
                    <li>Research and Development (R&amp;D)</li>
                    <li>Model ADDIE (Branch, 2009)</li>
                  </ul>
                </div>
                <div className="box">
                  <h4>Subjek</h4>
                  <ul>
                    <li>2 ahli materi, 2 ahli media</li>
                    <li>1 dosen pengampu</li>
                    <li>30 mahasiswa PTE</li>
                  </ul>
                </div>
                <div className="box">
                  <h4>Tempat</h4>
                  <ul>
                    <li>Prodi Pendidikan Teknik Elektro FT UNY</li>
                    <li>Mata kuliah Sistem Mikroprosesor</li>
                  </ul>
                </div>
                <div className="box">
                  <h4>Instrumen</h4>
                  <ul>
                    <li>Angket validasi ahli</li>
                    <li>Angket respons pengguna</li>
                    <li>Likert 4 pilihan, 57 butir</li>
                  </ul>
                </div>
                <div className="box">
                  <h4>Analisis Data</h4>
                  <ul>
                    <li>Deskriptif kuantitatif</li>
                    <li>Sangat Layak jika &gt; 82%</li>
                    <li>Cronbach&apos;s Alpha</li>
                  </ul>
                </div>
                <div className="box">
                  <h4>Validitas Instrumen</h4>
                  <ul>
                    <li>Expert judgment</li>
                    <li>Validitas butir (r hitung)</li>
                    <li>Reliabilitas angket mahasiswa</li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="pg">{pgText(4)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 6 HASIL PENGEMBANGAN 1 */}
        <section className={`slide${cur === 5 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Hasil Pengembangan (1/2)</div>
            <div className="body" style={{ gap: '1.6cqw' }}>
              <div className="addie">
                <div className="st">
                  <b>
                    <i>A</i>Analysis
                  </b>
                  <p>Angket kebutuhan 30 mahasiswa, analisis materi RPS Pertemuan 1–5</p>
                </div>
                <div className="st">
                  <b>
                    <i>D</i>Design
                  </b>
                  <p>Rancangan antarmuka, alur belajar, umpan balik AI, dan mobile</p>
                </div>
                <div className="st">
                  <b>
                    <i>D</i>Develop
                  </b>
                  <p>Membangun produk, validasi 2 ahli materi dan 2 ahli media</p>
                </div>
                <div className="st">
                  <b>
                    <i>I</i>Implement
                  </b>
                  <p>Uji coba kepada 1 dosen pengampu dan 30 mahasiswa</p>
                </div>
                <div className="st">
                  <b>
                    <i>E</i>Evaluate
                  </b>
                  <p>Evaluasi formatif tiap tahap, menghasilkan 7 perbaikan</p>
                </div>
              </div>
              <div className="map">
                <div className="k">
                  <em>83%</em>sulit menemukan kesalahan logika kode
                </div>
                <div className="ar">→</div>
                <div className="f">
                  AI Code Review dua tahap: Engine Linter Internal + AI Deep Scan
                </div>

                <div className="k">
                  <em>94%</em>terganggu batasan simulator versi trial
                </div>
                <div className="ar">→</div>
                <div className="f">Simulator web gratis tanpa batas waktu penggunaan</div>

                <div className="k">
                  <em>70%</em>tidak dapat berlatih di luar laboratorium
                </div>
                <div className="ar">→</div>
                <div className="f">Tampilan responsif komputer dan ponsel, dukungan PWA</div>

                <div className="k">
                  <em>100%</em>butuh panduan materi dan asisten AI
                </div>
                <div className="ar">→</div>
                <div className="f">
                  Panel Materi Dasar, Buku Panduan, dan AI dalam satu aplikasi
                </div>

                <div className="k">
                  <em>97%</em>butuh simulator gratis tanpa instalasi
                </div>
                <div className="ar">→</div>
                <div className="f">Akses lewat peramban: z80-simulation.web.app</div>
              </div>
            </div>
            <div className="pg">{pgText(5)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 7 HASIL PENGEMBANGAN 2 */}
        <section className={`slide${cur === 6 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Hasil Pengembangan (2/2)</div>
            <div className="body" style={{ gap: '1.3cqw' }}>
              <div className="shots">
                <div className="shot">
                  <img
                    src="/sidang-tas/img/ui.jpg"
                    alt="Tampilan utama Web Simulator Z-80 di komputer"
                  />
                  <div className="cp">
                    <b>Satu layar:</b> editor Assembly, Load/Step/Run, CPU State dengan label bit
                    flag b7–b0, Memory Viewer
                  </div>
                </div>
                <div className="col2">
                  <div className="shot">
                    <img
                      src="/sidang-tas/img/ai.jpg"
                      alt="AI Code Review"
                      style={{ objectPosition: 'center top' }}
                    />
                    <div className="cp">
                      <b>AI Code Review:</b> Linter Internal (offline) → AI Deep Scan (opsional)
                    </div>
                  </div>
                  <div className="shot">
                    <img
                      src="/sidang-tas/img/mobile.jpg"
                      alt="Tampilan mobile"
                      style={{ objectPosition: 'center top' }}
                    />
                    <div className="cp">
                      <b>Mobile &amp; PWA:</b> Code, CPU, Memory, Log
                    </div>
                  </div>
                </div>
              </div>
              <div className="tags">
                <span>Memory Editor</span>
                <span>Stack Viewer</span>
                <span>Diagram aliran data CPU</span>
                <span>Panel Materi Dasar P1–P5</span>
                <span>Buku Panduan</span>
                <span>Save As &amp; Import</span>
                <span>
                  <b>z80-simulation.web.app</b>
                </span>
              </div>
            </div>
            <div className="pg">{pgText(6)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 8 REVISI PRODUK */}
        <section className={`slide${cur === 7 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Revisi Produk</div>
            <div className="body" style={{ justifyContent: 'center' }}>
              <table className="rv big">
                <thead>
                  <tr>
                    <th style={{ width: '15%' }}>Sumber</th>
                    <th style={{ width: '37%' }}>Saran</th>
                    <th>Revisi yang dilakukan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Ahli Materi 1</td>
                    <td>Penanda bit 0–7 pada register flag F</td>
                    <td>Label bit b7–b0 pada setiap flag dan nilai heksadesimal F ditampilkan</td>
                  </tr>
                  <tr>
                    <td>Ahli Materi 1</td>
                    <td>Panduan input data langsung di Memory Editor</td>
                    <td>Langkah input data di Memory Editor ditambahkan ke Buku Panduan</td>
                  </tr>
                  <tr>
                    <td>Ahli Media 1</td>
                    <td>Petunjuk dalam aplikasi saat eksekusi sebelum program dimuat</td>
                    <td>Notifikasi pop-up saat Run atau Step ditekan sebelum program dimuat</td>
                  </tr>
                  <tr>
                    <td>Dosen Pengampu</td>
                    <td>Sintaks program sesuai aturan Z-80</td>
                    <td>
                      Parser diperbaiki: operand 8-bit, ORG, label, jangkauan JR/DJNZ, pengalamatan
                      terindeks
                    </td>
                  </tr>
                  <tr>
                    <td>Dosen Pengampu</td>
                    <td>Menu Export diganti Save</td>
                    <td>Menjadi Save As dengan pilihan lokasi penyimpanan</td>
                  </tr>
                  <tr>
                    <td>Mahasiswa</td>
                    <td>Panduan ikon untuk tampilan Android</td>
                    <td>Bab Panduan Ikon Tampilan Android di Buku Panduan</td>
                  </tr>
                  <tr>
                    <td>Mahasiswa</td>
                    <td>Optimalkan tampilan visual</td>
                    <td>
                      Tombol mobile diberi label, area sentuh diperbesar, halaman aktif diperjelas
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="pg">{pgText(7)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 9 KELAYAKAN MENURUT AHLI */}
        <section className={`slide${cur === 8 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Kelayakan Menurut Ahli</div>
            <div className="body" style={{ gap: '1.4cqw' }}>
              <div className="duo">
                <BarChart
                  title="Ahli Materi"
                  subtitle="2 validator · 14 butir"
                  total={99.11}
                  color="blue"
                  rows={[
                    ['Kesesuaian Materi', 100],
                    ['Kebenaran Isi', 95.83],
                    ['Kedalaman Materi', 100],
                    ['Aspek Pembelajaran', 100],
                    ['Bahasa', 100],
                  ]}
                />
                <BarChart
                  title="Ahli Media"
                  subtitle="2 validator · 16 butir"
                  total={89.06}
                  color="blue"
                  rows={[
                    ['Tampilan', 90.63],
                    ['Pemrograman', 91.67],
                    ['Kemudahan Penggunaan', 75],
                    ['Kualitas Teknis', 95.83],
                    ['Aksesibilitas', 91.67],
                  ]}
                />
              </div>
              <div className="inti">
                <div className="k">
                  <svg>
                    <use href="#i-star" />
                  </svg>
                  Inti Hasil
                </div>
                <p>
                  Keduanya <em>Sangat Layak</em> (&gt; 82%). Aspek terendah: kemudahan penggunaan
                  (75%, Layak), karena petunjuk belum muncul langsung di dalam aplikasi.
                </p>
              </div>
            </div>
            <div className="pg">{pgText(8)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 10 TANGGAPAN PENGGUNA */}
        <section className={`slide${cur === 9 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Tanggapan Pengguna</div>
            <div className="body" style={{ gap: '1.4cqw' }}>
              <div className="duo">
                <BarChart
                  title="Dosen Pengampu"
                  subtitle="1 dosen · 12 butir"
                  total={89.58}
                  color="green"
                  rows={[
                    ['Kebermanfaatan Pembelajaran', 100],
                    ['Kualitas Materi & Fitur', 83.33],
                    ['Aksesibilitas & Kepraktisan', 91.67],
                    ['Penerimaan Keseluruhan', 83.33],
                  ]}
                />
                <BarChart
                  title="Mahasiswa"
                  subtitle="30 mahasiswa · 15 butir"
                  total={88.28}
                  color="green"
                  rows={[
                    ['Kemudahan Penggunaan', 88.61],
                    ['Tampilan', 88.61],
                    ['Keber\u00ADmanfaatan', 88.33],
                    ['Materi', 86.67],
                    ['Kemandirian Belajar', 89.17],
                  ]}
                />
              </div>
              <div className="inti">
                <div className="k">
                  <svg>
                    <use href="#i-star" />
                  </svg>
                  Inti Hasil
                </div>
                <p>
                  Keduanya <em>Sangat Layak</em>. Sebaran mahasiswa: 20 Sangat Layak, 9 Layak, 1
                  Tidak Layak. Angket valid (r = 0,584–0,806) dan reliabel (α = 0,944). Rerata empat
                  sumber <em>91,51%</em>.
                </p>
              </div>
            </div>
            <div className="pg">{pgText(9)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 11 PEMBAHASAN */}
        <section className={`slide${cur === 10 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Pembahasan</div>
            <div className="body">
              <div className="cards">
                <div className="nc c1">
                  <div className="no">1</div>
                  <div className="bx">
                    <div className="h">Visualisasi menjadi temuan terkuat</div>
                    <div className="t">
                      Eksekusi, register, dan memori dinilai sangat baik oleh keempat sumber
                      (87,50–100%).
                    </div>
                    <div className="why">
                      <b>Mengapa:</b> simulasi memberi pengalaman mendekati langsung (Kerucut Edgar
                      Dale), membuat konsep abstrak terlihat.
                    </div>
                  </div>
                </div>
                <div className="nc c2">
                  <div className="no">2</div>
                  <div className="bx">
                    <div className="h">Alur penggunaan paling perlu diperjelas</div>
                    <div className="t">
                      Ahli media dan dosen 75%, mahasiswa 86,67–89,17%.
                    </div>
                    <div className="why">
                      <b>Mengapa:</b> ahli menilai sebagai pengguna baru; sebagian mahasiswa
                      kemungkinan memakai versi yang sudah direvisi.
                    </div>
                  </div>
                </div>
                <div className="nc c3">
                  <div className="no">3</div>
                  <div className="bx">
                    <div className="h">Persepsi AI berbeda</div>
                    <div className="t">Mahasiswa 90,83%, dosen pengampu 75%.</div>
                    <div className="why">
                      <b>Mengapa:</b> mahasiswa menilai manfaat langsung, dosen menilai dampak
                      pedagogis dan risiko ketergantungan pada AI.
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="pg">{pgText(10)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 12 SIMPULAN & SARAN */}
        <section className={`slide${cur === 11 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Simpulan &amp; Saran</div>
            <div className="body" style={{ gap: '1.5cqw' }}>
              <div className="cards sm" style={{ marginBlock: 0 }}>
                <div className="nc c1">
                  <div className="no">1</div>
                  <div className="bx">
                    <div className="t">
                      Dikembangkan melalui <b>lima tahap ADDIE</b> menjadi simulator web dengan
                      editor, eksekusi step-by-step, visualisasi register dan memori, Panel Materi,
                      dan AI dua tahap; evaluasi menghasilkan tujuh perbaikan.
                    </div>
                  </div>
                </div>
                <div className="nc c2">
                  <div className="no">2</div>
                  <div className="bx">
                    <div className="t">
                      <b>Sangat layak</b> menurut ahli materi (99,11%) dan ahli media (89,06%).
                      Kemudahan penggunaan paling perlu ditingkatkan.
                    </div>
                  </div>
                </div>
                <div className="nc c3">
                  <div className="no">3</div>
                  <div className="bx">
                    <div className="t">
                      Tanggapan <b>sangat baik</b>: dosen 89,58% dan mahasiswa 88,28%. Paling
                      membantu kemandirian belajar; panduan materi dapat diperkaya.
                    </div>
                  </div>
                </div>
              </div>
              <div className="band">
                <h4>Saran</h4>
              </div>
              <div className="sar">
                <div>
                  <b>Mahasiswa</b>
                  Berlatih di luar jam praktikum; gunakan Linter Internal dulu, AI Deep Scan setelah
                  mencoba memperbaiki sendiri.
                </div>
                <div>
                  <b>Pengembang</b>
                  Tambah materi antarmuka (PPI 8255, PIO Z-80, seven-segment) dan tur panduan
                  interaktif.
                </div>
                <div>
                  <b>Peneliti selanjutnya</b>
                  Uji efektivitas terhadap hasil belajar dengan kuasi-eksperimen, observasi, dan log
                  penggunaan.
                </div>
              </div>
            </div>
            <div className="pg">{pgText(11)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 13 PENUTUP */}
        <section className={`slide close${cur === 12 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Terima Kasih</div>
            <p>Mohon masukan, saran, dan pertanyaan</p>
            <div className="url">z80-simulation.web.app</div>
            <div className="nm">Yusuf Syaifulloh · 21501241026</div>
            <div className="ftr" />
          </div>
        </section>
      </div>

      {/* Navigasi Slide */}
      <nav className="ctl" aria-label="Navigasi slide">
        <button
          type="button"
          onClick={() => showSlide(cur - 1)}
          aria-label="Slide sebelumnya"
          disabled={cur === 0}
        >
          ←
        </button>
        <span className="cnt">
          {cur + 1} / {SIDANG_SLIDE_COUNT}
        </span>
        <button
          type="button"
          onClick={() => showSlide(cur + 1)}
          aria-label="Slide berikutnya"
          disabled={cur === SIDANG_SLIDE_COUNT - 1}
        >
          →
        </button>
        <button type="button" onClick={toggleFullscreen}>
          Layar penuh
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          title="Cetak semua slide atau simpan sebagai PDF (P)"
        >
          <Printer size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          Print PDF
        </button>
        <button
          type="button"
          className={notesOn ? 'active' : ''}
          onClick={() => setNotesOn((prev) => !prev)}
        >
          Naskah (N){isDirty ? ' ●' : ''}
        </button>
        <span
          className={clkClass}
          onClick={resetTimer}
          title="Klik untuk reset timer (T untuk mulai)"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              resetTimer();
            }
          }}
        >
          {clkText}
        </span>
        <span className="hint">← → spasi · N naskah · T timer · P print · simpan otomatis</span>
      </nav>

      {/* Panel Naskah Editable + Simpan */}
      <div className="notes-panel" aria-live="polite">
        <div className="notes-bar">
          <div className="notes-meta">
            <span className="slide-badge">
              Slide {cur + 1} · {SLIDE_TITLES[cur]}
            </span>
            <label className="time-wrap">
              target
              <input
                type="text"
                className="time-input"
                value={times[cur] ?? ''}
                onChange={(e) => handleTimeChange(e.target.value)}
                aria-label="Target durasi slide"
                placeholder="0:30"
              />
            </label>
            <span className="total-time">Total {totalTargetText}</span>
          </div>

          <div className="notes-actions">
            <span
              className={`notes-status${isDirty ? ' dirty' : cloudSynced ? ' saved' : ''}`}
              title={saveMessage}
            >
              {saving ? (
                'Menyimpan…'
              ) : isDirty ? (
                'Menunggu simpan…'
              ) : (
                <>
                  <Check size={12} /> {saveMessage}
                </>
              )}
            </span>

            <button
              type="button"
              className={`notes-btn${isDirty ? ' primary' : ''}`}
              onClick={handleSave}
              disabled={saving}
              title="Naskah tersimpan otomatis. Tombol ini untuk menyimpan langsung tanpa menunggu (Ctrl+S)."
            >
              <Save size={13} />
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>

            {isAdmin ? (
              <span
                className="notes-btn cloud-on"
                title={`Terhubung ke Cloud sebagai ${user?.email}`}
              >
                <Cloud size={13} /> Cloud
              </span>
            ) : (
              <button
                type="button"
                className="notes-btn"
                onClick={handleCloudLogin}
                title="Login Google peneliti agar naskah tersimpan di Cloud & sinkron lintas perangkat"
              >
                <CloudOff size={13} /> Login Cloud
              </button>
            )}

            <button
              type="button"
              className="notes-btn"
              onClick={handleDownloadTxt}
              title="Unduh seluruh naskah Slide 1–13 ke file .txt"
            >
              <Download size={13} /> .txt
            </button>

            <button
              type="button"
              className={`notes-btn${confirmReset ? ' danger' : ''}`}
              onClick={handleResetSlide}
              title="Kembalikan naskah slide ini ke teks bawaan"
            >
              <RotateCcw size={13} />
              {confirmReset ? 'Yakin reset?' : 'Reset'}
            </button>

            <button
              type="button"
              className="notes-btn"
              onClick={() => setNotesTall((prev) => !prev)}
              title={notesTall ? 'Perkecil area naskah' : 'Perbesar area naskah'}
              aria-label={notesTall ? 'Perkecil area naskah' : 'Perbesar area naskah'}
            >
              {notesTall ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
          </div>
        </div>

        <textarea
          className="notes-editor"
          value={notes[cur] ?? ''}
          onChange={(e) => handleNoteChange(e.target.value)}
          placeholder="Tulis naskah presentasi untuk slide ini..."
          aria-label={`Naskah Slide ${cur + 1}`}
          spellCheck={false}
        />

        <div className="notes-foot">
          <span>
            Klik teks untuk edit · <b>tersimpan otomatis</b> · <b>Esc</b> keluar edit agar panah ← →
            aktif lagi
          </span>
          <span>{wordCount} kata</span>
        </div>
      </div>
    </div>
  );
};

export default SidangTasPage;
