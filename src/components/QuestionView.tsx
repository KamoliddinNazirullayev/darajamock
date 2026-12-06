"use client";
import { useEffect, useRef, useState } from "react";
import { T } from "@/lib/i18n";
import { useLang } from "@/lib/lang";
import { localPayload } from "@/lib/question-lang";
import type { QuestionDto } from "@/lib/api-client";
import { sortedEntries } from "@/lib/order";
import { haptic } from "@/lib/tg";
import { toggleSaved, useSaved } from "@/lib/saved";
import { IconCheck, IconFlag, IconStar } from "./icons";

export type Mark = { correct: boolean; expected: string };

type Props = {
  q: QuestionDto;
  answers: Record<string, string>;
  onChange: (key: string, value: string, immediate: boolean) => void;
  /** Berilsa: faqat o'qish (natija tahlili / mashq tekshiruvi) — to'g'ri va xato belgilanadi. */
  marks?: Record<string, Mark>;
  /** "Savolda xato bor" tugmasi */
  onReport?: () => void;
  /** Berilsa: "Saqlash" tugmasi (shu variant id bilan). Imtihon davomida berilmaydi. */
  saveVariant?: string;
};

function SaveButton({ variantId, label }: { variantId: string; label: string }) {
  const on = useSaved(variantId, label);
  return (
    <button type="button" className={`flag-btn save-btn${on ? " on" : ""}`} aria-pressed={on} aria-label={on ? T("Saqlanganlardan olib tashlash") : T("Saqlash")}
      onClick={() => { haptic.select(); toggleSaved(variantId, label).catch(() => haptic.warn()); }}>
      <IconStar size={15} filled={on} /> {on ? T("Saqlangan") : T("Saqlash")}
    </button>
  );
}

/** Variant holati: to'g'ri javob yashil, noto'g'ri tanlangan qizil. */
function stateOf(k: string, given: string | undefined, mark?: Mark) {
  if (!mark) return undefined;
  if (k === mark.expected) return "right";
  if (k === given && !mark.correct) return "wrong";
  return undefined;
}

const LETTERS = ["A", "B", "C", "D"];

function ChoiceList({ options, value, onPick, mark }: { options: Record<string, string>; value?: string; onPick: (v: string) => void; mark?: Mark }) {
  return (
    <div className="options group" role="radiogroup" aria-readonly={!!mark}>
      {Object.entries(options).map(([k, text]) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} data-state={stateOf(k, value, mark)} disabled={!!mark} className="row option" onClick={() => { haptic.select(); onPick(value === k ? "" : k); }}>
          <span className="letter">{k}</span>
          <span className="text">{text}</span>
          <IconCheck className="check" size={20} />
        </button>
      ))}
    </div>
  );
}

