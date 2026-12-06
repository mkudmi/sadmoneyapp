import { Dispatch, RefObject, SetStateAction } from "react";
import { AppData, OffDay, TxType } from "../lib/api";
import { rub } from "../lib/money";
import { parseYmdLocal } from "../lib/date";
import {
  getRussianProductionCalendarDay,
  getRussianProductionCalendarDayTone,
  isRussianProductionCalendarDayOff,
  isRussianWorkingWeekend,
  type RussianProductionCalendarDay,
} from "../lib/russianProductionCalendar";
import { AppIcon } from "./AppIcon";

type CalendarSurfaceProps = {
  calendarWeeks: number;
  gridCells: Array<string | null>;
  sumsByDate: Map<string, { inc: number; exp: number }>;
  today: string;
  selectedDate: string;
  data: AppData | null;
  workSchedule: "5/2" | "custom";
  productionCalendarDays: ReadonlyMap<string, RussianProductionCalendarDay>;
  isPickingCustomWorkDays: boolean;
  customWorkingDays: string[];
  isCalendarPickerFocus: boolean;
  locale: string;
  dayMenuOpen: string | null;
  dayMenuPos: { left: number; top: number };
  dayMenuRef: RefObject<HTMLDivElement | null>;
  setDayMenuOpen: Dispatch<SetStateAction<string | null>>;
  setDayMenuAnchorRect: Dispatch<SetStateAction<{ top: number; bottom: number } | null>>;
  openDayMenu: (date: string, anchor: HTMLElement) => void;
  onDayTileClick: (date: string) => void;
  onSelectDate: (date: string) => void;
  onOpenTx: (type: TxType, date: string) => void;
  onToggleWorkingDay: (params: {
    date: string;
    effectiveWorking: boolean;
    defaultWorking: boolean;
    offForDay: OffDay | null;
  }) => Promise<void>;
};

