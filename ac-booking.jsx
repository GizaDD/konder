import { useState, useEffect, useCallback } from "react";

const DEPARTMENTS = [
  { id: "dev", name: "Развитие", emoji: "🚀", color: "#FF6B35", unlimited: true },
  { id: "fin", name: "Фин. отдел", emoji: "💰", color: "#2EC4B6" },
  { id: "contract", name: "Контракт/Тендер", emoji: "📋", color: "#E71D36" },
  { id: "hr", name: "HR", emoji: "👥", color: "#7B2CBF" },
  { id: "tech", name: "Тех отдел", emoji: "⚙️", color: "#0077B6" },
];

const TIME_SLOTS = [];
for (let h = 8; h < 18; h++) {
  TIME_SLOTS.push(`${String(h).padStart(2, "0")}:00`);
}

const STORAGE_KEY = "ac_bookings_v2";

function getToday() {
  const d = new Date();
  return d.toISOString().split("T")[0];
}

function getWeekDays(offset = 0) {
  const days = [];
  const today = new Date();
  today.setDate(today.getDate() + offset * 7);
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
  for (let i = 0; i < 5; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(d.toISOString().split("T")[0]);
  }
  return days;
}

function formatDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const days = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const months = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  return { day: days[d.getDay()], date: d.getDate(), month: months[d.getMonth()] };
}

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