function Stem({ text }: { text: string }) {
  return (
    <div className="stem">
      {text.split("\n").map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  );
}

function Items({ items }: { items: Array<string | { text: string }> | null }) {
  if (!items?.length) return null;
  return (
    <ol className="items">
      {items.map((it, i) => (
        <li key={i}>{typeof it === "string" ? it : it.text}</li>
      ))}
    </ol>
  );
}

function PairTable({ left, right }: { left: Record<string, string>; right: Record<string, string> }) {
  return (
    <div className="pairs">
      <dl>
        {sortedEntries(left).map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <dl>
        {sortedEntries(right).map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </div>
  );
}

function DataTable({ table }: { table: { headers: string[]; rows: string[][] } }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{table.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function OpenInput({ k, part, value, onChange, mark }: { k: string; part: any; value: string; onChange: Props["onChange"]; mark?: Mark }) {
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => setText(value), [value]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return (
    <div className="row open-part">
      <label className="prompt" htmlFor={`in-${k}`}><b>{part.label})</b> {part.prompt} <span className="pts">· {T("{n} ball", { n: part.points })}</span></label>
      <input
        className="field"
        id={`in-${k}`}
        type="text"
        inputMode={part.kind === "text" ? "text" : "numeric"}
        autoComplete="off"
        maxLength={200}
        value={text}
        readOnly={!!mark}
        data-state={mark ? (mark.correct ? "right" : "wrong") : undefined}
        placeholder={mark ? T("Javob berilmagan") : T("Javobingiz")}
        onChange={(e) => {
          setText(e.target.value);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => onChange(k, e.target.value, false), 600);
        }}
        onBlur={() => { if (mark) return; if (timer.current) clearTimeout(timer.current); onChange(k, text, true); }}
      />
      {mark && !mark.correct && <p className="answer-note">{T("To'g'ri javob:")} <b>{mark.expected}</b></p>}
    </div>
  );
}

function Meta({ label, kind, onReport, save }: { label: string; kind: string; onReport?: () => void; save?: { variantId: string; label: string } }) {
  return (
    <div className="q-meta">
      <span>{label}</span><span className="badge">{kind}</span>
      {save && <SaveButton variantId={save.variantId} label={save.label} />}
      {onReport && (
        <button type="button" className="flag-btn" onClick={() => { haptic.tap(); onReport(); }} aria-label={T("Savolda xato bor")}>
          <IconFlag size={15} /> <span className="lbl">{T("Xato bor")}</span>
        </button>
      )}
    </div>
  );
}

export function QuestionView({ q, answers, onChange, marks, onReport, saveVariant }: Props) {
  const lang = useLang();
  const p = localPayload(q.payload, lang);
  const save = saveVariant ? { variantId: saveVariant, label: q.label } : undefined;

  if (q.type === "open") {
    return (
      <article className="question">
        <Meta label={T("{label}-topshiriq", { label: q.label })} kind={T("Ochiq javob")} onReport={onReport} save={save} />
        <div className="card"><Stem text={p.stem} /></div>
        <div className="group" style={{ marginTop: 12 }}>
          {p.parts.map((part: any) => {
            const k = `${q.label}${part.label}`;
            return <OpenInput key={k} k={k} part={part} value={answers[k] ?? ""} onChange={onChange} mark={marks?.[k]} />;
          })}
        </div>
      </article>
    );
  }

  if (q.type === "block_matching") {
    const opts = Object.fromEntries(Object.entries(p.shared_options).map(([k, v]: any) => [k, v.text]));
    return (
      <article className="question">
        <Meta label={T("{label}-topshiriqlar", { label: q.label })} kind={T("Moslashtirish")} onReport={onReport} save={save} />
        <div className="card">
          <Stem text={p.stem} />
          <dl className="shared">{Object.entries(opts).map(([k, t]) => <div key={k}><dt>{k}</dt><dd>{t as string}</dd></div>)}</dl>
        </div>
        {p.questions.map((s: any) => {
          const key = String(s.no);
          return (
            <div key={s.no} className="card sub">
              <h3 className="sub-h"><span className="no">{s.no}.</span><span>{s.stem} <span className="pts">· {T("{n} ball", { n: s.points })}</span></span></h3>
              <div className="segmented" role="radiogroup" aria-label={T("{n}-savol", { n: s.no })}>
                {Object.keys(opts).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={answers[key] === k} data-state={stateOf(k, answers[key], marks?.[key])} disabled={!!marks} onClick={() => { haptic.select(); onChange(key, answers[key] === k ? "" : k, true); }}>{k}</button>
                ))}
              </div>
              {marks?.[key] && !marks[key].correct && <p className="answer-note">{T("To'g'ri javob:")} <b>{marks[key].expected}</b>{answers[key] ? "" : ` (${T("javob berilmagan")})`}</p>}
            </div>
          );
        })}
      </article>
    );
  }

  // yopiq turlar
  const options = Object.fromEntries(LETTERS.map((k) => [k, p.options[k]]));
  return (
    <article className="question">
      <Meta label={T("{label}-topshiriq", { label: q.label })} kind={T("{n} ball", { n: p.points })} onReport={onReport} save={save} />
      <div className="card">
        <Stem text={p.stem} />
        {p.image && <img className="figure" src={p.image} alt={T("Topshiriq rasmi")} />}
        {p.table && <DataTable table={p.table} />}
        {p.left && p.right && <PairTable left={p.left} right={p.right} />}
        <Items items={p.items} />
        {p.facts?.length ? <ol className="items facts" type="1">{p.facts.map((f: string, i: number) => <li key={i}>{f}</li>)}</ol> : null}
      </div>
      <ChoiceList options={options} value={answers[q.label]} onPick={(v) => onChange(q.label, v, true)} mark={marks?.[q.label]} />
      {marks?.[q.label] && !answers[q.label] && <p className="answer-note">{T("Javob berilmagan. To'g'ri javob:")} <b>{marks[q.label].expected}</b></p>}
    </article>
  );
}
