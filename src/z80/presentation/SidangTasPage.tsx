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

const STORAGE_KEY = 'z80_sidang_tas_notes_v2';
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

/** Enam topik kajian teori (Bab II) beserta sumber dan tahunnya. */
const KAJIAN_TEORI: { judul: string; isi: string; sumber: string }[] = [
  {
    judul: 'Media Pembelajaran',
    isi: 'Fungsi atensi, afektif, kognitif, kompensatoris. Kerucut Edgar Dale: simulasi tergolong pengalaman yang konkret.',
    sumber: 'Silahuddin (2022); Nurfadhillah (2021); Aghni (2018); Walker & Hess dalam Arsyad (2017)',
  },
  {
    judul: 'Web Simulator sebagai Media Pembelajaran',
    isi: 'Meniru sistem nyata lewat peramban: tanpa instalasi, lintas perangkat, umpan balik real-time.',
    sumber: 'Chon dkk. (2018); Wahyudi & Sabara (2022)',
  },
  {
    judul: 'Mata Kuliah Sistem Mikroprosesor',
    isi: 'Z-80 8-bit, 158 instruksi. Tantangan: konsep abstrak, kit MPF-1 terbatas, debugging sulit.',
    sumber: "Zilog (2016); Fathia, Hanafi, & Rif'an (2018); Permata & Irwanto (2022)",
  },
  {
    judul: 'Kecerdasan Buatan dalam Pembelajaran',
    isi: 'Umpan balik cepat dan personal, tetapi berisiko ketergantungan; AI diposisikan sebagai pendamping.',
    sumber: 'Rifky (2024); Kamil, Miranda, & Setiawan (2025); Firdaus dkk. (2025)',
  },
  {
    judul: 'Pengembangan Aplikasi Web Modern',
    isi: 'Interaktif, multimedia, lintas perangkat; PWA dapat dipasang dan berjalan offline.',
    sumber: 'Fasa & Purwanti (2023); Wahyudi & Sabara (2022); Permata & Irwanto (2022)',
  },
  {
    judul: 'Kemandirian Belajar Mahasiswa',
    isi: 'Self-regulated learning: merencanakan, melaksanakan, merefleksikan; didukung media berumpan balik langsung.',
    sumber: 'Tsusayya, Umaroh, & Imawati (2023); Afrida dkk. (2025)',
  },
];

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
            <div className="ttl">Kajian Teori</div>
            <div className="body" style={{ gap: '1.2cqw' }}>
              <div className="kt">
                {KAJIAN_TEORI.map((k, i) => (
                  <div className="kt-c" key={k.judul}>
                    <div className="kt-n">{i + 1}</div>
                    <div>
                      <b>{k.judul}</b>
                      <p>{k.isi}</p>
                      <span className="src">{k.sumber}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="inti">
                <div className="k">
                  <svg>
                    <use href="#i-star" />
                  </svg>
                  Benang Merah
                </div>
                <p>
                  Simulasi membuat konsep Z-80 yang abstrak <em>terlihat</em>, web membuatnya{' '}
                  <em>bisa diakses di mana saja</em>, dan AI dua tahap mendukung{' '}
                  <em>belajar mandiri</em> tanpa menggantikan proses berpikir.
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
            <div className="body" style={{ gap: '1.3cqw' }}>
              <div className="grid6 tight">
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
                  <h4>Tempat &amp; Waktu</h4>
                  <ul>
                    <li>Prodi Pendidikan Teknik Elektro FT UNY, Karangmalang</li>
                    <li>April – Oktober 2026</li>
                  </ul>
                </div>
                <div className="box">
                  <h4>Instrumen</h4>
                  <ul>
                    <li>4 angket, total 57 butir</li>
                    <li>Likert 4 pilihan</li>
                    <li>Diisi daring di dalam aplikasi</li>
                  </ul>
                </div>
                <div className="box">
                  <h4>Analisis Data</h4>
                  <ul>
                    <li>Deskriptif kuantitatif &amp; kualitatif</li>
                    <li>Sangat Layak jika &gt; 82%</li>
                  </ul>
                </div>
                <div className="box">
                  <h4>Validitas &amp; Reliabilitas</h4>
                  <ul>
                    <li>Expert judgment: Prof. Dr. Edy Supriyadi, M.Pd.</li>
                    <li>r hitung 0,584–0,806 &gt; r tabel 0,361</li>
                    <li>Cronbach&apos;s α = 0,944 (Sangat Reliabel)</li>
                  </ul>
                </div>
              </div>
              <div className="tl">
                <div>
                  <b>April</b>Analisis kebutuhan (angket 30 mahasiswa)
                </div>
                <div>
                  <b>7 Juli</b>Validasi instrumen
                </div>
                <div>
                  <b>5 Agu – 7 Sep</b>Validasi ahli &amp; revisi produk
                </div>
                <div>
                  <b>10 Agu – 8 Okt</b>Respons dosen (7 Sep) &amp; mahasiswa
                </div>
                <div>
                  <b>Oktober</b>Analisis data &amp; laporan
                </div>
              </div>
            </div>
            <div className="pg">{pgText(4)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 6 HASIL PENGEMBANGAN 1/5 - ADDIE */}
        <section className={`slide${cur === 5 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Hasil Pengembangan (1/5)</div>
            <div className="sub">Proses ADDIE</div>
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

        {/* 7 HASIL PENGEMBANGAN 2/5 - TAMPILAN WEB */}
        <section className={`slide${cur === 6 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Hasil Pengembangan (2/5)</div>
            <div className="sub">Tampilan Web</div>
            <div className="body">
              <div className="hp">
                <div className="shot">
                  <img
                    src="/sidang-tas/img/web-full.jpg"
                    alt="Tampilan lengkap Web Simulator Z-80 di komputer"
                  />
                </div>
                <div className="pts">
                  <div>
                    <i>1</i>
                    <span>
                      <b>Editor Assembly Z-80</b>Syntax highlight, beberapa tab file, contoh
                      program
                    </span>
                  </div>
                  <div>
                    <i>2</i>
                    <span>
                      <b>Load · Step · Run</b>Jalankan sekaligus atau satu instruksi demi satu
                    </span>
                  </div>
                  <div>
                    <i>3</i>
                    <span>
                      <b>CPU State real-time</b>Register utama &amp; alternatif, flag per bit
                      b7–b0, siklus
                    </span>
                  </div>
                  <div>
                    <i>4</i>
                    <span>
                      <b>Execution Log</b>Riwayat setiap instruksi yang dieksekusi
                    </span>
                  </div>
                  <div>
                    <i>5</i>
                    <span>
                      <b>Memory Editor · Watch · Stack</b>Isi memori, pantauan alamat, dan stack
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="pg">{pgText(6)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 8 HASIL PENGEMBANGAN 3/5 - AI ANALYZER */}
        <section className={`slide${cur === 7 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Hasil Pengembangan (3/5)</div>
            <div className="sub">AI Analyzer</div>
            <div className="body">
              <div className="hp ai">
                <div className="flow2">
                  <div className="stg">
                    <small>Tahap 1 · offline di browser</small>
                    <h4>Engine Linter Internal</h4>
                    <ul>
                      <li>Mendeteksi infinite loop, dead code, HALT yang hilang</li>
                      <li>Skor kesehatan kode 0–100 dan saran perbaikan</li>
                      <li>Tanpa internet, hasil instan</li>
                    </ul>
                  </div>
                  <div className="down">↓ jika masih bingung (opsional)</div>
                  <div className="stg two">
                    <small>Tahap 2 · Gemini API</small>
                    <h4>AI Deep Scan</h4>
                    <ul>
                      <li>Penjelasan naratif dalam Bahasa Indonesia</li>
                      <li>Apa yang salah, mengapa, dan cara memperbaikinya</li>
                    </ul>
                  </div>
                  <div className="inti">
                    <div className="k">
                      <svg>
                        <use href="#i-bulb" />
                      </svg>
                      Prinsip
                    </div>
                    <p>
                      Mahasiswa <em>mencoba dulu</em>; AI sebagai pendamping, bukan pengganti
                      berpikir.
                    </p>
                  </div>
                </div>
                <div className="shot">
                  <img
                    src="/sidang-tas/img/ai-linter.jpg"
                    alt="AI Code Review mendeteksi infinite loop"
                  />
                </div>
              </div>
            </div>
            <div className="pg">{pgText(7)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 9 HASIL PENGEMBANGAN 4/5 - MOBILE */}
        <section className={`slide${cur === 8 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Hasil Pengembangan (4/5)</div>
            <div className="sub">Tampilan Mobile</div>
            <div className="body">
              <div className="phones">
                <div className="phone">
                  <img src="/sidang-tas/img/m-code.jpg" alt="Tampilan mobile: Code" />
                  <span>Code</span>
                </div>
                <div className="phone">
                  <img src="/sidang-tas/img/m-cpu.jpg" alt="Tampilan mobile: CPU" />
                  <span>CPU</span>
                </div>
                <div className="phone">
                  <img src="/sidang-tas/img/m-log.jpg" alt="Tampilan mobile: Log" />
                  <span>Log</span>
                </div>
                <div className="pts">
                  <div>
                    <i>1</i>
                    <span>
                      <b>Responsif</b>Panel dipisah per tab: Code, CPU, Memory, Log
                    </span>
                  </div>
                  <div>
                    <i>2</i>
                    <span>
                      <b>Kontrol selalu terlihat</b>Load, Step, Run, Reset di bagian bawah
                    </span>
                  </div>
                  <div>
                    <i>3</i>
                    <span>
                      <b>PWA</b>Bisa dipasang seperti aplikasi dan dipakai offline
                    </span>
                  </div>
                  <div>
                    <i>4</i>
                    <span>
                      <b>Panduan Ikon Android</b>Di Buku Panduan, untuk pengguna HP
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="pg">{pgText(8)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 10 HASIL PENGEMBANGAN 5/5 - PRODUK AKHIR (GABUNGAN) */}
        <section className={`slide${cur === 9 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Hasil Pengembangan (5/5)</div>
            <div className="sub">Produk Akhir</div>
            <div className="body" style={{ gap: '1.2cqw' }}>
              <div className="trio">
                <div className="shot">
                  <img src="/sidang-tas/img/web-full.jpg" alt="Tampilan web" />
                  <div className="cp">
                    <b>Web:</b> editor, eksekusi step-by-step, register &amp; memori
                  </div>
                </div>
                <div className="shot">
                  <img
                    src="/sidang-tas/img/ai-linter.jpg"
                    alt="AI Analyzer"
                    style={{ objectPosition: 'center top' }}
                  />
                  <div className="cp">
                    <b>AI Analyzer:</b> Linter Internal → AI Deep Scan
                  </div>
                </div>
                <div className="shot">
                  <img
                    src="/sidang-tas/img/m-code.jpg"
                    alt="Tampilan mobile"
                    style={{ objectPosition: 'center top' }}
                  />
                  <div className="cp">
                    <b>Mobile &amp; PWA</b>
                  </div>
                </div>
              </div>
              <div className="band">
                <h4>Sudah termasuk perbaikan dari 7 saran validator &amp; pengguna</h4>
                <div className="chips">
                  <div>
                    <i>Ahli materi</i>Label bit b7–b0 pada flag F
                  </div>
                  <div>
                    <i>Ahli materi</i>Panduan input data di Memory Editor
                  </div>
                  <div>
                    <i>Ahli media</i>Notifikasi Run/Step sebelum program di-Load
                  </div>
                  <div>
                    <i>Dosen pengampu</i>Sintaks disesuaikan aturan Z-80
                  </div>
                  <div>
                    <i>Dosen pengampu</i>Menu Export menjadi Save As
                  </div>
                  <div>
                    <i>Mahasiswa</i>Panduan Ikon Tampilan Android
                  </div>
                  <div>
                    <i>Mahasiswa</i>Tombol mobile berlabel, area sentuh lebih besar
                  </div>
                  <div>
                    <i>Akses</i>
                    <b>z80-simulation.web.app</b>
                  </div>
                </div>
              </div>
            </div>
            <div className="pg">{pgText(9)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 11 KELAYAKAN MENURUT AHLI */}
        <section className={`slide${cur === 10 ? ' on' : ''}`}>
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
            <div className="pg">{pgText(10)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 12 TANGGAPAN PENGGUNA (pembahasan disampaikan di naskah) */}
        <section className={`slide${cur === 11 ? ' on' : ''}`}>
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
                    ['Keber­manfaatan', 88.33],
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
                  Tidak Layak. Rerata empat sumber <em>91,51%</em>.
                </p>
              </div>
            </div>
            <div className="pg">{pgText(11)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 13 SIMPULAN & SARAN */}
        <section className={`slide${cur === 12 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Simpulan &amp; Saran</div>
            <div className="body" style={{ gap: '1.3cqw' }}>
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
                <h4>Saran (dari keterbatasan penelitian)</h4>
              </div>
              <div className="sar four">
                <div>
                  <b>Uji efektivitas</b>
                  Kuasi-eksperimen dengan pretest–posttest dan kelompok pembanding.
                  <small>Keterbatasan: hasil belajar belum diukur</small>
                </div>
                <div>
                  <b>Lengkapi data angket</b>
                  Observasi, log penggunaan fitur, dan tugas debugging tanpa AI.
                  <small>Keterbatasan: data hanya berupa persepsi</small>
                </div>
                <div>
                  <b>Uji ketepatan AI</b>
                  Program uji yang kesalahannya diketahui, dinilai ahli materi.
                  <small>Keterbatasan: akurasi AI Deep Scan belum diuji</small>
                </div>
                <div>
                  <b>Libatkan pengguna lebih awal</b>
                  Uji coba perorangan &amp; kelompok kecil; bekukan versi produk.
                  <small>Keterbatasan: pengguna dilibatkan setelah validasi</small>
                </div>
              </div>
            </div>
            <div className="pg">{pgText(12)}</div>
            <div className="ftr" />
          </div>
        </section>

        {/* 14 PENUTUP */}
        <section className={`slide close${cur === 13 ? ' on' : ''}`}>
          <div className="sl">
            <SlideHeader />
            <div className="ttl">Terima Kasih</div>
            <p>Mohon masukan, saran, dan pertanyaan</p>
            <a
              className="url"
              href="/?panduan"
              target="_blank"
              rel="noopener"
              title="Buka Web Simulator Z-80 di tab baru"
            >
              z80-simulation.web.app
            </a>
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
