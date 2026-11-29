/* Vic Theme – shared live stats for the console page (one websocket listener, many views). */
export type Sample = { t: number; cpu: number; mem: number; disk: number; rx: number; tx: number; uptime: number };
type Listener = (h: Sample[]) => void;

const MAX = 60;
let history: Sample[] = [];
let server = '';
const listeners = new Set<Listener>();

export const push = (uuid: string, s: Sample) => {
    if (uuid !== server) {
        server = uuid;
        history = [];
    }
    history = [...history, s].slice(-MAX);
    listeners.forEach((l) => l(history));
};

export const reset = (uuid: string) => {
    if (uuid !== server) {
        server = uuid;
        history = [];
        listeners.forEach((l) => l(history));
    }
};

export const subscribe = (l: Listener) => {
    listeners.add(l);
    l(history);
    return () => {
        listeners.delete(l);
    };
};
