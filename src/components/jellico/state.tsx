import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

import { ROLES, SCENES, type Role, type Tint } from "./content";
import { applyFavicon } from "./favicon";
import { Reel } from "./stage/reel";
import { CORE, type Sim } from "./stage/sim";
import { roleFor } from "./words";

const CHANGE_EVERY_MS = 4200;

export type Piece = { id: string; role: Role | null };

/** What the character tells the page when someone handles him. */
export type Hands = {
  tap: (id: string) => void;
  pinch: (id: string) => void;
  returned: (id: string) => void;
  /** He arrived at another section of the page. */
  stop: (section: string) => void;
  /** The row of jobs came to rest on somebody. */
  turn: (role: Role) => void;
};

type State = {
  /** Who the visitor made him. null while he is still a plain ball. */
  role: Role | null;
  /** The shape and colour he has right now: the page's stories decide them where they apply, otherwise `role`. */
  mold: string;
  flavour: Tint;
  /** Which step of "He splits" is showing. */
  step: 0 | 1 | 2;
  setStep: (step: 0 | 1 | 2) => void;
  /** The shape he pulls to answer a yes or a no, if any. */
  pose: string | null;
  setPose: (mold: string | null) => void;
  typed: string;
  setTyped: (text: string) => void;
  swap: () => void;
  auto: boolean;
  setAuto: (on: boolean) => void;
  sound: boolean;
  setSound: (on: boolean) => void;
  pieces: Piece[];
  /** The piece the job box is talking about, if any. */
  picked: string | null;
  /** 0: nobody pulled yet, 1: a piece is off, 2: they know the rest. */
  taught: number;
  together: () => void;
  /** True when this browser cannot draw him. */
  broken: boolean;
  setBroken: (on: boolean) => void;
  sim: RefObject<Sim | null>;
  /** The section he is in right now, by its id. */
  section: string;
  /** The row of everybody he can be, and the list on the page that follows it. */
  reel: Reel;
  list: RefObject<HTMLUListElement | null>;
  hands: Hands;
};

const Ctx = createContext<State | null>(null);

const after = (now: Role | null) => {
  const i = now ? ROLES.findIndex((r) => r.mold === now.mold) : -1;
  return ROLES[(i + 1) % ROLES.length] ?? null;
};

export function JellicoProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [typed, setTyped] = useState("");
  const [auto, setAuto] = useState(false);
  const [sound, setSound] = useState(false);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [taught, setTaught] = useState(0);
  const [broken, setBroken] = useState(false);
  const [section, setSection] = useState("be");
  const [reel] = useState(() => new Reel(ROLES.length));
  const list = useRef<HTMLUListElement | null>(null);
  const sim = useRef<Sim | null>(null);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [pose, setPose] = useState<string | null>(null);
  const scene = SCENES[section];
  const mold = (section === "boss" && pose) || (scene?.mold ?? role?.mold ?? "ball");
  const flavour: Tint = scene?.flavour ?? role?.flavour ?? "strawberry";

  // The character calls back from outside React, so it reads the latest values through refs.
  const pickedRef = useRef(picked);
  pickedRef.current = picked;
  const roleRef = useRef(role);
  roleRef.current = role;

  /** Changes whoever the job box is talking about: the picked piece, or him. */
  const become = useCallback((to: (now: Role | null) => Role | null) => {
    const id = pickedRef.current;
    if (id) {
      setPieces((all) => all.map((p) => (p.id === id ? { ...p, role: to(p.role) } : p)));
      setTaught(2);
    } else setRole(to);
  }, []);

  const swap = useCallback(() => {
    setTyped("");
    become(after);
  }, [become]);

  const together = useCallback(() => sim.current?.gather(), []);

  const hands = useMemo<Hands>(
    () => ({
      tap(id) {
        const now = pickedRef.current;
        setTyped("");
        if (id === CORE) {
          if (now) setPicked(null);
          else become(after);
        } else if (now === id) become(after);
        else setPicked(id);
      },
      pinch(id) {
        setPieces((all) => [...all, { id, role: roleRef.current }]);
        setPicked(id);
        setTyped("");
        setTaught((t) => Math.max(t, 1));
      },
      returned(id) {
        setPieces((all) => all.filter((p) => p.id !== id));
        setPicked((p) => (p === id ? null : p));
        setTyped("");
        setTaught(2);
      },
      stop(section) {
        setSection(section);
        if (section !== "be") sim.current?.gather();
      },
      turn(role) {
        setTyped("");
        setRole(role);
      },
    }),
    [become],
  );

  // Decided after mount: the server cannot read the visitor's motion setting.
  useEffect(() => {
    setAuto(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // He keeps changing on his own until someone types, pulls a piece off or presses "Hold still".
  // Only on the opening screen: further down, the row of jobs or the story decides who he is.
  const busy = pieces.length > 0 || typed.trim() !== "" || section !== "be";
  useEffect(() => {
    if (!auto || busy) return;
    const id = setInterval(() => {
      if (!document.hidden && document.activeElement?.id !== "role") setRole(after);
    }, CHANGE_EVERY_MS);
    return () => clearInterval(id);
  }, [auto, busy]);

  // A typed job changes him shortly after the typing stops.
  useEffect(() => {
    if (!typed.trim()) return;
    const id = setTimeout(() => become((now) => roleFor(typed, now?.flavour ?? "strawberry") ?? now), 420);
    return () => clearTimeout(id);
  }, [typed, become]);

  // The whole page takes his colour, and so does the tab icon, along with his current shape.
  useEffect(() => {
    document.documentElement.dataset["flavour"] = flavour;
    applyFavicon(flavour, mold);
  }, [flavour, mold]);
  useEffect(() => () => void delete document.documentElement.dataset["flavour"], []);

  const value = useMemo<State>(
    () => ({
      role, mold, flavour, step, setStep, pose, setPose, typed, setTyped, swap, auto, setAuto, sound, setSound,
      pieces, picked, taught, together, broken, setBroken, sim, section, reel, list, hands,
    }),
    [role, mold, flavour, step, pose, typed, swap, auto, sound, pieces, picked, taught, together, broken, section, reel, hands],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useJellico(): State {
  const state = useContext(Ctx);
  if (!state) throw new Error("useJellico needs JellicoProvider");
  return state;
}