export function CalendarSurface(props: CalendarSurfaceProps) {
  const {
    calendarWeeks,
    gridCells,
    sumsByDate,
    today,
    selectedDate,
    data,
    workSchedule,
    productionCalendarDays,
    isPickingCustomWorkDays,
    customWorkingDays,
    isCalendarPickerFocus,
    locale,
    dayMenuOpen,
    dayMenuPos,
    dayMenuRef,
    setDayMenuOpen,
    setDayMenuAnchorRect,
    openDayMenu,
    onDayTileClick,
    onSelectDate,
    onOpenTx,
    onToggleWorkingDay,
  } = props;

  return (
    <div
      className="budget-calendar"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
        gridTemplateRows: `repeat(${calendarWeeks}, minmax(var(--calendar-week-min-height, 88px), 1fr))`,
        gap: "var(--calendar-gap, 8px)",
        padding: "var(--calendar-padding, 12px)",
        border: "1px solid #ddd",
        borderRadius: 12,
        flex: "2 1 520px",
        minWidth: 320,
        height: "100%",
        minHeight: 0,
        overflowY: "auto",
        boxSizing: "border-box",
        alignContent: "stretch",
        position: "relative",
        zIndex: isCalendarPickerFocus ? 4001 : 1,
        background: "#fff",
        boxShadow: isCalendarPickerFocus ? "0 12px 34px rgba(0,0,0,0.3)" : "none",
      }}
    >
      {gridCells.map((d, idx) => {
        if (!d) {
          return (
            <div
              key={`empty-${idx}`}
              style={{
                border: "1px solid transparent",
                borderRadius: 12,
                padding: 8,
                minHeight: 0,
                height: "100%",
                background: "transparent",
              }}
            />
          );
        }

        const s = sumsByDate.get(d) ?? { inc: 0, exp: 0 };
        const isToday = d === today;
        const isFutureDate = d > today;
        const isSel = d === selectedDate;
        const vacForDay = (data?.vacations ?? []).find((v) => v.start_date <= d && d <= v.end_date) ?? null;
        const offForDay = (data?.offDays ?? []).find((o) => o.date === d) ?? null;
        const productionCalendarDay = getRussianProductionCalendarDay(d, productionCalendarDays);
        const productionTone = productionCalendarDay
          ? getRussianProductionCalendarDayTone(productionCalendarDay.type)
          : null;

        const dayOfWeek = parseYmdLocal(d).getDay(); // 0 = Sunday, 6 = Saturday
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const defaultWorking = workSchedule === "5/2"
          ? (
              isRussianWorkingWeekend(d, productionCalendarDays)
                ? true
                : isRussianProductionCalendarDayOff(d, productionCalendarDays)
                  ? false
                  : !isWeekend
            )
          : false;
        const effectiveWorking = offForDay ? !!offForDay.is_working : defaultWorking;
        const weekendHighlight = workSchedule === "5/2" && isWeekend && !effectiveWorking;
        const vacationHighlight = vacForDay !== null;
        const offDayHighlight = !effectiveWorking && !weekendHighlight;
        const isCustomMarkedWorking = isPickingCustomWorkDays && customWorkingDays.includes(d);
        const isCustomMainView = workSchedule === "custom" && !isPickingCustomWorkDays;
        const isCustomNonWorking = workSchedule === "custom" && !isPickingCustomWorkDays && !effectiveWorking;
        const isManuallyMarkedWorking = !!offForDay?.is_working;
        const tileBackground = isPickingCustomWorkDays
          ? (isCustomMarkedWorking ? "rgba(30, 160, 90, 0.18)" : "transparent")
          : vacationHighlight
            ? "rgba(255, 223, 99, 0.25)"
            : productionTone
              ? productionTone.tileBackground
            : isCustomMainView
              ? (isCustomNonWorking ? "rgba(210, 20, 20, 0.10)" : "#fff")
              : isCustomNonWorking
                ? "rgba(210, 20, 20, 0.10)"
                : weekendHighlight
                  ? "rgba(255, 0, 0, 0.06)"
                  : isToday
                    ? (isManuallyMarkedWorking ? "#fff" : "rgba(0, 200, 120, 0.08)")
                    : offDayHighlight
                      ? "rgba(255, 0, 0, 0.06)"
                      : "transparent";
        const dayLabelColor = isPickingCustomWorkDays
          ? (isCustomMarkedWorking ? "#17653e" : undefined)
          : vacationHighlight
            ? "#7a5200"
            : productionTone
              ? productionTone.color
            : isCustomMainView
              ? (isCustomNonWorking ? "#b10000" : undefined)
              : isCustomNonWorking
                ? "#b10000"
                : weekendHighlight
                  ? "#c00"
                  : offDayHighlight
                    ? "#c00"
                    : undefined;

        const selectDay = () => {
          setDayMenuOpen(null);
          setDayMenuAnchorRect(null);
          onDayTileClick(d);
        };
        const dateLabel = parseYmdLocal(d).toLocaleDateString(locale, { dateStyle: "full" });
        const income = `+ ${rub(s.inc)}`;
        const expenses = `− ${rub(s.exp)}`;

        return (
          <div
            key={d}
            className="calendar-day"
            role={isCalendarPickerFocus ? "button" : undefined}
            tabIndex={isCalendarPickerFocus ? 0 : undefined}
            aria-label={isCalendarPickerFocus ? dateLabel : undefined}
            onClick={selectDay}
            onKeyDown={isCalendarPickerFocus ? (event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              selectDay();
            } : undefined}
            style={{
              position: "relative",
              cursor: "pointer",
              zIndex: dayMenuOpen === d ? 50 : 0,
              border: isPickingCustomWorkDays
                ? (isCustomMarkedWorking ? "2px solid #1c7f4d" : "1px solid #ddd")
                : isSel
                  ? "2px solid #333"
                  : isToday
                    ? "2px solid #1b7"
                    : "1px solid #ddd",
              background: tileBackground,
              borderRadius: 12,
              padding: "var(--calendar-day-padding, 8px)",
              minHeight: 0,
              height: "100%",
            }}
          >
            {!isCalendarPickerFocus ? (
              <div className="calendar-day-menu" data-day-menu="true">
                <button
                  aria-label={"Menu"}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDate(d);
                    openDayMenu(d, e.currentTarget);
                  }}
                >
                  <AppIcon name="dots" size={16} />
                </button>

                {dayMenuOpen === d ? (
                  <div
                    ref={dayMenuRef}
                    data-day-menu="true"
                    style={{
                      position: "fixed",
                      top: dayMenuPos.top,
                      left: dayMenuPos.left,
                      zIndex: 2000,
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      width: 220,
                      padding: 8,
                      borderRadius: 10,
                      border: "1px solid #ddd",
                      background: "#fff",
                      boxShadow: "0 8px 20px rgba(0,0,0,0.14)",
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      style={{ fontSize: 12, padding: "4px 8px" }}
                      onClick={() => {
                        onSelectDate(d);
                        onOpenTx("income", d);
                        setDayMenuOpen(null);
                      }}
                    >
                      {"Add income"}
                    </button>
                    {!isFutureDate ? (
                      <button
                        style={{ fontSize: 12, padding: "4px 8px" }}
                        onClick={() => {
                          onSelectDate(d);
                          onOpenTx("expense", d);
                          setDayMenuOpen(null);
                        }}
                      >
                        {"Add expense"}
                      </button>
                    ) : null}
                    {!isFutureDate ? <button style={{ fontSize: 12, padding: "4px 8px" }} onClick={() => {
                      onSelectDate(d); onOpenTx("currency_exchange", d); setDayMenuOpen(null);
                    }}>Currency exchange</button> : null}
                    <button
                      style={{ fontSize: 12, padding: "4px 8px" }}
                      onClick={() => {
                        onSelectDate(d);
                        onOpenTx("planned_expense", d);
                        setDayMenuOpen(null);
                      }}
                    >
                      {"Planned expense"}
                    </button>
                    <div style={{ height: 1, background: "#eee", margin: "4px 0" }} />
                    <button
                      style={{ fontSize: 12, padding: "4px 8px" }}
                      onClick={async () => {
                        await onToggleWorkingDay({
                          date: d,
                          effectiveWorking,
                          defaultWorking,
                          offForDay,
                        });
                        setDayMenuOpen(null);
                      }}
                    >
                      {effectiveWorking ? "Mark as day off" : "Mark as working"}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="calendar-day-caption" title={dateLabel}>
              <div style={{ fontSize: 12, opacity: 0.7, fontWeight: isCustomMarkedWorking ? 700 : 400, color: dayLabelColor }}>{d.slice(8, 10)}</div>
              <div style={{ fontSize: 11, opacity: 0.7, color: dayLabelColor }}>{parseYmdLocal(d).toLocaleDateString(locale, { weekday: "short" })}</div>
            </div>
            <div className="calendar-day-amount" title={income}>{income}</div>
            <div className="calendar-day-amount" title={expenses}>{expenses}</div>
          </div>
        );
      })}
    </div>
  );
}