export default function ACBooking() {
  const [bookings, setBookings] = useState(loadBookings);
  const [selectedDept, setSelectedDept] = useState(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [toast, setToast] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const weekDays = getWeekDays(weekOffset);
  const today = getToday();

  useEffect(() => {
    saveBookings(bookings);
  }, [bookings]);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  }, []);

  const getBooking = (date, time) => {
    const key = `${date}_${time}`;
    return bookings[key] || null;
  };

  const getDeptHoursOnDate = (deptId, date) => {
    let count = 0;
    TIME_SLOTS.forEach((t) => {
      const b = getBooking(date, t);
      if (b && b.dept === deptId) count++;
    });
    return count;
  };

  const handleSlotClick = (date, time) => {
    if (date < today) return;
    const key = `${date}_${time}`;
    const existing = bookings[key];

    if (existing) {
      setConfirmDelete({ key, date, time, dept: existing.dept });
      return;
    }

    if (!selectedDept) {
      showToast("Сначала выберите отдел ↑", "warn");
      return;
    }

    const deptInfo = getDept(selectedDept);
    if (!deptInfo.unlimited && getDeptHoursOnDate(selectedDept, date) >= 2) {
      showToast("Макс. 2 часа в день на отдел!", "error");
      return;
    }

    setBookings((prev) => ({
      ...prev,
      [key]: { dept: selectedDept, bookedAt: Date.now() },
    }));
    showToast("Забронировано ✓");
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    setBookings((prev) => {
      const next = { ...prev };
      delete next[confirmDelete.key];
      return next;
    });
    setConfirmDelete(null);
    showToast("Бронь снята");
  };

  const getDept = (id) => DEPARTMENTS.find((d) => d.id === id);

  const todayStats = DEPARTMENTS.map((d) => ({
    ...d,
    hours: getDeptHoursOnDate(d.id, today),
  }));

  return (
    <div style={styles.root}>
      {/* BG pattern */}
      <div style={styles.bgPattern} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logoRow}>
            <div style={styles.logoIcon}>❄️</div>
            <div>
              <h1 style={styles.title}>Кондер</h1>
              <p style={styles.subtitle}>Бронирование кондиционера</p>
            </div>
          </div>
          <div style={styles.rulesChip}>
            <span style={{ fontSize: 14 }}>⏱</span> Макс. 2 ч/день на отдел
          </div>
        </div>
      </header>

      {/* Department picker */}
      <section style={styles.section}>
        <p style={styles.sectionLabel}>Выберите ваш отдел</p>
        <div style={styles.deptGrid}>
          {DEPARTMENTS.map((d) => {
            const active = selectedDept === d.id;
            return (
              <button
                key={d.id}
                onClick={() => setSelectedDept(d.id)}
                style={{
                  ...styles.deptBtn,
                  background: active ? d.color : "rgba(255,255,255,0.06)",
                  borderColor: active ? d.color : "rgba(255,255,255,0.1)",
                  color: active ? "#fff" : "rgba(255,255,255,0.7)",
                  transform: active ? "scale(1.03)" : "scale(1)",
                  boxShadow: active ? `0 4px 20px ${d.color}44` : "none",
                }}
              >
                <span style={{ fontSize: 22 }}>{d.emoji}</span>
                <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: "0.02em" }}>{d.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Today stats */}
      <section style={styles.section}>
        <p style={styles.sectionLabel}>Сегодня занято</p>
        <div style={styles.statsRow}>
          {todayStats.map((d) => (
            <div key={d.id} style={styles.statCard}>
              <div style={{ ...styles.statBar, background: d.color, width: `${(Math.min(d.hours, 2) / 2) * 100}%` }} />
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>{d.emoji} {d.hours}/2 ч</span>
            </div>
          ))}
        </div>
      </section>

      {/* Week nav */}
      <section style={styles.section}>
        <div style={styles.weekNav}>
          <button style={styles.navBtn} onClick={() => setWeekOffset((w) => w - 1)}>
            ←
          </button>
          <span style={styles.weekLabel}>
            {weekOffset === 0 ? "Эта неделя" : weekOffset === 1 ? "Следующая" : weekOffset === -1 ? "Прошлая" : `${weekOffset > 0 ? "+" : ""}${weekOffset} нед.`}
          </span>
          <button style={styles.navBtn} onClick={() => setWeekOffset((w) => w + 1)}>
            →
          </button>
        </div>
      </section>

      {/* Schedule grid */}
      <section style={styles.section}>
        <div style={styles.gridWrapper}>
          <div style={styles.grid}>
            {/* Header row */}
            <div style={styles.gridCorner} />
            {weekDays.map((date) => {
              const f = formatDate(date);
              const isToday = date === today;
              return (
                <div key={date} style={{ ...styles.gridDayHeader, background: isToday ? "rgba(255,255,255,0.08)" : "transparent" }}>
                  <span style={{ fontSize: 11, color: isToday ? "#2EC4B6" : "rgba(255,255,255,0.4)", fontWeight: 600 }}>{f.day}</span>
                  <span style={{ fontSize: 18, fontWeight: 700, color: isToday ? "#fff" : "rgba(255,255,255,0.8)" }}>{f.date}</span>
                  <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)" }}>{f.month}</span>
                </div>
              );
            })}

            {/* Time rows */}
            {TIME_SLOTS.map((time) => (
              <>
                <div key={`t-${time}`} style={styles.gridTimeLabel}>
                  {time}
                </div>
                {weekDays.map((date) => {
                  const booking = getBooking(date, time);
                  const dept = booking ? getDept(booking.dept) : null;
                  const isPast = date < today;
                  const isToday = date === today;

                  return (
                    <div
                      key={`${date}-${time}`}
                      onClick={() => handleSlotClick(date, time)}
                      style={{
                        ...styles.gridCell,
                        background: dept
                          ? `${dept.color}22`
                          : isToday
                          ? "rgba(255,255,255,0.03)"
                          : "transparent",
                        borderColor: dept ? `${dept.color}44` : "rgba(255,255,255,0.05)",
                        cursor: isPast ? "default" : "pointer",
                        opacity: isPast ? 0.4 : 1,
                      }}
                    >
                      {dept && (
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                          <span style={{ fontSize: 16 }}>{dept.emoji}</span>
                          <span style={{ fontSize: 9, fontWeight: 700, color: dept.color, letterSpacing: "0.05em", textTransform: "uppercase" }}>
                            {dept.name.length > 8 ? dept.name.slice(0, 7) + "…" : dept.name}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            ))}
          </div>
        </div>
      </section>

      {/* Legend */}
      <section style={{ ...styles.section, paddingBottom: 40 }}>
        <div style={styles.legend}>
          {DEPARTMENTS.map((d) => (
            <div key={d.id} style={styles.legendItem}>
              <div style={{ width: 10, height: 10, borderRadius: 3, background: d.color }} />
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>{d.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Toast */}
      {toast && (
        <div
          style={{
            ...styles.toast,
            background: toast.type === "error" ? "#E71D36" : toast.type === "warn" ? "#FF9F1C" : "#2EC4B6",
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Delete confirm modal */}
      {confirmDelete && (
        <div style={styles.overlay} onClick={() => setConfirmDelete(null)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <p style={{ fontSize: 15, fontWeight: 600, color: "#fff", margin: "0 0 8px" }}>Снять бронь?</p>
            <p style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", margin: "0 0 20px" }}>
              {getDept(confirmDelete.dept)?.emoji} {getDept(confirmDelete.dept)?.name} — {confirmDelete.time}
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button style={styles.modalBtnCancel} onClick={() => setConfirmDelete(null)}>
                Отмена
              </button>
              <button style={styles.modalBtnDelete} onClick={handleDelete}>
                Снять
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  root: {
    minHeight: "100vh",
    background: "#0B0F1A",
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    position: "relative",
    overflow: "hidden",
    color: "#fff",
  },
  bgPattern: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: `radial-gradient(circle at 20% 20%, rgba(46,196,182,0.06) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(123,44,191,0.06) 0%, transparent 50%)`,
    pointerEvents: "none",
  },
  header: {
    padding: "24px 20px 20px",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },
  headerInner: {
    maxWidth: 800,
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
  },
  logoRow: { display: "flex", alignItems: "center", gap: 14 },
  logoIcon: {
    fontSize: 32,
    width: 52,
    height: 52,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    background: "rgba(46,196,182,0.1)",
    border: "1px solid rgba(46,196,182,0.2)",
  },
  title: {
    margin: 0,
    fontSize: 22,
    fontWeight: 800,
    letterSpacing: "-0.03em",
    background: "linear-gradient(135deg, #fff 30%, #2EC4B6)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  subtitle: { margin: 0, fontSize: 12, color: "rgba(255,255,255,0.4)", letterSpacing: "0.04em" },
  rulesChip: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 14px",
    borderRadius: 20,
    background: "rgba(255,159,28,0.1)",
    border: "1px solid rgba(255,159,28,0.2)",
    fontSize: 12,
    fontWeight: 600,
    color: "#FF9F1C",
  },
  section: { maxWidth: 800, margin: "0 auto", padding: "16px 20px 0" },
  sectionLabel: { fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.3)", letterSpacing: "0.1em", textTransform: "uppercase", margin: "0 0 10px" },
  deptGrid: { display: "flex", gap: 8, flexWrap: "wrap" },
  deptBtn: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "10px 16px",
    border: "1px solid",
    borderRadius: 12,
    cursor: "pointer",
    transition: "all 0.2s",
    outline: "none",
    fontFamily: "inherit",
  },
  statsRow: { display: "flex", gap: 6, flexWrap: "wrap" },
  statCard: {
    flex: "1 1 80px",
    minWidth: 80,
    padding: "8px 10px",
    borderRadius: 10,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.06)",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    position: "relative",
    overflow: "hidden",
  },
  statBar: {
    height: 3,
    borderRadius: 2,
    transition: "width 0.3s",
    minWidth: 2,
  },
  weekNav: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(255,255,255,0.04)",
    color: "#fff",
    fontSize: 16,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "inherit",
  },
  weekLabel: { fontSize: 14, fontWeight: 600, color: "rgba(255,255,255,0.7)", minWidth: 110, textAlign: "center" },
  gridWrapper: { overflowX: "auto", borderRadius: 16, border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" },
  grid: {
    display: "grid",
    gridTemplateColumns: "56px repeat(5, 1fr)",
    minWidth: 500,
  },
  gridCorner: {
    padding: 8,
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },
  gridDayHeader: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "10px 4px",
    gap: 2,
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    borderLeft: "1px solid rgba(255,255,255,0.04)",
  },
  gridTimeLabel: {
    padding: "0 8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 11,
    fontWeight: 600,
    color: "rgba(255,255,255,0.3)",
    borderBottom: "1px solid rgba(255,255,255,0.04)",
    fontVariantNumeric: "tabular-nums",
  },
  gridCell: {
    minHeight: 52,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderBottom: "1px solid rgba(255,255,255,0.04)",
    borderLeft: "1px solid rgba(255,255,255,0.04)",
    border: "1px solid",
    transition: "all 0.15s",
    userSelect: "none",
  },
  legend: { display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" },
  legendItem: { display: "flex", alignItems: "center", gap: 6 },
  toast: {
    position: "fixed",
    bottom: 24,
    left: "50%",
    transform: "translateX(-50%)",
    padding: "10px 24px",
    borderRadius: 12,
    fontSize: 14,
    fontWeight: 700,
    color: "#fff",
    zIndex: 999,
    boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
    animation: "fadeIn 0.2s ease",
  },
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.6)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
  modal: {
    background: "#1A1F2E",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 20,
    padding: "24px 28px",
    textAlign: "center",
    maxWidth: 300,
  },
  modalBtnCancel: {
    flex: 1,
    padding: "10px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "transparent",
    color: "rgba(255,255,255,0.6)",
    fontWeight: 600,
    fontSize: 13,
    cursor: "pointer",
    fontFamily: "inherit",
  },
  modalBtnDelete: {
    flex: 1,
    padding: "10px",
    borderRadius: 10,
    border: "none",
    background: "#E71D36",
    color: "#fff",
    fontWeight: 600,
    fontSize: 13,
    cursor: "pointer",
    fontFamily: "inherit",
  },
};
