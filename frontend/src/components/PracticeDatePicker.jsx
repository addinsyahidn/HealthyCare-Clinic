import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { dayValueOfDate } from "../utils/days.js";
import { formatDate } from "../utils/format.js";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function toDateStr(year, monthIndex, day) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

function monthKey(dateStr) {
  return dateStr.slice(0, 7); // "YYYY-MM"
}

function parseMonth(dateStr) {
  const [year, month] = dateStr.split("-").map(Number);
  return { year, monthIndex: month - 1 };
}

// Pemilih tanggal kalender: tanggal yang lewat, di luar batas, atau bukan hari praktik dokter
// otomatis dinonaktifkan (abu-abu) dan tidak dapat diklik.
export default function PracticeDatePicker({
  id,
  value,
  onChange,
  min,
  max,
  practiceDayValues = [],
  disabled = false,
  error = false,
}) {
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);

  const initialMonth = parseMonth(value || min);
  const [view, setView] = useState(initialMonth);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function toggleOpen() {
    if (disabled) return;
    if (!open) {
      setView(parseMonth(value || min));
    }
    setOpen((prev) => !prev);
  }

  const practiceSet = useMemo(() => new Set(practiceDayValues), [practiceDayValues]);

  const monthLabel = new Date(view.year, view.monthIndex, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const currentMonthStr = `${view.year}-${String(view.monthIndex + 1).padStart(2, "0")}`;
  const canGoPrev = currentMonthStr > monthKey(min);
  const canGoNext = currentMonthStr < monthKey(max);

  function shiftMonth(delta) {
    const d = new Date(view.year, view.monthIndex + delta, 1);
    setView({ year: d.getFullYear(), monthIndex: d.getMonth() });
  }

  const firstDayOffset = (new Date(view.year, view.monthIndex, 1).getDay() + 6) % 7; // 0 = Sen
  const daysInMonth = new Date(view.year, view.monthIndex + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = toDateStr(view.year, view.monthIndex, day);
    const inRange = dateStr >= min && dateStr <= max;
    const isPracticeDay = practiceSet.has(dayValueOfDate(dateStr));
    cells.push({
      day,
      dateStr,
      enabled: inRange && isPracticeDay,
      inRange,
      isPracticeDay,
    });
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={toggleOpen}
        className={`input flex items-center justify-between text-left ${
          error ? "input-error" : ""
        } ${disabled ? "user-input-readonly" : ""}`}
      >
        <span className={value ? "text-slate-800" : "text-slate-400"}>
          {disabled
            ? "Pilih dokter terlebih dahulu"
            : value
              ? formatDate(value)
              : "-- Pilih tanggal kunjungan --"}
        </span>
        <Calendar size={18} className="text-slate-500 shrink-0" aria-hidden="true" />
      </button>

      {open && !disabled && (
        <div
          role="dialog"
          aria-label="Kalender tanggal praktik dokter"
          className="absolute left-0 z-30 mt-2 w-full max-w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-xl"
        >
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={() => shiftMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-sm font-bold text-slate-800 capitalize">{monthLabel}</span>
            <button
              type="button"
              disabled={!canGoNext}
              onClick={() => shiftMonth(1)}
              aria-label="Bulan berikutnya"
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500 mb-1">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {cells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;

              const selected = cell.dateStr === value;
              const isToday = cell.dateStr === min;
              const title = !cell.inRange
                ? "Tanggal di luar rentang pemesanan"
                : !cell.isPracticeDay
                  ? "Dokter tidak praktik pada hari ini"
                  : formatDate(cell.dateStr);

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  disabled={!cell.enabled}
                  title={title}
                  aria-label={title}
                  aria-pressed={selected}
                  onClick={() => {
                    onChange(cell.dateStr);
                    setOpen(false);
                  }}
                  className={`h-9 rounded-lg font-medium transition-colors ${
                    selected
                      ? "bg-brand text-white hover:bg-brand-dark"
                      : cell.enabled
                        ? `text-slate-700 hover:bg-sky-50 hover:text-brand ${
                            isToday ? "ring-1 ring-brand/50" : ""
                          }`
                        : "bg-slate-100 text-slate-300 cursor-not-allowed"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Tanggal berwarna abu-abu berada di luar jadwal praktik dokter atau sudah lewat.
          </p>
        </div>
      )}
    </div>
  );
}
