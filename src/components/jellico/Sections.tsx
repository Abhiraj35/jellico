import { useEffect, useRef, useState } from "react";

import { Blob } from "./Blob";
import { CONTACT_EMAIL, DAY, GET, MATES, QUESTIONS, ROLES, SCENES, TEAM, TEAM_STEPS, VOWS, WISHES, WISH_NEXT } from "./content";
import { emailLink } from "./email";
import { Goo } from "./Goo";
import { useJellico } from "./state";
import { teamStep } from "./steps";
import { Wall } from "./Wall";
import { articleFor, roleName } from "./words";

export function Day() {
  const { section } = useJellico();
  return (
    <section className="day" id="day">
      <div className="say">
        <h2>He changes with your day.</h2>
        <p className="sub">
          Say you run a small bakery. This is how one Tuesday with him could go.
        </p>
      </div>
      {DAY.map((step, i) => {
        const stop = `day-${i + 1}`, name = roleName(SCENES[stop]!.role!);
        return (
        <article className="row" key={stop} data-stop={stop}>
          <div className="room">
            <Wall word={step.time} on={section === stop} />
            <Blob />
          </div>
          <div className="talk">
            <p className="said">
              <Goo dark />
              <span className="hidden">{step.time}. You say: </span>
              {step.said}
            </p>
            <h3>
              He turns into {articleFor(name)} {name}.
            </h3>
            <p>{step.does}</p>
            <p>
              <b>You get</b> {step.get}
            </p>
          </div>
        </article>
        );
      })}
    </section>
  );
}

export function Team() {
  const { step, setStep } = useJellico();
  const section = useRef<HTMLElement>(null);
  // The section is tall and its content stays put, so scrolling through it turns the steps.
  useEffect(() => {
    const read = () => {
      const box = section.current?.getBoundingClientRect();
      if (box) setStep(teamStep(-box.top / Math.max(1, box.height - window.innerHeight)));
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [setStep]);
  return (
    <section className="team" id="team" ref={section}>
      <div className="hold">
        <div className="tale">
          <h2>
            Too big for one? <span>He splits.</span>
          </h2>
          <ol>
            {TEAM_STEPS.map(([title, text], i) => (
              <li key={title} className={i === step ? "on" : undefined}>
                <h3>{title}</h3>
                <div>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="room">
          <Blob />
          {MATES.map((m) => (
            <i className="mate" key={m.id} aria-hidden="true" />
          ))}
          <p className={step === 0 ? "bubble on" : "bubble"} aria-hidden={step !== 0}>
            <Goo dark />
            {TEAM.ask}
          </p>
          <p className={step === 2 ? "bubble his on" : "bubble his"} aria-hidden={step !== 2}>
            <Goo />
            {TEAM.done}
          </p>
        </div>
      </div>
    </section>
  );
}

export function Boss() {
  const { sim, setPose } = useJellico();
  const [turn, setTurn] = useState(0);
  const [said, setSaid] = useState<"yes" | "no" | null>(null);
  const main = useRef<HTMLButtonElement>(null);
  const wish = WISHES[turn % WISHES.length]!;
  const answer = (with_: "yes" | "no") => {
    setSaid(with_);
    setPose(wish[with_][2]);
    main.current?.focus({ preventScroll: true });
    sim.current?.hop();
  };
  const next = () => {
    setSaid(null);
    setTurn(turn + 1);
    setPose(null);
  };
  return (
    <section className="boss" id="boss">
      <div className="room">
        <Blob />
        <div className="wish">
          <Goo />
          <p aria-live="polite" key={`${turn}${said}`}>
            {said ? wish[said][1] : wish.ask}
          </p>
          <div>
            <button type="button" ref={main} className="fat" onClick={() => (said ? next() : answer("yes"))}>
              {said ? WISH_NEXT : wish.yes[0]}
            </button>
            {!said && (
              <button type="button" className="fat quiet" onClick={() => answer("no")}>
                {wish.no[0]}
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="vows">
        <h2>You stay the boss.</h2>
        <ul>
          {VOWS.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Questions() {
  const { section } = useJellico();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="questions" id="questions">
      <h2>Fair questions.</h2>
      <div className="room">
        <Wall word={SCENES["questions"]!.word} on={section === "questions"} />
        <Blob />
      </div>
      <div className="answers">
        {QUESTIONS.map(([question, answer], i) => {
          const on = open === i;
          return (
            <div className={on ? "answer on" : "answer"} key={question}>
              <Goo />
              <h3>
                <button
                  id={`question-${i}`}
                  type="button"
                  aria-expanded={on}
                  aria-controls={`answer-${i}`}
                  onClick={() => setOpen(on ? null : i)}
                >
                  {question}
                  <i aria-hidden="true" />
                </button>
              </h3>
              <div id={`answer-${i}`} role="region" aria-labelledby={`question-${i}`}>
                <div>
                  <p>{answer}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function Get() {
  const { role, sim } = useJellico();
  const [want, setWant] = useState("");
  const [copied, setCopied] = useState(false);
  const mail = useRef<HTMLAnchorElement>(null);
  const address = useRef<HTMLSpanElement>(null);
  const reset = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (reset.current) clearTimeout(reset.current);
  }, []);

  const fallback = roleName(role ?? ROLES[0]!);
  const job = want.trim() || fallback;
  const article = /^(a|an|the)\s/i.test(job) ? "" : articleFor(job);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      if (reset.current) clearTimeout(reset.current);
      reset.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      // Where clipboard permission is unavailable, select the address so it can be copied by hand.
      if (address.current) window.getSelection()?.selectAllChildren(address.current);
    }
  };

  return (
    <section className="get" id="get">
      <div className="say">
        <h2>{GET.title}</h2>
        <p className="sub">{GET.intro}</p>
      </div>
      <div className="room">
        <Wall word={SCENES["get"]!.word} />
        <Blob />
      </div>
      <div className="press">
        <p className="hint">
          {GET.hint}
          <span className="address">
            <span ref={address}>{CONTACT_EMAIL}</span>{" "}
            <button type="button" onClick={copy} aria-live="polite">
              {copied ? GET.copied : GET.copy}
            </button>
          </span>
        </p>
        <form
          className="ask"
          onSubmit={(event) => {
            event.preventDefault();
            mail.current?.click();
          }}
        >
          <Goo dark />
          <div className="line">
            <label htmlFor="want">{GET.label}{article}</label>
            <input
              id="want"
              value={want}
              placeholder={fallback}
              maxLength={60}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="send"
              onChange={(event) => {
                setWant(event.target.value);
                sim.current?.tick();
              }}
            />
          </div>
          <a
            ref={mail}
            className="fat"
            href={emailLink(`${article} ${job}`.trim())}
            onClick={() => sim.current?.hop()}
          >
            {GET.button}
          </a>
        </form>
      </div>
    </section>
  );
}
