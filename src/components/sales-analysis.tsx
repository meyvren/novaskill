"use client";

import { useState } from "react";
import { CalendarRange, CircleHelp, Minus, Plus } from "lucide-react";
import {
  calculateShift, funnels, funnelSteps, numberFormat, staffing, staffingPlan,
} from "@/lib/sales-report";

export function SalesFunnel() {
  const [type, setType] = useState<keyof typeof funnels>("warm");
  const funnel = funnels[type];

  return (
    <section className="report-section" id="funnel" aria-labelledby="funnel-title">
      <div className="section-heading"><h2 id="funnel-title">Воронка продаж</h2><p>Что происходит со 100 обращениями каждого типа.</p></div>
      <div className="panel funnel-panel">
        <div className="panel-heading funnel-heading">
          <h3>Этапы воронки</h3>
          <div className="segments" role="group" aria-label="Тип обращений в воронке">
            {(Object.keys(funnels) as (keyof typeof funnels)[]).map((key) => (
              <button type="button" key={key} aria-pressed={type === key} onClick={() => setType(key)}>{funnels[key].label}</button>
            ))}
          </div>
        </div>
        <div className="funnel-body" aria-live="polite" aria-atomic="true">
          <ol className="funnel-bars">
            {funnelSteps.map((label, index) => (
              <li key={label}>
                <div className="funnel-label"><span>{label}</span><b>{funnel.values[index]}</b></div>
                <div className="track" aria-hidden="true"><div className={`funnel-fill funnel-fill-${index}`} style={{ width: `${funnel.values[index]}%` }} /></div>
              </li>
            ))}
          </ol>
          <div className="funnel-result">
            <p className="funnel-percent">{funnel.values[3]}%</p>
            <p>полностью оплатили<br />за 14 дней</p>
            <span>{type === "warm" ? "Тёплые контакты" : "Горячие заявки"} · из 100</span>
          </div>
        </div>
      </div>
    </section>
  );
}

const minManagers = 3;
const maxManagers = 12;
const statusNames = { deficit: "Дефицит", balance: "Баланс", reserve: "Резерв" };

export function StaffingCalculator() {
  const [managers, setManagers] = useState(staffingPlan.dailyManagers);
  const shift = calculateShift(managers);
  const fill = (managers - minManagers) / (maxManagers - minManagers) * 100;
  const difference = `${shift.difference > 0 ? "+" : ""}${formatDifference(shift.difference)} ч`;

  function formatDifference(hours: number) {
    return hours < 0 ? `−${Math.abs(hours)}` : String(hours);
  }

  return (
    <section className="report-section" id="staffing" aria-labelledby="staffing-title">
      <div className="section-heading"><h2 id="staffing-title">Сколько людей нужно</h2><p>{staffing.dailyHours} полезных часов в день, по {staffing.hoursPerManager} часов на менеджера за смену. Отдел работает ежедневно.</p></div>
      <div className="staffing-grid">
        <article className="panel calculator">
          <div className="panel-heading"><h3>Калькулятор смены</h3><span className={`status ${shift.status}`} role="status">{statusNames[shift.status]}</span></div>
          <label className="slider-label" htmlFor="shift-managers"><span>Менеджеров в смене</span><strong>{managers}</strong></label>
          <div className="slider-controls">
            <button type="button" aria-label="Убрать одного менеджера" disabled={managers === minManagers} onClick={() => setManagers(managers - 1)}><Minus size={17} aria-hidden="true" /></button>
            <input id="shift-managers" type="range" min={minManagers} max={maxManagers} value={managers} onChange={(event) => setManagers(event.currentTarget.valueAsNumber)} style={{ background: `linear-gradient(to right, #377451 ${fill}%, #e8eee7 ${fill}%)` }} />
            <button type="button" aria-label="Добавить одного менеджера" disabled={managers === maxManagers} onClick={() => setManagers(managers + 1)}><Plus size={17} aria-hidden="true" /></button>
          </div>
          <div className="slider-range" aria-hidden="true"><span>{minManagers}</span><span>{maxManagers}</span></div>
          <dl className="calculator-metrics" aria-live="polite" aria-atomic="true">
            <div><dt>На менеджера</dt><dd>{numberFormat.format(shift.perManager)} ч</dd></div>
            <div><dt>Доступно в день</dt><dd>{shift.capacity} ч</dd></div>
            <div><dt>От нормы {staffing.dailyHours} ч</dt><dd className={shift.status}>{difference}</dd></div>
          </dl>
        </article>
        <article className="panel staffing-plan">
          <div className="panel-heading"><h3>Расчёт штата</h3><span className="panel-icon"><CalendarRange aria-hidden="true" size={19} /></span></div>
          <dl className="mini-list">
            <div><dt>В смене ежедневно</dt><dd>{staffingPlan.dailyManagers}</dd></div>
            <div><dt>Базовый штат, 5/2</dt><dd>{staffingPlan.base}</dd></div>
            <div className="plan-highlight"><dt>Штат с резервом ≈ 15%, 5/2</dt><dd>{staffingPlan.withReserve}</dd></div>
          </dl>
          <p>На неделю нужно {staffingPlan.weeklyShifts} смен. При графике по {staffing.alternativeShiftsPerWeek} смен в неделю расчётный минимум — {staffingPlan.alternative} человек.</p>
        </article>
      </div>
      <p className="method-note"><CircleHelp size={17} aria-hidden="true" /> Калькулятор использует обычную дневную нагрузку. На дни запусков планируйте временное усиление по фактической трудоёмкости.</p>
    </section>
  );
}
