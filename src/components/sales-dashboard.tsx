"use client";

import { useState } from "react";
import {
  Activity, ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Clock3,
  Flame, Moon, PhoneCall, Rocket, UsersRound,
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, XAxis, YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { SalesFunnel, StaffingCalculator } from "@/components/sales-analysis";
import { launch, numberFormat, outsourcing, periods, staffingPlan } from "@/lib/sales-report";

const navigation = [
  ["flow", "Поток"],
  ["speed", "Обработка"],
  ["funnel", "Воронка"],
  ["staffing", "Штат"],
];

function Brand() {
  return (
    <a className="brand" href="#overview" aria-label="NovaSkill, к началу отчёта">
      <span className="brand-mark"><Activity aria-hidden="true" size={19} strokeWidth={2.5} /></span>
      NovaSkill<span className="brand-dot">.</span>
    </a>
  );
}

export function SalesDashboard() {
  const [periodIndex, setPeriodIndex] = useState(periods.length - 1);
  const [showPlan, setShowPlan] = useState(false);
  const period = periods[periodIndex];
  const warmGrowth = Math.round((period.warm / periods[0].warm - 1) * 100);
  const hotGrowth = Math.round((period.hot / periods[0].hot - 1) * 100);

  const indicators = [
    { label: "Тёплые контакты", value: period.warm, unit: "/ день", change: warmGrowth, icon: UsersRound },
    { label: "Горячие заявки", value: period.hot, unit: "/ день", change: hotGrowth, icon: Flame },
    { label: "Вечерний поток", value: `${launch.eveningShare}%`, note: `${launch.eveningWindow} · весь период`, icon: Moon },
    { label: "Первое касание", value: outsourcing.medianFirstTouch, note: "Медиана · весь период", icon: Clock3 },
  ];

  function openRecommendation() {
    setShowPlan(true);
    const recommendation = document.getElementById("recommendation");
    recommendation?.focus({ preventScroll: true });
    recommendation?.scrollIntoView();
  }

  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <Brand />
          <nav aria-label="Разделы отчёта">
            {navigation.map(([id, label]) => <a href={`#${id}`} key={id}>{label}</a>)}
          </nav>
          <a className="header-action" href="#recommendation" onClick={() => setShowPlan(true)}>
            Решение <ArrowUpRight aria-hidden="true" size={15} />
          </a>
        </div>
      </header>

      <main className="wrap report">
        <section id="overview" aria-labelledby="page-title">
          <div className="report-heading">
            <div>
              <p className="eyebrow"><span /> Коммерческая аналитика</p>
              <h1 id="page-title">Свой отдел продаж</h1>
            </div>
            <div className="date-label"><CalendarDays aria-hidden="true" size={16} /> Июнь — август 2026</div>
          </div>

          <div className="hero">
            <div className="hero-copy">
              <p className="eyebrow"><span /> Рекомендация</p>
              <h2>Переходить поэтапно<span>.</span></h2>
              <p>Начать с вечерних смен, затем расширить команду. В эти часы приходит почти две трети обращений, а медиана первого касания сейчас превышает восемь часов.</p>
              <Button className="primary-action" onClick={openRecommendation} aria-controls="recommendation-plan">
                Показать рекомендацию <ArrowDown aria-hidden="true" />
              </Button>
            </div>
            <div className="hero-target">
              <p>Штат при графике 5/2</p>
              <div className="target-numbers">
                <div><strong>{staffingPlan.base}</strong><span>на старте</span></div>
                <ArrowRight size={25} aria-hidden="true" />
                <div><strong>{staffingPlan.withReserve}</strong><span>с резервом</span></div>
              </div>
            </div>
          </div>

          <div className="kpi-heading">
            <h2>Ключевые показатели</h2>
            <div className="segments" role="group" aria-label="Период отчёта">
              {periods.map((item, index) => (
                <button type="button" key={item.month} aria-pressed={index === periodIndex} onClick={() => setPeriodIndex(index)}>{item.month}</button>
              ))}
            </div>
          </div>
          <div className="kpi-grid" aria-live="polite" aria-atomic="true">
            {indicators.map(({ label, value, unit, change, note, icon: Icon }) => (
              <article className="kpi-card" key={label}>
                <div className="kpi-label"><Icon aria-hidden="true" size={16} /> {label}</div>
                <p className="kpi-value">{value}{unit && <span>{unit}</span>}</p>
                <p className="kpi-note">
                  {note ?? (change ? <><b>+{change}%</b> к июню</> : "Среднее за июнь")}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="report-section" id="flow" aria-labelledby="flow-title">
          <div className="section-heading">
            <h2 id="flow-title">Входящий поток</h2>
            <p>В обычный день в августе на одну горячую заявку приходилось {numberFormat.format(periods[2].warm / periods[2].hot)} тёплого контакта.</p>
          </div>
          <div className="flow-grid">
            <article className="panel chart-panel">
              <div className="panel-heading chart-heading">
                <h3>Среднее за день</h3>
                <div className="chart-legend" aria-hidden="true"><span>Тёплые контакты</span><span>Горячие заявки</span></div>
              </div>
              <table className="sr-only">
                <caption>Средний входящий поток по месяцам</caption>
                <thead><tr><th>Месяц</th><th>Тёплые контакты</th><th>Горячие заявки</th></tr></thead>
                <tbody>{periods.map(({ month, warm, hot }) => <tr key={month}><th scope="row">{month}</th><td>{warm}</td><td>{hot}</td></tr>)}</tbody>
              </table>
              <div className="chart" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 580, height: 245 }}>
                  <BarChart data={[...periods]} margin={{ top: 20, right: 4, bottom: 0, left: 0 }} barGap={5} barCategoryGap="22%" accessibilityLayer={false}>
                    <CartesianGrid vertical={false} stroke="#e7ebe4" strokeDasharray="4 4" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tickMargin={10} tick={{ fontSize: 12, fill: "#58635b" }} />
                    <YAxis width={33} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#58635b" }} ticks={[0, 50, 100, 150, 200]} domain={[0, 200]} />
                    <Bar dataKey="warm" maxBarSize={40} radius={[5, 5, 0, 0]} isAnimationActive={false}>
                      {periods.map(({ month }, index) => <Cell key={month} fill={index === periodIndex ? "#254d3a" : "#b3c6b8"} />)}
                      <LabelList dataKey="warm" position="top" offset={6} fill="#254535" fontSize={12} />
                    </Bar>
                    <Bar dataKey="hot" maxBarSize={29} radius={[5, 5, 0, 0]} isAnimationActive={false}>
                      {periods.map(({ month }, index) => <Cell key={month} fill={index === periodIndex ? "#a9d943" : "#d8e6bb"} />)}
                      <LabelList dataKey="hot" position="top" offset={6} fill="#40532c" fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
            <article className="panel launch-panel">
              <div className="panel-heading"><h3>Дни запуска</h3><span className="panel-icon"><Rocket aria-hidden="true" size={19} /></span></div>
              <p className="launch-value">{launch.average}<span>новых контактов в среднем за день</span></p>
              <dl className="mini-list">
                <div><dt>Максимум контактов</dt><dd>{launch.peak}</dd></div>
                <div><dt>Максимум горячих заявок</dt><dd>{launch.hotPeak}</dd></div>
                <div><dt>Пиковая нагрузка</dt><dd>обычно {launch.peakDays} дня</dd></div>
              </dl>
            </article>
          </div>
        </section>

        <section className="report-section" id="speed" aria-labelledby="speed-title">
          <div className="section-heading"><h2 id="speed-title">Как обрабатывают заявки</h2><p>Скорость ответа и активность текущей аутсорсинговой команды.</p></div>
          <div className="speed-grid">
            <article className="panel response-panel">
              <div className="panel-heading"><h3>Скорость ответа</h3><span className="panel-icon"><Clock3 aria-hidden="true" size={19} /></span></div>
              <div className="response-bars">
                {[[outsourcing.within15Minutes, "За 15 минут"], [outsourcing.within3WorkHours, "За 3 рабочих часа"]].map(([value, label]) => (
                  <div key={label}>
                    <div className="response-label"><span>{label}</span><b>{value}%</b></div>
                    <div className="track" aria-hidden="true"><div style={{ width: `${value}%` }} /></div>
                  </div>
                ))}
              </div>
              <p className="panel-note"><b>{outsourcing.automationFirst}%</b> входящих сообщений сначала получают только автоматический ответ.</p>
            </article>
            <article className="panel team-panel">
              <div className="panel-heading"><h3>Текущая команда</h3><span className="panel-icon"><PhoneCall aria-hidden="true" size={18} /></span></div>
              <dl className="team-list">
                <div><dt>Менеджеров в штате</dt><dd>{outsourcing.people}</dd></div>
                <div><dt>Менеджеров в смене</dt><dd>{numberFormat.format(outsourcing.perShift)}</dd></div>
                <div><dt>Попыток звонка</dt><dd>{outsourcing.calls}</dd></div>
                <div><dt>Сообщений</dt><dd>{outsourcing.messages}</dd></div>
                <div><dt>Телефония с гудками</dt><dd>{outsourcing.phoneMinutes} мин</dd></div>
                <div><dt>Активность</dt><dd>{numberFormat.format(outsourcing.activityHours)} ч</dd></div>
              </dl>
              <p className="team-note">Активность указана на одного менеджера в день.</p>
            </article>
          </div>
        </section>

        <SalesFunnel />
        <StaffingCalculator />

        <section className="report-section decision" id="recommendation" aria-labelledby="decision-title" tabIndex={-1}>
          <div className="decision-summary">
            <div>
              <p className="eyebrow"><span /> План перехода</p>
              <h2 id="decision-title">Начать с вечерних смен</h2>
              <p>Собственная команда позволит выделить смены под {launch.eveningWindow} и измерить, как более быстрый ответ влияет на продажи.</p>
            </div>
            <Button className="secondary-action" onClick={() => setShowPlan(!showPlan)} aria-expanded={showPlan} aria-controls="recommendation-plan">
              {showPlan ? "Свернуть план" : "Раскрыть план"} <ArrowDown className={showPlan ? "rotate-180" : undefined} aria-hidden="true" />
            </Button>
          </div>
          <div id="recommendation-plan" hidden={!showPlan}>
            <ol className="decision-steps">
              <li><b>Запустить пилот</b><span>Поставить собственную смену на вечер и в первую очередь обрабатывать горячие заявки. Сравнить время первого касания, долю ответов за 15 минут и оплаты за 14 дней.</span></li>
              <li><b>Собрать базовый штат</b><span>{staffingPlan.base} человек при графике 5/2 обеспечат минимум {staffingPlan.dailyManagers} менеджеров в день. По итогам пилота довести штат до {staffingPlan.withReserve} с резервом на отпуска, болезни и организационные задачи.</span></li>
              <li><b>Усилить дни запусков</b><span>Заранее выделять дополнительные вечерние смены на два пиковых дня. Размер усиления уточнять по фактической трудоёмкости запуска.</span></li>
            </ol>
            <p className="decision-note">Для оценки финансового эффекта понадобятся стоимость аутсорсинга и полные затраты на собственную команду.</p>
          </div>
        </section>

        <footer className="report-footer"><Brand /><p>Учебные данные · CRM, телефония и платформа курса</p><a href="#overview">К началу <ArrowUpRight aria-hidden="true" size={14} /></a></footer>
      </main>
    </>
  );
}
